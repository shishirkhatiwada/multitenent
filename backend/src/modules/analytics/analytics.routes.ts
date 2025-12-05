import { Router } from 'express';
import { AnalyticsController } from './analytics.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  analyticsDateRangeSchema,
  revenueQuerySchema,
  trendingProductsSchema,
  trackEventSchema,
} from './analytics.validation';

const router = Router();
const analyticsController = new AnalyticsController();

// Apply authentication and tenant middleware to all routes (auth must be first)
router.use(authenticate);
router.use(tenantMiddleware);

/**
 * GET /api/v1/analytics/overview
 * Get analytics overview for a store
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/overview',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(analyticsDateRangeSchema),
  analyticsController.getOverview
);

/**
 * GET /api/v1/analytics/sales
 * Get sales metrics for a store
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/sales',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(analyticsDateRangeSchema),
  analyticsController.getSalesMetrics
);

/**
 * GET /api/v1/analytics/orders
 * Get order metrics breakdown by status
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/orders',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(analyticsDateRangeSchema),
  analyticsController.getOrderMetrics
);

/**
 * GET /api/v1/analytics/products/trending
 * Get trending products based on sales volume
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/products/trending',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(trendingProductsSchema),
  analyticsController.getTrendingProducts
);

/**
 * GET /api/v1/analytics/revenue
 * Get revenue time-series data
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/revenue',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(revenueQuerySchema),
  analyticsController.getRevenueTimeSeries
);

/**
 * GET /api/v1/analytics/visitors
 * Get visitor analytics
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/visitors',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(analyticsDateRangeSchema),
  analyticsController.getVisitorAnalytics
);

/**
 * POST /api/v1/analytics/events
 * Track analytics event
 * Access: Public (for storefront tracking)
 */
router.post(
  '/events',
  validate(trackEventSchema),
  analyticsController.trackEvent
);

export default router;
