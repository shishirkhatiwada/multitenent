import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error.middleware';
import { AdminLog } from '../../models/mongodb/AdminLog';
import { ActivityLog } from '../../models/mongodb/ActivityLog';
import { ErrorLog } from '../../models/mongodb/ErrorLog';
import { StoreStatus, SubscriptionTier } from '@prisma/client';

interface StoreWithMetrics {
  id: string;
  name: string;
  subdomain: string;
  customDomain: string | null;
  status: StoreStatus;
  owner: {
    id: string;
    email: string;
  };
  subscription: {
    tier: SubscriptionTier;
    status: string;
  } | null;
  metrics: {
    totalOrders: number;
    totalRevenue: number;
    totalProducts: number;
    totalCustomers: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

interface PlatformAnalytics {
  totalStores: number;
  activeStores: number;
  suspendedStores: number;
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  revenueByTier: {
    tier: SubscriptionTier;
    revenue: number;
    storeCount: number;
  }[];
  recentStores: {
    id: string;
    name: string;
    subdomain: string;
    createdAt: Date;
  }[];
  topStores: {
    id: string;
    name: string;
    subdomain: string;
    revenue: number;
    orderCount: number;
  }[];
}

interface StoreSearchFilters {
  status?: StoreStatus;
  tier?: SubscriptionTier;
  search?: string;
  page?: number;
  limit?: number;
}

export class AdminService {
  /**
   * Get all stores with metrics
   * Requirements: 12.1
   */
  async getAllStores(filters: StoreSearchFilters = {}): Promise<{
    stores: StoreWithMetrics[];
    total: number;
    page: number;
    limit: number;
    hasNext: boolean;
  }> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.tier) {
      where.subscription = {
        tier: filters.tier,
      };
    }

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { subdomain: { contains: filters.search, mode: 'insensitive' } },
        { owner: { email: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    // Get stores with relations
    const [stores, total] = await Promise.all([
      prisma.store.findMany({
        where,
        include: {
          owner: {
            select: {
              id: true,
              email: true,
            },
          },
          subscription: {
            select: {
              tier: true,
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.store.count({ where }),
    ]);

    // Calculate metrics for each store
    const storesWithMetrics = await Promise.all(
      stores.map(async (store) => {
        const [orderStats, productCount, customerCount] = await Promise.all([
          prisma.order.aggregate({
            where: { storeId: store.id },
            _count: true,
            _sum: { total: true },
          }),
          prisma.product.count({ where: { storeId: store.id } }),
          prisma.customer.count({ where: { storeId: store.id } }),
        ]);

        return {
          ...store,
          metrics: {
            totalOrders: orderStats._count || 0,
            totalRevenue: Number(orderStats._sum.total || 0),
            totalProducts: productCount,
            totalCustomers: customerCount,
          },
        };
      })
    );

    return {
      stores: storesWithMetrics,
      total,
      page,
      limit,
      hasNext: skip + limit < total,
    };
  }

  /**
   * Get single store by ID with detailed metrics
   * Requirements: 12.1
   */
  async getStoreById(storeId: string): Promise<StoreWithMetrics> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
          },
        },
        subscription: {
          select: {
            tier: true,
            status: true,
          },
        },
      },
    });

    if (!store) {
      throw new AppError(404, 'STORE_NOT_FOUND', 'Store not found');
    }

    const [orderStats, productCount, customerCount] = await Promise.all([
      prisma.order.aggregate({
        where: { storeId: store.id },
        _count: true,
        _sum: { total: true },
      }),
      prisma.product.count({ where: { storeId: store.id } }),
      prisma.customer.count({ where: { storeId: store.id } }),
    ]);

    return {
      ...store,
      metrics: {
        totalOrders: orderStats._count || 0,
        totalRevenue: Number(orderStats._sum.total || 0),
        totalProducts: productCount,
        totalCustomers: customerCount,
      },
    };
  }

  /**
   * Suspend a store
   * Requirements: 12.2
   */
  async suspendStore(
    storeId: string,
    adminId: string,
    reason?: string
  ): Promise<void> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AppError(404, 'STORE_NOT_FOUND', 'Store not found');
    }

    if (store.status === StoreStatus.SUSPENDED) {
      throw new AppError(400, 'STORE_ALREADY_SUSPENDED', 'Store is already suspended');
    }

    // Update store status
    await prisma.store.update({
      where: { id: storeId },
      data: { status: StoreStatus.SUSPENDED },
    });

    // Log admin action
    await AdminLog.create({
      adminId,
      action: 'SUSPEND_STORE',
      targetType: 'store',
      targetId: storeId,
      changes: {
        status: {
          from: store.status,
          to: StoreStatus.SUSPENDED,
        },
      },
      reason,
    });
  }

  /**
   * Activate a suspended store
   * Requirements: 12.2
   */
  async activateStore(
    storeId: string,
    adminId: string,
    reason?: string
  ): Promise<void> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AppError(404, 'STORE_NOT_FOUND', 'Store not found');
    }

    if (store.status === StoreStatus.ACTIVE) {
      throw new AppError(400, 'STORE_ALREADY_ACTIVE', 'Store is already active');
    }

    // Update store status
    await prisma.store.update({
      where: { id: storeId },
      data: { status: StoreStatus.ACTIVE },
    });

    // Log admin action
    await AdminLog.create({
      adminId,
      action: 'ACTIVATE_STORE',
      targetType: 'store',
      targetId: storeId,
      changes: {
        status: {
          from: store.status,
          to: StoreStatus.ACTIVE,
        },
      },
      reason,
    });
  }

  /**
   * Delete a store (soft delete by suspending)
   * Requirements: 12.2
   */
  async deleteStore(
    storeId: string,
    adminId: string,
    reason?: string
  ): Promise<void> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AppError(404, 'STORE_NOT_FOUND', 'Store not found');
    }

    // For now, we'll suspend instead of hard delete to preserve data
    // In production, you might want to implement a soft delete flag
    await prisma.store.update({
      where: { id: storeId },
      data: { status: StoreStatus.SUSPENDED },
    });

    // Log admin action
    await AdminLog.create({
      adminId,
      action: 'DELETE_STORE',
      targetType: 'store',
      targetId: storeId,
      changes: {
        status: {
          from: store.status,
          to: StoreStatus.SUSPENDED,
        },
        deleted: true,
      },
      reason,
    });
  }

  /**
   * Get platform-wide analytics
   * Requirements: 12.3
   */
  async getPlatformAnalytics(): Promise<PlatformAnalytics> {
    // Get store counts by status
    const [totalStores, activeStores, suspendedStores] = await Promise.all([
      prisma.store.count(),
      prisma.store.count({ where: { status: StoreStatus.ACTIVE } }),
      prisma.store.count({ where: { status: StoreStatus.SUSPENDED } }),
    ]);

    // Get total revenue and orders across all stores
    const orderStats = await prisma.order.aggregate({
      _sum: { total: true },
      _count: true,
    });

    // Get total users
    const totalUsers = await prisma.user.count();

    // Get revenue by subscription tier
    const storesByTier = await prisma.subscription.groupBy({
      by: ['tier'],
      _count: true,
    });

    const revenueByTier = await Promise.all(
      storesByTier.map(async (tierGroup) => {
        const storesInTier = await prisma.subscription.findMany({
          where: { tier: tierGroup.tier },
          select: { storeId: true },
        });

        const storeIds = storesInTier.map((s) => s.storeId);

        const tierRevenue = await prisma.order.aggregate({
          where: { storeId: { in: storeIds } },
          _sum: { total: true },
        });

        return {
          tier: tierGroup.tier,
          revenue: Number(tierRevenue._sum.total || 0),
          storeCount: tierGroup._count,
        };
      })
    );

    // Get recent stores (last 10)
    const recentStores = await prisma.store.findMany({
      select: {
        id: true,
        name: true,
        subdomain: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get top stores by revenue
    const allStores = await prisma.store.findMany({
      select: { id: true, name: true, subdomain: true },
    });

    const storesWithRevenue = await Promise.all(
      allStores.map(async (store) => {
        const orderStats = await prisma.order.aggregate({
          where: { storeId: store.id },
          _sum: { total: true },
          _count: true,
        });

        return {
          ...store,
          revenue: Number(orderStats._sum.total || 0),
          orderCount: orderStats._count || 0,
        };
      })
    );

    const topStores = storesWithRevenue
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    return {
      totalStores,
      activeStores,
      suspendedStores,
      totalRevenue: Number(orderStats._sum.total || 0),
      totalOrders: orderStats._count || 0,
      totalUsers,
      revenueByTier,
      recentStores,
      topStores,
    };
  }

  /**
   * Search stores by name, owner, or subdomain
   * Requirements: 12.4
   */
  async searchStores(query: string): Promise<StoreWithMetrics[]> {
    const stores = await prisma.store.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { subdomain: { contains: query, mode: 'insensitive' } },
          { owner: { email: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
          },
        },
        subscription: {
          select: {
            tier: true,
            status: true,
          },
        },
      },
      take: 50, // Limit search results
    });

    // Calculate metrics for each store
    const storesWithMetrics = await Promise.all(
      stores.map(async (store) => {
        const [orderStats, productCount, customerCount] = await Promise.all([
          prisma.order.aggregate({
            where: { storeId: store.id },
            _count: true,
            _sum: { total: true },
          }),
          prisma.product.count({ where: { storeId: store.id } }),
          prisma.customer.count({ where: { storeId: store.id } }),
        ]);

        return {
          ...store,
          metrics: {
            totalOrders: orderStats._count || 0,
            totalRevenue: Number(orderStats._sum.total || 0),
            totalProducts: productCount,
            totalCustomers: customerCount,
          },
        };
      })
    );

    return storesWithMetrics;
  }

  /**
   * Approve custom domain for a store
   * Requirements: 12.5
   */
  async approveDomain(
    storeId: string,
    customDomain: string,
    adminId: string
  ): Promise<void> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AppError(404, 'STORE_NOT_FOUND', 'Store not found');
    }

    // Check if domain is already in use
    const existingStore = await prisma.store.findUnique({
      where: { customDomain },
    });

    if (existingStore && existingStore.id !== storeId) {
      throw new AppError(409, 'DOMAIN_IN_USE', 'Domain is already in use');
    }

    // Update store with custom domain
    await prisma.store.update({
      where: { id: storeId },
      data: { customDomain },
    });

    // Log admin action
    await AdminLog.create({
      adminId,
      action: 'APPROVE_DOMAIN',
      targetType: 'store',
      targetId: storeId,
      changes: {
        customDomain: {
          from: store.customDomain,
          to: customDomain,
        },
      },
    });
  }

  /**
   * Get all users with pagination
   * Requirements: 12.1
   */
  async getAllUsers(page: number = 1, limit: number = 20): Promise<{
    users: any[];
    total: number;
    page: number;
    limit: number;
    hasNext: boolean;
  }> {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              ownedStores: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count(),
    ]);

    return {
      users,
      total,
      page,
      limit,
      hasNext: skip + limit < total,
    };
  }

  /**
   * Get all subscriptions with pagination
   * Requirements: 12.1
   */
  async getAllSubscriptions(page: number = 1, limit: number = 20): Promise<{
    subscriptions: any[];
    total: number;
    page: number;
    limit: number;
    hasNext: boolean;
  }> {
    const skip = (page - 1) * limit;

    const [subscriptions, total] = await Promise.all([
      prisma.subscription.findMany({
        include: {
          store: {
            select: {
              id: true,
              name: true,
              subdomain: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.subscription.count(),
    ]);

    return {
      subscriptions,
      total,
      page,
      limit,
      hasNext: skip + limit < total,
    };
  }

  /**
   * Get logs with filtering
   * Requirements: 16.4
   */
  async getLogs(filters: {
    type?: 'activity' | 'admin' | 'error';
    storeId?: string;
    userId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    logs: any[];
    total: number;
    page: number;
    limit: number;
    hasNext: boolean;
  }> {
    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const query: any = {};

    if (filters.storeId) {
      query.storeId = filters.storeId;
    }

    if (filters.userId) {
      query.userId = filters.userId;
    }

    if (filters.action) {
      query.action = filters.action;
    }

    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) {
        query.timestamp.$gte = filters.startDate;
      }
      if (filters.endDate) {
        query.timestamp.$lte = filters.endDate;
      }
    }

    let logs: any[] = [];
    let total = 0;

    if (!filters.type || filters.type === 'activity') {
      const activityLogs = await ActivityLog.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const activityTotal = await ActivityLog.countDocuments(query);

      logs = activityLogs.map((log) => ({ ...log, type: 'activity' }));
      total = activityTotal;
    } else if (filters.type === 'admin') {
      const adminQuery = { ...query };
      if (query.userId) {
        adminQuery.adminId = query.userId;
        delete adminQuery.userId;
      }

      const adminLogs = await AdminLog.find(adminQuery)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const adminTotal = await AdminLog.countDocuments(adminQuery);

      logs = adminLogs.map((log) => ({ ...log, type: 'admin' }));
      total = adminTotal;
    } else if (filters.type === 'error') {
      const errorLogs = await ErrorLog.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const errorTotal = await ErrorLog.countDocuments(query);

      logs = errorLogs.map((log) => ({ ...log, type: 'error' }));
      total = errorTotal;
    }

    return {
      logs,
      total,
      page,
      limit,
      hasNext: skip + limit < total,
    };
  }
}

export const adminService = new AdminService();
