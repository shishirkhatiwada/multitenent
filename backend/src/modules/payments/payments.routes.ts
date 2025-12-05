import { Router } from 'express';
import { PaymentController } from './payments.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  createStripeIntentSchema,
  initiateKhaltiSchema,
  initiateEsewaSchema,
  getPaymentsSchema,
} from './payments.validation';
import express from 'express';

const router = Router();
const paymentController = new PaymentController();

// Stripe routes
router.post(
  '/stripe/create-intent',
  tenantMiddleware,
  authenticate,
  validate(createStripeIntentSchema),
  paymentController.createStripeIntent
);

// Stripe webhook - no auth required, uses raw body
router.post(
  '/webhooks/stripe',
  express.raw({ type: 'application/json' }),
  paymentController.handleStripeWebhook
);

// Khalti routes
router.post(
  '/khalti/initiate',
  tenantMiddleware,
  authenticate,
  validate(initiateKhaltiSchema),
  paymentController.initiateKhalti
);

router.post(
  '/webhooks/khalti',
  paymentController.handleKhaltiWebhook
);

// eSewa routes
router.post(
  '/esewa/initiate',
  tenantMiddleware,
  authenticate,
  validate(initiateEsewaSchema),
  paymentController.initiateEsewa
);

router.post(
  '/webhooks/esewa',
  paymentController.handleEsewaWebhook
);

// Payment query routes
router.get(
  '/orders/:orderId',
  tenantMiddleware,
  authenticate,
  paymentController.getPaymentByOrderId
);

router.get(
  '/',
  tenantMiddleware,
  authenticate,
  validate(getPaymentsSchema),
  paymentController.getPayments
);

export default router;
