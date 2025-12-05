import { prisma } from '../../config/database';
import { InventoryService } from '../inventory/inventory.service';
import { Decimal } from '@prisma/client/runtime/library';
import { emailService } from '../../services/email.service';

export interface CreateOrderDto {
  customerId?: string;
  paymentMethod: 'STRIPE' | 'KHALTI' | 'ESEWA' | 'COD';
  items: Array<{
    variantId: string;
    quantity: number;
    price: number;
  }>;
  shippingAddress: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  billingAddress: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  discountCode?: string;
  shipping?: number;
  tax?: number;
  notes?: string;
}

export interface UpdateOrderDto {
  status?: 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  paymentStatus?: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
  notes?: string;
}

export interface CreateRefundDto {
  amount: number;
  reason?: string;
}

export interface OrderFilters {
  status?: string;
  paymentStatus?: string;
  customerId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
}

export class OrderService {
  private inventoryService: InventoryService;

  constructor() {
    this.inventoryService = new InventoryService();
  }

  /**
   * Generate unique order number
   */
  private async generateOrderNumber(): Promise<string> {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }

  /**
   * Calculate order totals
   */
  private calculateTotals(
    items: Array<{ price: number; quantity: number }>,
    discount: number = 0,
    shipping: number = 0,
    tax: number = 0
  ): { subtotal: number; total: number } {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = subtotal - discount + shipping + tax;
    return { subtotal, total };
  }

  /**
   * Create order from cart with inventory validation
   */
  async createOrder(storeId: string, data: CreateOrderDto, userId?: string): Promise<any> {
    // Validate inventory availability
    const inventoryCheck = await this.inventoryService.checkInventoryAvailability(
      data.items.map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
      }))
    );

    if (!inventoryCheck.available) {
      throw new Error(
        `Insufficient inventory: ${inventoryCheck.insufficientItems
          .map((item) => `${item.sku} (need ${item.required}, have ${item.available})`)
          .join(', ')}`
      );
    }

    // Apply discount if provided
    let discountAmount = 0;
    if (data.discountCode) {
      const discount = await prisma.discount.findFirst({
        where: {
          storeId,
          code: data.discountCode,
        },
      });

      if (discount) {
        // Validate discount
        const now = new Date();
        if (discount.startsAt && discount.startsAt > now) {
          throw new Error('Discount code is not yet active');
        }
        if (discount.endsAt && discount.endsAt < now) {
          throw new Error('Discount code has expired');
        }
        if (discount.maxUses && discount.usedCount >= discount.maxUses) {
          throw new Error('Discount code has reached maximum usage');
        }

        // Calculate discount amount
        const subtotal = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        
        if (discount.minPurchase && subtotal < Number(discount.minPurchase)) {
          throw new Error(`Minimum purchase of ${discount.minPurchase} required for this discount`);
        }

        if (discount.type === 'PERCENTAGE') {
          discountAmount = (subtotal * Number(discount.value)) / 100;
        } else if (discount.type === 'FIXED') {
          discountAmount = Number(discount.value);
        } else if (discount.type === 'FREE_SHIPPING') {
          discountAmount = data.shipping || 0;
        }
      }
    }

    // Calculate totals
    const { subtotal, total } = this.calculateTotals(
      data.items,
      discountAmount,
      data.shipping || 0,
      data.tax || 0
    );

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Create order and deduct inventory in transaction
    const order = await prisma.$transaction(async (tx) => {
      // Create order
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          storeId,
          customerId: data.customerId,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          paymentMethod: data.paymentMethod,
          subtotal: new Decimal(subtotal),
          discount: new Decimal(discountAmount),
          shipping: new Decimal(data.shipping || 0),
          tax: new Decimal(data.tax || 0),
          total: new Decimal(total),
          shippingAddress: data.shippingAddress,
          billingAddress: data.billingAddress,
          notes: data.notes,
          items: {
            create: data.items.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              price: new Decimal(item.price),
              total: new Decimal(item.price * item.quantity),
            })),
          },
        },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
          customer: true,
        },
      });

      // Deduct inventory
      await this.inventoryService.deductInventory(
        data.items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        `Order ${orderNumber} created`,
        userId
      );

      // Update discount usage count if discount was applied
      if (data.discountCode) {
        await tx.discount.updateMany({
          where: {
            storeId,
            code: data.discountCode,
          },
          data: {
            usedCount: {
              increment: 1,
            },
          },
        });
      }

      return newOrder;
    });

    // Send order confirmation email
    if (order.customer?.email) {
      try {
        await emailService.sendOrderConfirmation(
          {
            orderNumber: order.orderNumber,
            customerName: `${data.shippingAddress.firstName} ${data.shippingAddress.lastName}`,
            orderTotal: `$${total.toFixed(2)}`,
            orderItems: order.items.map((item: any) => ({
              name: `${item.variant.product.title} - ${item.variant.title}`,
              quantity: item.quantity,
              price: `$${Number(item.price).toFixed(2)}`,
            })),
            shippingAddress: `${data.shippingAddress.firstName} ${data.shippingAddress.lastName}\n${data.shippingAddress.address}\n${data.shippingAddress.city}, ${data.shippingAddress.state} ${data.shippingAddress.postalCode}\n${data.shippingAddress.country}`,
          },
          order.customer.email
        );
      } catch (error) {
        console.error('Failed to send order confirmation email:', error);
        // Don't fail the order creation if email fails
      }
    }

    return order;
  }

  /**
   * Get order by ID
   */
  async getOrderById(orderId: string, storeId: string): Promise<any> {
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        storeId,
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
        customer: true,
        payments: true,
        refunds: true,
      },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    return order;
  }

  /**
   * Get orders with filters and pagination
   */
  async getOrders(
    storeId: string,
    filters: OrderFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ orders: any[]; total: number }> {
    const where: any = { storeId };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.paymentStatus) {
      where.paymentStatus = filters.paymentStatus;
    }

    if (filters.customerId) {
      where.customerId = filters.customerId;
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.createdAt.lte = filters.endDate;
      }
    }

    if (filters.search) {
      where.OR = [
        { orderNumber: { contains: filters.search, mode: 'insensitive' } },
        { customer: { email: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
          customer: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    return { orders, total };
  }

  /**
   * Update order
   */
  async updateOrder(orderId: string, storeId: string, data: UpdateOrderDto): Promise<any> {
    // Verify order exists and belongs to store
    const existingOrder = await prisma.order.findFirst({
      where: { id: orderId, storeId },
      include: {
        customer: true,
      },
    });

    if (!existingOrder) {
      throw new Error('Order not found');
    }

    // Validate status transitions
    if (data.status) {
      this.validateStatusTransition(existingOrder.status, data.status);
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data,
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
        customer: true,
      },
    });

    // Send order status update email if status changed
    if (data.status && data.status !== existingOrder.status && order.customer?.email) {
      try {
        const shippingAddress = order.shippingAddress as any;
        await emailService.sendOrderStatusUpdate(
          {
            orderNumber: order.orderNumber,
            customerName: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
            status: data.status,
          },
          order.customer.email
        );
      } catch (error) {
        console.error('Failed to send order status update email:', error);
      }
    }

    return order;
  }

  /**
   * Validate order status transitions
   */
  private validateStatusTransition(
    currentStatus: string,
    newStatus: string
  ): void {
    const validTransitions: Record<string, string[]> = {
      PENDING: ['PAID', 'CANCELLED'],
      PAID: ['PROCESSING', 'CANCELLED'],
      PROCESSING: ['SHIPPED', 'CANCELLED'],
      SHIPPED: ['DELIVERED'],
      DELIVERED: ['REFUNDED'],
      CANCELLED: ['REFUNDED'],
      REFUNDED: [],
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new Error(
        `Invalid status transition from ${currentStatus} to ${newStatus}`
      );
    }
  }

  /**
   * Cancel order with inventory restoration
   */
  async cancelOrder(orderId: string, storeId: string, userId?: string): Promise<any> {
    const order = await this.getOrderById(orderId, storeId);

    // Validate order can be cancelled
    if (!['PENDING', 'PAID', 'PROCESSING'].includes(order.status)) {
      throw new Error(`Cannot cancel order with status ${order.status}`);
    }

    // Update order status and restore inventory in transaction
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Update order status
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
        },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
          customer: true,
        },
      });

      // Restore inventory
      await this.inventoryService.restoreInventory(
        order.items.map((item: any) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        `Order ${order.orderNumber} cancelled`,
        userId
      );

      // If order was paid, create refund record
      if (order.paymentStatus === 'PAID') {
        await tx.refund.create({
          data: {
            orderId,
            amount: order.total,
            reason: 'Order cancelled',
            status: 'PENDING',
          },
        });
      }

      return updated;
    });

    // Send order cancellation email
    if (updatedOrder.customer?.email) {
      try {
        const shippingAddress = updatedOrder.shippingAddress as any;
        await emailService.sendOrderStatusUpdate(
          {
            orderNumber: updatedOrder.orderNumber,
            customerName: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
            status: 'CANCELLED',
          },
          updatedOrder.customer.email
        );
      } catch (error) {
        console.error('Failed to send order cancellation email:', error);
      }
    }

    return updatedOrder;
  }

  /**
   * Create refund for order
   */
  async createRefund(
    orderId: string,
    storeId: string,
    data: CreateRefundDto
  ): Promise<any> {
    const order = await this.getOrderById(orderId, storeId);

    // Validate order can be refunded
    if (!['DELIVERED', 'CANCELLED'].includes(order.status)) {
      throw new Error(`Cannot refund order with status ${order.status}`);
    }

    if (order.paymentStatus !== 'PAID') {
      throw new Error('Cannot refund unpaid order');
    }

    // Validate refund amount
    if (data.amount > Number(order.total)) {
      throw new Error('Refund amount cannot exceed order total');
    }

    // Check existing refunds
    const existingRefunds = await prisma.refund.findMany({
      where: { orderId },
    });

    const totalRefunded = existingRefunds.reduce(
      (sum, refund) => sum + Number(refund.amount),
      0
    );

    if (totalRefunded + data.amount > Number(order.total)) {
      throw new Error('Total refund amount cannot exceed order total');
    }

    // Create refund
    const refund = await prisma.refund.create({
      data: {
        orderId,
        amount: new Decimal(data.amount),
        reason: data.reason,
        status: 'PENDING',
      },
    });

    // Update order payment status
    const isFullRefund = totalRefunded + data.amount >= Number(order.total);
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
        status: isFullRefund ? 'REFUNDED' : order.status,
      },
      include: {
        customer: true,
      },
    });

    // Send refund notification email
    if (updatedOrder.customer?.email && isFullRefund) {
      try {
        const shippingAddress = updatedOrder.shippingAddress as any;
        await emailService.sendOrderStatusUpdate(
          {
            orderNumber: updatedOrder.orderNumber,
            customerName: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
            status: 'REFUNDED',
          },
          updatedOrder.customer.email
        );
      } catch (error) {
        console.error('Failed to send refund notification email:', error);
      }
    }

    return refund;
  }

  /**
   * Mark order as shipped
   */
  async shipOrder(orderId: string, storeId: string, trackingNumber?: string): Promise<any> {
    const order = await this.getOrderById(orderId, storeId);

    if (order.status !== 'PROCESSING' && order.status !== 'PAID') {
      throw new Error(`Cannot ship order with status ${order.status}`);
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'SHIPPED',
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
        customer: true,
      },
    });

    // Send order status update email
    if (updatedOrder.customer?.email) {
      try {
        const shippingAddress = updatedOrder.shippingAddress as any;
        await emailService.sendOrderStatusUpdate(
          {
            orderNumber: updatedOrder.orderNumber,
            customerName: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
            status: 'SHIPPED',
            trackingNumber,
          },
          updatedOrder.customer.email
        );
      } catch (error) {
        console.error('Failed to send order status update email:', error);
      }
    }

    return updatedOrder;
  }

  /**
   * Mark order as delivered
   */
  async deliverOrder(orderId: string, storeId: string): Promise<any> {
    const order = await this.getOrderById(orderId, storeId);

    if (order.status !== 'SHIPPED') {
      throw new Error(`Cannot mark order as delivered with status ${order.status}`);
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'DELIVERED',
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
        customer: true,
      },
    });

    // Send order status update email
    if (updatedOrder.customer?.email) {
      try {
        const shippingAddress = updatedOrder.shippingAddress as any;
        await emailService.sendOrderStatusUpdate(
          {
            orderNumber: updatedOrder.orderNumber,
            customerName: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
            status: 'DELIVERED',
          },
          updatedOrder.customer.email
        );
      } catch (error) {
        console.error('Failed to send order status update email:', error);
      }
    }

    return updatedOrder;
  }

  /**
   * Get order statistics for a store
   */
  async getOrderStats(storeId: string): Promise<{
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalRevenue: number;
  }> {
    const [totalOrders, pendingOrders, completedOrders, revenueData] = await Promise.all([
      prisma.order.count({ where: { storeId } }),
      prisma.order.count({ where: { storeId, status: 'PENDING' } }),
      prisma.order.count({ where: { storeId, status: 'DELIVERED' } }),
      prisma.order.aggregate({
        where: { storeId, paymentStatus: 'PAID' },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      completedOrders,
      totalRevenue: Number(revenueData._sum.total || 0),
    };
  }
}
