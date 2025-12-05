import { prisma } from '../../config/database';
import { emailService } from '../../services/email.service';

export interface CreateCustomerDto {
  userId?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  tags?: string[];
  notes?: string;
}

export interface UpdateCustomerDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  notes?: string;
}

export interface AddCustomerNoteDto {
  note: string;
  authorId: string;
}

export interface CustomerFilters {
  search?: string;
  tags?: string[];
}

export class CustomerService {
  /**
   * Create customer with store association
   */
  async createCustomer(storeId: string, data: CreateCustomerDto): Promise<any> {
    // Check if customer with email already exists for this store
    const existingCustomer = await prisma.customer.findUnique({
      where: {
        storeId_email: {
          storeId,
          email: data.email,
        },
      },
    });

    if (existingCustomer) {
      throw new Error('Customer with this email already exists for this store');
    }

    const customer = await prisma.customer.create({
      data: {
        storeId,
        userId: data.userId,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        tags: data.tags || [],
        notes: data.notes,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        store: {
          select: {
            name: true,
            subdomain: true,
          },
        },
      },
    });

    // Send welcome email
    try {
      const customerName = data.firstName || data.email.split('@')[0];
      const storeUrl = `https://${customer.store.subdomain}.myapp.com`;
      
      await emailService.sendWelcomeEmail(
        {
          customerName,
          storeName: customer.store.name,
          storeUrl,
        },
        customer.email
      );
    } catch (error) {
      console.error('Failed to send welcome email:', error);
      // Don't fail customer creation if email fails
    }

    return customer;
  }

  /**
   * Get customer by ID
   */
  async getCustomerById(customerId: string, storeId: string): Promise<any> {
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        storeId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        orders: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 10,
        },
      },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return customer;
  }

  /**
   * Get customers with filters and pagination
   */
  async getCustomers(
    storeId: string,
    filters: CustomerFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ customers: any[]; total: number }> {
    const where: any = { storeId };

    if (filters.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.tags && filters.tags.length > 0) {
      where.tags = {
        hasSome: filters.tags,
      };
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
            },
          },
          _count: {
            select: {
              orders: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    return { customers, total };
  }

  /**
   * Update customer
   */
  async updateCustomer(
    customerId: string,
    storeId: string,
    data: UpdateCustomerDto
  ): Promise<any> {
    // Verify customer exists and belongs to store
    const existingCustomer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!existingCustomer) {
      throw new Error('Customer not found');
    }

    // If email is being updated, check for uniqueness
    if (data.email && data.email !== existingCustomer.email) {
      const emailExists = await prisma.customer.findUnique({
        where: {
          storeId_email: {
            storeId,
            email: data.email,
          },
        },
      });

      if (emailExists) {
        throw new Error('Customer with this email already exists for this store');
      }
    }

    const customer = await prisma.customer.update({
      where: { id: customerId },
      data,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return customer;
  }

  /**
   * Delete customer
   */
  async deleteCustomer(customerId: string, storeId: string): Promise<void> {
    // Verify customer exists and belongs to store
    const existingCustomer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!existingCustomer) {
      throw new Error('Customer not found');
    }

    await prisma.customer.delete({
      where: { id: customerId },
    });
  }

  /**
   * Get customer order history
   */
  async getCustomerOrders(
    customerId: string,
    storeId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ orders: any[]; total: number }> {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: {
          customerId,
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
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({
        where: {
          customerId,
          storeId,
        },
      }),
    ]);

    return { orders, total };
  }

  /**
   * Add tag to customer
   */
  async addCustomerTag(customerId: string, storeId: string, tag: string): Promise<any> {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    // Check if tag already exists
    if (customer.tags.includes(tag)) {
      throw new Error('Tag already exists for this customer');
    }

    const updatedCustomer = await prisma.customer.update({
      where: { id: customerId },
      data: {
        tags: {
          push: tag,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return updatedCustomer;
  }

  /**
   * Remove tag from customer
   */
  async removeCustomerTag(customerId: string, storeId: string, tag: string): Promise<any> {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    // Check if tag exists
    if (!customer.tags.includes(tag)) {
      throw new Error('Tag not found for this customer');
    }

    const updatedCustomer = await prisma.customer.update({
      where: { id: customerId },
      data: {
        tags: {
          set: customer.tags.filter((t) => t !== tag),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return updatedCustomer;
  }

  /**
   * Add note to customer
   */
  async addCustomerNote(
    customerId: string,
    storeId: string,
    data: AddCustomerNoteDto
  ): Promise<any> {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    // Create note with metadata (timestamp and author)
    const noteWithMetadata = {
      note: data.note,
      authorId: data.authorId,
      timestamp: new Date().toISOString(),
    };

    // Get existing notes
    const existingNotes = customer.notes ? JSON.parse(customer.notes) : [];
    
    // Add new note
    const updatedNotes = [...existingNotes, noteWithMetadata];

    const updatedCustomer = await prisma.customer.update({
      where: { id: customerId },
      data: {
        notes: JSON.stringify(updatedNotes),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return updatedCustomer;
  }

  /**
   * Get customer statistics
   */
  async getCustomerStats(customerId: string, storeId: string): Promise<{
    totalOrders: number;
    totalSpent: number;
    averageOrderValue: number;
  }> {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const [orderCount, orderStats] = await Promise.all([
      prisma.order.count({
        where: {
          customerId,
          storeId,
          paymentStatus: 'PAID',
        },
      }),
      prisma.order.aggregate({
        where: {
          customerId,
          storeId,
          paymentStatus: 'PAID',
        },
        _sum: {
          total: true,
        },
      }),
    ]);

    const totalSpent = Number(orderStats._sum.total || 0);
    const averageOrderValue = orderCount > 0 ? totalSpent / orderCount : 0;

    return {
      totalOrders: orderCount,
      totalSpent,
      averageOrderValue,
    };
  }
}
