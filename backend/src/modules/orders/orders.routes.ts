import { Router } from 'express';
import { OrderController } from './orders.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  createOrderSchema,
  updateOrderSchema,
  createRefundSchema,
  orderFiltersSchema,
} from './orders.validation';

const router = Router();
const orderController = new OrderController();

// Apply authentication middleware to all routes (must be before tenant middleware)
router.use(authenticate);

// Apply tenant middleware to all routes
router.use(tenantMiddleware);

/**
 * GET /api/v1/orders
 * Get all orders with filters and pagination
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(orderFiltersSchema),
  orderController.getOrders
);

/**
 * GET /api/v1/orders/stats
 * Get order statistics
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.get(
  '/stats',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  orderController.getOrderStats
);

/**
 * POST /api/v1/orders
 * Create a new order
 * Access: CUSTOMER, STORE_OWNER, SUPER_ADMIN
 */
router.post(
  '/',
  validate(createOrderSchema),
  orderController.createOrder
);

/**
 * GET /api/v1/orders/:id
 * Get order by ID
 * Access: CUSTOMER (own orders), STORE_OWNER, SUPER_ADMIN
 */
router.get('/:id', orderController.getOrderById);

/**
 * PATCH /api/v1/orders/:id
 * Update order
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.patch(
  '/:id',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(updateOrderSchema),
  orderController.updateOrder
);

/**
 * POST /api/v1/orders/:id/cancel
 * Cancel order
 * Access: CUSTOMER (own orders), STORE_OWNER, SUPER_ADMIN
 */
router.post('/:id/cancel', orderController.cancelOrder);

/**
 * POST /api/v1/orders/:id/refund
 * Create refund for order
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.post(
  '/:id/refund',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(createRefundSchema),
  orderController.createRefund
);

/**
 * POST /api/v1/orders/:id/ship
 * Mark order as shipped
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.post(
  '/:id/ship',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  orderController.shipOrder
);

/**
 * POST /api/v1/orders/:id/deliver
 * Mark order as delivered
 * Access: STORE_OWNER, SUPER_ADMIN
 */
router.post(
  '/:id/deliver',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  orderController.deliverOrder
);

export default router;
