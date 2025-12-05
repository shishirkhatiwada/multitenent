import { prisma } from '../../config/database';
import { AnalyticsEvent } from '../../models/mongodb/AnalyticsEvent';

export interface AnalyticsOverview {
  totalSales: number;
  totalOrders: number;
  totalCustomers: number;
  conversionRate: number;
  averageOrderValue: number;
}

export interface SalesMetrics {
  totalRevenue: number;
  orderCount: number;
  averageOrderValue: number;
  period: {
    startDate: Date;
    endDate: Date;
  };
}

export interface OrderMetrics {
  totalOrders: number;
  pendingOrders: number;
  paidOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
}

export interface TrendingProduct {
  productId: string;
  productTitle: string;
  productSlug: string;
  totalSales: number;
  orderCount: number;
  revenue: number;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface CreateAnalyticsEventDto {
  eventType: 'page_view' | 'product_view' | 'add_to_cart' | 'purchase' | 'search';
  sessionId: string;
  customerId?: string;
  metadata?: {
    productId?: string;
    category?: string;
    searchQuery?: string;
    revenue?: number;
    [key: string]: any;
  };
}

export class AnalyticsService {
  /**
   * Get analytics overview for a store
   */
  async getOverview(storeId: string, startDate?: Date, endDate?: Date): Promise<AnalyticsOverview> {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.gte = startDate;
      if (endDate) dateFilter.createdAt.lte = endDate;
    }

    // Get total sales (paid orders only)
    const salesData = await prisma.order.aggregate({
      where: {
        storeId,
        paymentStatus: 'PAID',
        ...dateFilter,
      },
      _sum: {
        total: true,
      },
      _count: {
        id: true,
      },
    });

    const totalSales = Number(salesData._sum.total || 0);
    const totalOrders = salesData._count.id;

    // Get total customers
    const totalCustomers = await prisma.customer.count({
      where: {
        storeId,
        ...dateFilter,
      },
    });

    // Calculate conversion rate (orders / unique visitors)
    const uniqueVisitors = await AnalyticsEvent.distinct('sessionId', {
      storeId,
      eventType: 'page_view',
      ...(startDate || endDate ? {
        timestamp: {
          ...(startDate && { $gte: startDate }),
          ...(endDate && { $lte: endDate }),
        },
      } : {}),
    });

    const conversionRate = uniqueVisitors.length > 0 
      ? (totalOrders / uniqueVisitors.length) * 100 
      : 0;

    // Calculate average order value
    const averageOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

    return {
      totalSales,
      totalOrders,
      totalCustomers,
      conversionRate: Math.round(conversionRate * 100) / 100,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    };
  }

  /**
   * Get sales metrics for a store
   */
  async getSalesMetrics(storeId: string, startDate?: Date, endDate?: Date): Promise<SalesMetrics> {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.gte = startDate;
      if (endDate) dateFilter.createdAt.lte = endDate;
    }

    const salesData = await prisma.order.aggregate({
      where: {
        storeId,
        paymentStatus: 'PAID',
        ...dateFilter,
      },
      _sum: {
        total: true,
      },
      _count: {
        id: true,
      },
    });

    const totalRevenue = Number(salesData._sum.total || 0);
    const orderCount = salesData._count.id;
    const averageOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0;

    return {
      totalRevenue,
      orderCount,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      period: {
        startDate: startDate || new Date(0),
        endDate: endDate || new Date(),
      },
    };
  }

  /**
   * Get order metrics breakdown by status
   */
  async getOrderMetrics(storeId: string, startDate?: Date, endDate?: Date): Promise<OrderMetrics> {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.gte = startDate;
      if (endDate) dateFilter.createdAt.lte = endDate;
    }

    const [
      totalOrders,
      pendingOrders,
      paidOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
    ] = await Promise.all([
      prisma.order.count({ where: { storeId, ...dateFilter } }),
      prisma.order.count({ where: { storeId, status: 'PENDING', ...dateFilter } }),
      prisma.order.count({ where: { storeId, status: 'PAID', ...dateFilter } }),
      prisma.order.count({ where: { storeId, status: 'SHIPPED', ...dateFilter } }),
      prisma.order.count({ where: { storeId, status: 'DELIVERED', ...dateFilter } }),
      prisma.order.count({ where: { storeId, status: 'CANCELLED', ...dateFilter } }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      paidOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
    };
  }

  /**
   * Get trending products based on sales volume
   */
  async getTrendingProducts(
    storeId: string,
    limit: number = 10,
    startDate?: Date,
    endDate?: Date
  ): Promise<TrendingProduct[]> {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.gte = startDate;
      if (endDate) dateFilter.createdAt.lte = endDate;
    }

    // Get order items with product info, grouped by product
    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
          storeId,
          paymentStatus: 'PAID',
          ...dateFilter,
        },
      },
      include: {
        variant: {
          include: {
            product: true,
          },
        },
      },
    });

    // Aggregate by product
    const productSales = new Map<string, {
      productId: string;
      productTitle: string;
      productSlug: string;
      totalSales: number;
      orderCount: number;
      revenue: number;
    }>();

    for (const item of orderItems) {
      const productId = item.variant.product.id;
      const existing = productSales.get(productId);

      if (existing) {
        existing.totalSales += item.quantity;
        existing.orderCount += 1;
        existing.revenue += Number(item.total);
      } else {
        productSales.set(productId, {
          productId,
          productTitle: item.variant.product.title,
          productSlug: item.variant.product.slug,
          totalSales: item.quantity,
          orderCount: 1,
          revenue: Number(item.total),
        });
      }
    }

    // Convert to array and sort by total sales
    const trending = Array.from(productSales.values())
      .sort((a, b) => b.totalSales - a.totalSales)
      .slice(0, limit)
      .map(product => ({
        ...product,
        revenue: Math.round(product.revenue * 100) / 100,
      }));

    return trending;
  }

  /**
   * Get revenue time-series data
   */
  async getRevenueTimeSeries(
    storeId: string,
    startDate: Date,
    endDate: Date,
    interval: 'day' | 'week' | 'month' = 'day'
  ): Promise<RevenueDataPoint[]> {
    // Get all paid orders in the date range
    const orders = await prisma.order.findMany({
      where: {
        storeId,
        paymentStatus: 'PAID',
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        createdAt: true,
        total: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Group by interval
    const dataPoints = new Map<string, { revenue: number; orderCount: number }>();

    for (const order of orders) {
      const dateKey = this.getDateKey(order.createdAt, interval);
      const existing = dataPoints.get(dateKey);

      if (existing) {
        existing.revenue += Number(order.total);
        existing.orderCount += 1;
      } else {
        dataPoints.set(dateKey, {
          revenue: Number(order.total),
          orderCount: 1,
        });
      }
    }

    // Convert to array and sort by date
    const result = Array.from(dataPoints.entries())
      .map(([date, data]) => ({
        date,
        revenue: Math.round(data.revenue * 100) / 100,
        orderCount: data.orderCount,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return result;
  }

  /**
   * Helper to get date key based on interval
   */
  private getDateKey(date: Date, interval: 'day' | 'week' | 'month'): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    switch (interval) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'week':
        // Get ISO week number
        const weekNumber = this.getWeekNumber(date);
        return `${year}-W${String(weekNumber).padStart(2, '0')}`;
      case 'month':
        return `${year}-${month}`;
      default:
        return `${year}-${month}-${day}`;
    }
  }

  /**
   * Get ISO week number
   */
  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  /**
   * Track analytics event
   */
  async trackEvent(storeId: string, data: CreateAnalyticsEventDto): Promise<void> {
    await AnalyticsEvent.create({
      storeId,
      eventType: data.eventType,
      sessionId: data.sessionId,
      customerId: data.customerId,
      metadata: data.metadata || {},
      timestamp: new Date(),
    });
  }

  /**
   * Get visitor analytics
   */
  async getVisitorAnalytics(storeId: string, startDate?: Date, endDate?: Date): Promise<{
    totalPageViews: number;
    uniqueVisitors: number;
    productViews: number;
    addToCartEvents: number;
    searchEvents: number;
  }> {
    const dateFilter: any = { storeId };
    if (startDate || endDate) {
      dateFilter.timestamp = {};
      if (startDate) dateFilter.timestamp.$gte = startDate;
      if (endDate) dateFilter.timestamp.$lte = endDate;
    }

    const [
      totalPageViews,
      uniqueVisitors,
      productViews,
      addToCartEvents,
      searchEvents,
    ] = await Promise.all([
      AnalyticsEvent.countDocuments({ ...dateFilter, eventType: 'page_view' }),
      AnalyticsEvent.distinct('sessionId', { ...dateFilter, eventType: 'page_view' }).then(arr => arr.length),
      AnalyticsEvent.countDocuments({ ...dateFilter, eventType: 'product_view' }),
      AnalyticsEvent.countDocuments({ ...dateFilter, eventType: 'add_to_cart' }),
      AnalyticsEvent.countDocuments({ ...dateFilter, eventType: 'search' }),
    ]);

    return {
      totalPageViews,
      uniqueVisitors,
      productViews,
      addToCartEvents,
      searchEvents,
    };
  }
}
