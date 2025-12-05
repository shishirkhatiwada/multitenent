import { Request, Response } from 'express';
import { subscriptionsService } from './subscriptions.service';
import { ResponseUtil } from '../../utils/response.util';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-11-17.clover'
});

class SubscriptionsController {
  /**
   * GET /api/v1/subscriptions/plans
   * Get all available subscription plans
   */
  async getPlans(_req: Request, res: Response) {
    try {
      const plans = await subscriptionsService.getPlans();
      return ResponseUtil.success(res, plans, 'Subscription plans retrieved successfully');
    } catch (error: any) {
      return ResponseUtil.error(res, 'GET_PLANS_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/subscriptions/subscribe
   * Create a new subscription
   */
  async subscribe(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { tier, email } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const result = await subscriptionsService.subscribe(storeId, { tier, email });

      return ResponseUtil.success(
        res,
        result,
        'Subscription created successfully. Complete payment to activate.',
        201
      );
    } catch (error: any) {
      if (error.message.includes('already has')) {
        return ResponseUtil.error(res, 'SUBSCRIPTION_EXISTS', error.message, 409);
      }
      return ResponseUtil.error(res, 'SUBSCRIBE_ERROR', error.message, 500);
    }
  }

  /**
   * PATCH /api/v1/subscriptions/upgrade
   * Upgrade subscription to a higher tier
   */
  async upgrade(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { newTier } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const subscription = await subscriptionsService.upgrade(storeId, { newTier });

      return ResponseUtil.success(
        res,
        subscription,
        'Subscription upgraded successfully'
      );
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      if (error.message.includes('higher tier') || error.message.includes('subscribe endpoint')) {
        return ResponseUtil.error(res, 'INVALID_UPGRADE', error.message, 400);
      }
      return ResponseUtil.error(res, 'UPGRADE_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/subscriptions/cancel
   * Cancel subscription at period end
   */
  async cancel(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const subscription = await subscriptionsService.cancel(storeId);

      return ResponseUtil.success(
        res,
        subscription,
        'Subscription will be cancelled at the end of the current billing period'
      );
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      if (error.message.includes('Cannot cancel')) {
        return ResponseUtil.error(res, 'INVALID_CANCELLATION', error.message, 400);
      }
      return ResponseUtil.error(res, 'CANCEL_ERROR', error.message, 500);
    }
  }

  /**
   * GET /api/v1/subscriptions/current
   * Get current subscription for the store
   */
  async getCurrentSubscription(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const subscription = await subscriptionsService.getCurrentSubscription(storeId);

      return ResponseUtil.success(
        res,
        subscription,
        'Current subscription retrieved successfully'
      );
    } catch (error: any) {
      return ResponseUtil.error(res, 'GET_SUBSCRIPTION_ERROR', error.message, 500);
    }
  }

  /**
   * GET /api/v1/subscriptions/invoices
   * Get invoices for the store
   */
  async getInvoices(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const invoices = await subscriptionsService.getInvoices(storeId);

      return ResponseUtil.success(
        res,
        invoices,
        'Invoices retrieved successfully'
      );
    } catch (error: any) {
      return ResponseUtil.error(res, 'GET_INVOICES_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/subscriptions/webhook
   * Handle Stripe webhook events
   */
  async handleWebhook(req: Request, res: Response) {
    try {
      const sig = req.headers['stripe-signature'] as string;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      if (!webhookSecret) {
        return ResponseUtil.error(res, 'WEBHOOK_CONFIG_ERROR', 'Webhook secret not configured', 500);
      }

      let event: Stripe.Event;

      try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } catch (err: any) {
        return ResponseUtil.error(res, 'WEBHOOK_SIGNATURE_ERROR', `Webhook signature verification failed: ${err.message}`, 400);
      }

      // Handle the event
      await subscriptionsService.handleWebhook(event);

      return ResponseUtil.success(res, { received: true }, 'Webhook processed successfully');
    } catch (error: any) {
      return ResponseUtil.error(res, 'WEBHOOK_ERROR', error.message, 500);
    }
  }
}

export const subscriptionsController = new SubscriptionsController();
