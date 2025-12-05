import Stripe from 'stripe';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { Decimal } from '@prisma/client/runtime/library';
import crypto from 'crypto';

export interface CreateStripePaymentIntentDto {
  orderId: string;
  amount: number;
  currency?: string;
  metadata?: Record<string, string>;
}

export interface CreateKhaltiPaymentDto {
  orderId: string;
  amount: number;
  productIdentity: string;
  productName: string;
  productUrl?: string;
  customerInfo?: {
    name: string;
    email: string;
    phone: string;
  };
}

export interface CreateEsewaPaymentDto {
  orderId: string;
  amount: number;
  taxAmount?: number;
  serviceCharge?: number;
  deliveryCharge?: number;
  productCode?: string;
  successUrl: string;
  failureUrl: string;
}

export interface StripeWebhookEvent {
  type: string;
  data: {
    object: any;
  };
}

export class PaymentService {
  private stripe: Stripe | null = null;

  constructor() {
    // Initialize Stripe if key is available
    if (env.STRIPE_SECRET_KEY) {
      this.stripe = new Stripe(env.STRIPE_SECRET_KEY, {
        apiVersion: '2025-11-17.clover',
      });
    }
  }

  /**
   * Create Stripe payment intent
   */
  async createStripePaymentIntent(
    storeId: string,
    data: CreateStripePaymentIntentDto
  ): Promise<{ clientSecret: string; paymentIntentId: string }> {
    if (!this.stripe) {
      throw new Error('Stripe is not configured');
    }

    // Verify order exists and belongs to store
    const order = await prisma.order.findFirst({
      where: {
        id: data.orderId,
        storeId,
      },
      include: {
        customer: true,
      },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.paymentStatus === 'PAID') {
      throw new Error('Order is already paid');
    }

    // Create payment intent
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: Math.round(data.amount * 100), // Convert to cents
      currency: data.currency || 'usd',
      metadata: {
        orderId: data.orderId,
        storeId,
        orderNumber: order.orderNumber,
        ...data.metadata,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Create payment record
    await prisma.payment.create({
      data: {
        orderId: data.orderId,
        amount: new Decimal(data.amount),
        method: 'STRIPE',
        status: 'PENDING',
        transactionId: paymentIntent.id,
        metadata: {
          clientSecret: paymentIntent.client_secret,
        },
      },
    });

    return {
      clientSecret: paymentIntent.client_secret!,
      paymentIntentId: paymentIntent.id,
    };
  }

  /**
   * Handle Stripe webhook events
   */
  async handleStripeWebhook(
    payload: string | Buffer,
    signature: string
  ): Promise<{ received: boolean; event?: StripeWebhookEvent }> {
    if (!this.stripe || !env.STRIPE_WEBHOOK_SECRET) {
      throw new Error('Stripe webhook is not configured');
    }

    let event: Stripe.Event;

    try {
      // Verify webhook signature
      event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err: any) {
      throw new Error(`Webhook signature verification failed: ${err.message}`);
    }

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.payment_failed':
        await this.handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.canceled':
        await this.handlePaymentIntentCanceled(event.data.object as Stripe.PaymentIntent);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return {
      received: true,
      event: {
        type: event.type,
        data: {
          object: event.data.object,
        },
      },
    };
  }

  /**
   * Handle successful payment intent
   */
  private async handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const orderId = paymentIntent.metadata.orderId;

    if (!orderId) {
      console.error('No orderId in payment intent metadata');
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Update payment record
      await tx.payment.updateMany({
        where: {
          transactionId: paymentIntent.id,
        },
        data: {
          status: 'PAID',
          metadata: {
            paymentIntentId: paymentIntent.id,
            status: paymentIntent.status,
            amount: paymentIntent.amount,
          } as any,
        },
      });

      // Update order status
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          status: 'PAID',
        },
      });
    });
  }

  /**
   * Handle failed payment intent
   */
  private async handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const orderId = paymentIntent.metadata.orderId;

    if (!orderId) {
      console.error('No orderId in payment intent metadata');
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Update payment record
      await tx.payment.updateMany({
        where: {
          transactionId: paymentIntent.id,
        },
        data: {
          status: 'FAILED',
          metadata: {
            paymentIntentId: paymentIntent.id,
            status: paymentIntent.status,
            error: paymentIntent.last_payment_error?.message || 'Payment failed',
          } as any,
        },
      });

      // Update order payment status
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'FAILED',
        },
      });
    });
  }

  /**
   * Handle canceled payment intent
   */
  private async handlePaymentIntentCanceled(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const orderId = paymentIntent.metadata.orderId;

    if (!orderId) {
      console.error('No orderId in payment intent metadata');
      return;
    }

    await prisma.payment.updateMany({
      where: {
        transactionId: paymentIntent.id,
      },
      data: {
        status: 'FAILED',
        metadata: {
          paymentIntentId: paymentIntent.id,
          status: paymentIntent.status,
          canceled: true,
        } as any,
      },
    });
  }

  /**
   * Initiate Khalti payment
   */
  async initiateKhaltiPayment(
    storeId: string,
    data: CreateKhaltiPaymentDto
  ): Promise<{ paymentUrl: string; pidx: string }> {
    if (!env.KHALTI_SECRET_KEY) {
      throw new Error('Khalti is not configured');
    }

    // Verify order exists and belongs to store
    const order = await prisma.order.findFirst({
      where: {
        id: data.orderId,
        storeId,
      },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.paymentStatus === 'PAID') {
      throw new Error('Order is already paid');
    }

    // Khalti expects amount in paisa (1 NPR = 100 paisa)
    const amountInPaisa = Math.round(data.amount * 100);

    // Create Khalti payment request
    const khaltiPayload = {
      return_url: data.productUrl || `${process.env.FRONTEND_URL}/orders/${order.orderNumber}`,
      website_url: process.env.FRONTEND_URL || 'http://localhost:3000',
      amount: amountInPaisa,
      purchase_order_id: order.orderNumber,
      purchase_order_name: data.productName,
      customer_info: data.customerInfo,
    };

    try {
      const response = await fetch('https://a.khalti.com/api/v2/epayment/initiate/', {
        method: 'POST',
        headers: {
          'Authorization': `Key ${env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(khaltiPayload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Khalti API error: ${JSON.stringify(error)}`);
      }

      const result = await response.json() as any;

      // Create payment record
      await prisma.payment.create({
        data: {
          orderId: data.orderId,
          amount: new Decimal(data.amount),
          method: 'KHALTI',
          status: 'PENDING',
          transactionId: result.pidx,
          metadata: {
            pidx: result.pidx,
            paymentUrl: result.payment_url,
          } as any,
        },
      });

      return {
        paymentUrl: result.payment_url,
        pidx: result.pidx,
      };
    } catch (error: any) {
      throw new Error(`Failed to initiate Khalti payment: ${error.message}`);
    }
  }

  /**
   * Handle Khalti webhook
   */
  async handleKhaltiWebhook(payload: any): Promise<{ received: boolean }> {
    if (!env.KHALTI_SECRET_KEY) {
      throw new Error('Khalti is not configured');
    }

    const { pidx, purchase_order_id } = payload;

    if (!pidx || !purchase_order_id) {
      throw new Error('Invalid Khalti webhook payload');
    }

    // Verify payment status with Khalti API
    try {
      const response = await fetch(`https://a.khalti.com/api/v2/epayment/lookup/`, {
        method: 'POST',
        headers: {
          'Authorization': `Key ${env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pidx }),
      });

      if (!response.ok) {
        throw new Error('Failed to verify Khalti payment');
      }

      const verificationResult = await response.json() as any;

      if (verificationResult.status === 'Completed') {
        // Find order by order number
        const order = await prisma.order.findUnique({
          where: { orderNumber: purchase_order_id },
        });

        if (!order) {
          throw new Error('Order not found');
        }

        await prisma.$transaction(async (tx) => {
          // Update payment record
          await tx.payment.updateMany({
            where: {
              transactionId: pidx,
            },
            data: {
              status: 'PAID',
              metadata: {
                pidx,
                status: verificationResult.status,
                verifiedAt: new Date().toISOString(),
              } as any,
            },
          });

          // Update order status
          await tx.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: 'PAID',
              status: 'PAID',
            },
          });
        });
      } else {
        // Update payment as failed
        await prisma.payment.updateMany({
          where: {
            transactionId: pidx,
          },
          data: {
            status: 'FAILED',
            metadata: {
              pidx,
              status: verificationResult.status,
              verifiedAt: new Date().toISOString(),
            } as any,
          },
        });
      }

      return { received: true };
    } catch (error: any) {
      throw new Error(`Failed to handle Khalti webhook: ${error.message}`);
    }
  }

  /**
   * Initiate eSewa payment
   */
  async initiateEsewaPayment(
    storeId: string,
    data: CreateEsewaPaymentDto
  ): Promise<{ paymentUrl: string; formData: Record<string, string> }> {
    if (!env.ESEWA_MERCHANT_ID || !env.ESEWA_SECRET_KEY) {
      throw new Error('eSewa is not configured');
    }

    // Verify order exists and belongs to store
    const order = await prisma.order.findFirst({
      where: {
        id: data.orderId,
        storeId,
      },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.paymentStatus === 'PAID') {
      throw new Error('Order is already paid');
    }

    // Calculate total amount
    const taxAmount = data.taxAmount || 0;
    const serviceCharge = data.serviceCharge || 0;
    const deliveryCharge = data.deliveryCharge || 0;
    const totalAmount = data.amount + taxAmount + serviceCharge + deliveryCharge;

    // Generate signature for eSewa
    const message = `total_amount=${totalAmount},transaction_uuid=${order.orderNumber},product_code=${data.productCode || env.ESEWA_MERCHANT_ID}`;
    const signature = crypto
      .createHmac('sha256', env.ESEWA_SECRET_KEY)
      .update(message)
      .digest('base64');

    // Create payment record
    await prisma.payment.create({
      data: {
        orderId: data.orderId,
        amount: new Decimal(data.amount),
        method: 'ESEWA',
        status: 'PENDING',
        transactionId: order.orderNumber,
        metadata: {
          totalAmount,
          taxAmount,
          serviceCharge,
          deliveryCharge,
        },
      },
    });

    // eSewa form data
    const formData = {
      amount: data.amount.toString(),
      tax_amount: taxAmount.toString(),
      total_amount: totalAmount.toString(),
      transaction_uuid: order.orderNumber,
      product_code: data.productCode || env.ESEWA_MERCHANT_ID,
      product_service_charge: serviceCharge.toString(),
      product_delivery_charge: deliveryCharge.toString(),
      success_url: data.successUrl,
      failure_url: data.failureUrl,
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature,
    };

    return {
      paymentUrl: 'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
      formData,
    };
  }

  /**
   * Handle eSewa webhook/callback
   */
  async handleEsewaWebhook(payload: any): Promise<{ received: boolean }> {
    if (!env.ESEWA_MERCHANT_ID || !env.ESEWA_SECRET_KEY) {
      throw new Error('eSewa is not configured');
    }

    const { transaction_uuid, status, transaction_code } = payload;

    if (!transaction_uuid) {
      throw new Error('Invalid eSewa webhook payload');
    }

    // Find order by order number
    const order = await prisma.order.findUnique({
      where: { orderNumber: transaction_uuid },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (status === 'COMPLETE') {
      await prisma.$transaction(async (tx) => {
        // Update payment record
        await tx.payment.updateMany({
          where: {
            transactionId: transaction_uuid,
          },
          data: {
            status: 'PAID',
            metadata: {
              esewaTransactionCode: transaction_code,
              esewaStatus: status,
            },
          },
        });

        // Update order status
        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: 'PAID',
            status: 'PAID',
          },
        });
      });
    } else {
      // Update payment as failed
      await prisma.payment.updateMany({
        where: {
          transactionId: transaction_uuid,
        },
        data: {
          status: 'FAILED',
          metadata: {
            esewaStatus: status,
          },
        },
      });
    }

    return { received: true };
  }

  /**
   * Create COD order (no payment processing needed)
   */
  async createCODOrder(orderId: string, storeId: string): Promise<any> {
    // Verify order exists and belongs to store
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        storeId,
        paymentMethod: 'COD',
      },
    });

    if (!order) {
      throw new Error('Order not found or not a COD order');
    }

    if (order.paymentStatus !== 'PENDING') {
      throw new Error('Order payment status is not pending');
    }

    // Create payment record for COD
    const payment = await prisma.payment.create({
      data: {
        orderId,
        amount: order.total,
        method: 'COD',
        status: 'PENDING',
        metadata: {
          note: 'Cash on Delivery - Payment will be collected upon delivery',
        },
      },
    });

    return payment;
  }

  /**
   * Update payment status (for manual updates or external confirmations)
   */
  async updatePaymentStatus(
    paymentId: string,
    status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED',
    metadata?: Record<string, any>
  ): Promise<any> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    // Update payment
    const updatedPayment = await prisma.$transaction(async (tx) => {
      const currentMetadata = payment.metadata as Record<string, any> || {};
      const updated = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status,
          metadata: metadata ? { ...currentMetadata, ...metadata } as any : payment.metadata,
        },
      });

      // Update order payment status if payment is paid
      if (status === 'PAID') {
        await tx.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: 'PAID',
            status: 'PAID',
          },
        });
      } else if (status === 'FAILED') {
        await tx.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: 'FAILED',
          },
        });
      }

      return updated;
    });

    return updatedPayment;
  }

  /**
   * Get payment by order ID
   */
  async getPaymentByOrderId(orderId: string, storeId: string): Promise<any> {
    const payment = await prisma.payment.findFirst({
      where: {
        orderId,
        order: {
          storeId,
        },
      },
      include: {
        order: true,
      },
    });

    return payment;
  }

  /**
   * Get all payments for a store
   */
  async getPayments(
    storeId: string,
    filters?: {
      status?: string;
      method?: string;
      startDate?: Date;
      endDate?: Date;
    },
    page: number = 1,
    limit: number = 20
  ): Promise<{ payments: any[]; total: number }> {
    const where: any = {
      order: {
        storeId,
      },
    };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.method) {
      where.method = filters.method;
    }

    if (filters?.startDate || filters?.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.createdAt.lte = filters.endDate;
      }
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          order: {
            include: {
              customer: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.payment.count({ where }),
    ]);

    return { payments, total };
  }
}
