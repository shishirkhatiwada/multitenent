import { Request, Response } from 'express';
import { AnalyticsService } from './analytics.service';
import { ResponseUtil } from '../../utils/response.util';
import { HTTP_STATUS } from '../../config/constants';

export class AnalyticsController {
  private analyticsService: AnalyticsService;

  constructor() {
    this.analyticsService = new AnalyticsService();
  }

  /**
   * GET /api/v1/analytics/overview
   * Get analytics overview for a store
   */
  getOverview = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const overview = await this.analyticsService.getOverview(storeId, startDate, endDate);

      return ResponseUtil.success(res, overview);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'ANALYTICS_OVERVIEW_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/analytics/sales
   * Get sales metrics for a store
   */
  getSalesMetrics = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const salesMetrics = await this.analyticsService.getSalesMetrics(storeId, startDate, endDate);

      return ResponseUtil.success(res, salesMetrics);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'SALES_METRICS_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/analytics/orders
   * Get order metrics breakdown by status
   */
  getOrderMetrics = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const orderMetrics = await this.analyticsService.getOrderMetrics(storeId, startDate, endDate);

      return ResponseUtil.success(res, orderMetrics);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'ORDER_METRICS_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/analytics/products/trending
   * Get trending products based on sales volume
   */
  getTrendingProducts = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const limit = parseInt(req.query.limit as string) || 10;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const trendingProducts = await this.analyticsService.getTrendingProducts(
        storeId,
        limit,
        startDate,
        endDate
      );

      return ResponseUtil.success(res, trendingProducts);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'TRENDING_PRODUCTS_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/analytics/revenue
   * Get revenue time-series data
   */
  getRevenueTimeSeries = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const interval = (req.query.interval as 'day' | 'week' | 'month') || 'day';

      if (!startDate || !endDate) {
        return ResponseUtil.error(
          res,
          'MISSING_DATE_RANGE',
          'Start date and end date are required',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const revenueData = await this.analyticsService.getRevenueTimeSeries(
        storeId,
        startDate,
        endDate,
        interval
      );

      return ResponseUtil.success(res, revenueData);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'REVENUE_TIMESERIES_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * POST /api/v1/analytics/events
   * Track analytics event
   */
  trackEvent = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      await this.analyticsService.trackEvent(storeId, req.body);

      return ResponseUtil.success(res, { tracked: true }, 'Event tracked successfully');
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'TRACK_EVENT_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/analytics/visitors
   * Get visitor analytics
   */
  getVisitorAnalytics = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const visitorAnalytics = await this.analyticsService.getVisitorAnalytics(storeId, startDate, endDate);

      return ResponseUtil.success(res, visitorAnalytics);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'VISITOR_ANALYTICS_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };
}
