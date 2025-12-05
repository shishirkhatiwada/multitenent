import { Router } from 'express';
import { subscriptionsController } from './subscriptions.controller';
import { validate } from '../../middleware/validation.middleware';
import { subscribeSchema, upgradeSchema } from './subscriptions.validation';
import { authenticate } from '../../middleware/auth.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';

const router = Router();

/**
 * @route   GET /api/v1/subscriptions/plans
 * @desc    Get all available subscription plans
 * @access  Public
 */
router.get('/plans', subscriptionsController.getPlans);

/**
 * @route   POST /api/v1/subscriptions/webhook
 * @desc    Handle Stripe webhook events
 * @access  Public (Stripe webhooks)
 * @note    This route should NOT have tenant middleware or authentication
 */
router.post('/webhook', subscriptionsController.handleWebhook);

// Apply authentication and tenant middleware to remaining routes (auth must be first)
router.use(authenticate);
router.use(tenantMiddleware);
router.use(rbac(['STORE_OWNER', 'SUPER_ADMIN']));

/**
 * @route   POST /api/v1/subscriptions/subscribe
 * @desc    Create a new subscription
 * @access  Private (Store Owner, Super Admin)
 */
router.post(
  '/subscribe',
  validate(subscribeSchema),
  subscriptionsController.subscribe
);

/**
 * @route   PATCH /api/v1/subscriptions/upgrade
 * @desc    Upgrade subscription to a higher tier
 * @access  Private (Store Owner, Super Admin)
 */
router.patch(
  '/upgrade',
  validate(upgradeSchema),
  subscriptionsController.upgrade
);

/**
 * @route   POST /api/v1/subscriptions/cancel
 * @desc    Cancel subscription at period end
 * @access  Private (Store Owner, Super Admin)
 */
router.post('/cancel', subscriptionsController.cancel);

/**
 * @route   GET /api/v1/subscriptions/current
 * @desc    Get current subscription for the store
 * @access  Private (Store Owner, Super Admin)
 */
router.get('/current', subscriptionsController.getCurrentSubscription);

/**
 * @route   GET /api/v1/subscriptions/invoices
 * @desc    Get invoices for the store
 * @access  Private (Store Owner, Super Admin)
 */
router.get('/invoices', subscriptionsController.getInvoices);

export default router;
