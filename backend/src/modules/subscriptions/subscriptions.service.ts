import { prisma } from '../../config/database';
import Stripe from 'stripe';
import { emailService } from '../../services/email.service';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-11-17.clover'
});

// Subscription tier limits and features
const SUBSCRIPTION_LIMITS = {
  FREE: {
    maxProducts: 10,
    maxOrders: 50,
    maxStorage: 100 * 1024 * 1024, // 100MB
    features: {
      advancedAnalytics: false,
      customThemes: false,
      aiFeatures: false,
      customDomain: false,
      prioritySupport: false
    }
  },
  BASIC: {
    maxProducts: 100,
    maxOrders: 500,
    maxStorage: 1024 * 1024 * 1024, // 1GB
    features: {
      advancedAnalytics: true,
      customThemes: false,
      aiFeatures: true,
      customDomain: false,
      prioritySupport: false
    }
  },
  PRO: {
    maxProducts: -1, // unlimited
    maxOrders: -1, // unlimited
    maxStorage: 10 * 1024 * 1024 * 1024, // 10GB
    features: {
      advancedAnalytics: true,
      customThemes: true,
      aiFeatures: true,
      customDomain: true,
      prioritySupport: true
    }
  }
};

// Stripe price IDs (these should be set in environment variables)
const STRIPE_PRICE_IDS = {
  BASIC: process.env.STRIPE_BASIC_PRICE_ID || 'price_basic',
  PRO: process.env.STRIPE_PRO_PRICE_ID || 'price_pro'
};

interface SubscribeInput {
  tier: 'BASIC' | 'PRO';
  email: string;
}

interface UpgradeInput {
  newTier: 'BASIC' | 'PRO';
}

class SubscriptionsService {
  /**
   * Get all available subscription plans
   */
  async getPlans() {
    return [
      {
        tier: 'FREE',
        name: 'Free',
        price: 0,
        interval: 'month',
        limits: SUBSCRIPTION_LIMITS.FREE,
        features: [
          'Up to 10 products',
          'Up to 50 orders',
          '100MB storage',
          'Basic analytics',
          'Email support'
        ]
      },
      {
        tier: 'BASIC',
        name: 'Basic',
        price: 29,
        interval: 'month',
        limits: SUBSCRIPTION_LIMITS.BASIC,
        features: [
          'Up to 100 products',
          'Up to 500 orders',
          '1GB storage',
          'Advanced analytics',
          'AI-powered features',
          'Email support'
        ]
      },
      {
        tier: 'PRO',
        name: 'Pro',
        price: 99,
        interval: 'month',
        limits: SUBSCRIPTION_LIMITS.PRO,
        features: [
          'Unlimited products',
          'Unlimited orders',
          '10GB storage',
          'Advanced analytics',
          'AI-powered features',
          'Custom themes',
          'Custom domain',
          'Priority support'
        ]
      }
    ];
  }

  /**
   * Create a new subscription for a store
   */
  async subscribe(storeId: string, input: SubscribeInput) {
    const { tier, email } = input;

    // Check if store already has a subscription
    const existingSubscription = await prisma.subscription.findUnique({
      where: { storeId }
    });

    if (existingSubscription && existingSubscription.tier !== 'FREE') {
      throw new Error('Store already has an active subscription');
    }

    // Create or retrieve Stripe customer
    let stripeCustomerId = existingSubscription?.stripeCustomerId;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email,
        metadata: {
          storeId
        }
      });
      stripeCustomerId = customer.id;
    }

    // Create Stripe subscription
    const stripeSubscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [
        {
          price: STRIPE_PRICE_IDS[tier]
        }
      ],
      payment_behavior: 'default_incomplete',
      payment_settings: {
        save_default_payment_method: 'on_subscription'
      },
      expand: ['latest_invoice.payment_intent']
    });

    // Create or update subscription in database
    const periodStart = typeof (stripeSubscription as any).current_period_start === 'number' 
      ? (stripeSubscription as any).current_period_start 
      : Date.now() / 1000;
    const periodEnd = typeof (stripeSubscription as any).current_period_end === 'number'
      ? (stripeSubscription as any).current_period_end
      : (Date.now() / 1000) + (30 * 24 * 60 * 60);

    const subscription = await prisma.subscription.upsert({
      where: { storeId },
      create: {
        storeId,
        tier,
        stripeCustomerId,
        stripeSubscriptionId: stripeSubscription.id,
        status: 'TRIALING',
        currentPeriodStart: new Date(periodStart * 1000),
        currentPeriodEnd: new Date(periodEnd * 1000)
      },
      update: {
        tier,
        stripeCustomerId,
        stripeSubscriptionId: stripeSubscription.id,
        status: 'TRIALING',
        currentPeriodStart: new Date(periodStart * 1000),
        currentPeriodEnd: new Date(periodEnd * 1000),
        cancelAtPeriodEnd: false
      }
    });

    // Get client secret for payment
    const invoice = stripeSubscription.latest_invoice as Stripe.Invoice;
    const paymentIntent = (invoice as any)?.payment_intent as Stripe.PaymentIntent | undefined;

    return {
      subscription,
      clientSecret: paymentIntent?.client_secret
    };
  }

  /**
   * Upgrade subscription to a higher tier
   */
  async upgrade(storeId: string, input: UpgradeInput) {
    const { newTier } = input;

    // Get current subscription
    const subscription = await prisma.subscription.findUnique({
      where: { storeId }
    });

    if (!subscription) {
      throw new Error('No subscription found for this store');
    }

    // Validate upgrade path
    const tierOrder = { FREE: 0, BASIC: 1, PRO: 2 };
    if (tierOrder[newTier] <= tierOrder[subscription.tier]) {
      throw new Error('Can only upgrade to a higher tier');
    }

    // If upgrading from FREE, create new subscription
    if (subscription.tier === 'FREE') {
      throw new Error('Please use the subscribe endpoint to upgrade from FREE tier');
    }

    // Update Stripe subscription with proration
    if (subscription.stripeSubscriptionId) {
      const stripeSubscription = await stripe.subscriptions.retrieve(
        subscription.stripeSubscriptionId
      );

      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        items: [
          {
            id: stripeSubscription.items.data[0].id,
            price: STRIPE_PRICE_IDS[newTier]
          }
        ],
        proration_behavior: 'create_prorations'
      });

      // Retrieve updated subscription
      const updatedStripeSubscription = await stripe.subscriptions.retrieve(
        subscription.stripeSubscriptionId
      );

      // Update database
      const updatedPeriodStart = typeof (updatedStripeSubscription as any).current_period_start === 'number'
        ? (updatedStripeSubscription as any).current_period_start
        : Date.now() / 1000;
      const updatedPeriodEnd = typeof (updatedStripeSubscription as any).current_period_end === 'number'
        ? (updatedStripeSubscription as any).current_period_end
        : (Date.now() / 1000) + (30 * 24 * 60 * 60);

      const updatedSubscription = await prisma.subscription.update({
        where: { storeId },
        data: {
          tier: newTier,
          currentPeriodStart: new Date(updatedPeriodStart * 1000),
          currentPeriodEnd: new Date(updatedPeriodEnd * 1000)
        },
        include: {
          store: {
            include: {
              owner: {
                select: {
                  email: true,
                },
              },
            },
          },
        },
      });

      // Send subscription upgraded email
      if (updatedSubscription.store.owner?.email) {
        emailService.sendSubscriptionNotification(
          {
            storeOwnerName: updatedSubscription.store.owner.email.split('@')[0],
            storeName: updatedSubscription.store.name,
            notificationType: 'subscription_upgraded',
            details: `Your subscription has been upgraded to ${newTier} tier.`,
          },
          updatedSubscription.store.owner.email
        ).catch((error) => {
          console.error('Failed to send subscription upgrade email:', error);
        });
      }

      return updatedSubscription;
    }

    throw new Error('Stripe subscription not found');
  }

  /**
   * Cancel subscription at period end
   */
  async cancel(storeId: string) {
    // Get current subscription
    const subscription = await prisma.subscription.findUnique({
      where: { storeId }
    });

    if (!subscription) {
      throw new Error('No subscription found for this store');
    }

    if (subscription.tier === 'FREE') {
      throw new Error('Cannot cancel FREE tier subscription');
    }

    // Cancel Stripe subscription at period end
    if (subscription.stripeSubscriptionId) {
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true
      });

      // Update database
      const updatedSubscription = await prisma.subscription.update({
        where: { storeId },
        data: {
          cancelAtPeriodEnd: true
        },
        include: {
          store: {
            include: {
              owner: {
                select: {
                  email: true,
                },
              },
            },
          },
        },
      });

      // Send subscription cancelled email
      if (updatedSubscription.store.owner?.email) {
        emailService.sendSubscriptionNotification(
          {
            storeOwnerName: updatedSubscription.store.owner.email.split('@')[0],
            storeName: updatedSubscription.store.name,
            notificationType: 'subscription_cancelled',
            details: `Your subscription will remain active until ${updatedSubscription.currentPeriodEnd.toLocaleDateString()}.`,
          },
          updatedSubscription.store.owner.email
        ).catch((error) => {
          console.error('Failed to send subscription cancellation email:', error);
        });
      }

      return updatedSubscription;
    }

    throw new Error('Stripe subscription not found');
  }

  /**
   * Get current subscription for a store
   */
  async getCurrentSubscription(storeId: string) {
    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
      include: {
        store: {
          select: {
            name: true,
            subdomain: true
          }
        }
      }
    });

    if (!subscription) {
      // Return default FREE subscription if none exists
      return {
        tier: 'FREE',
        status: 'ACTIVE',
        limits: SUBSCRIPTION_LIMITS.FREE,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
      };
    }

    const tier = subscription.tier as 'FREE' | 'BASIC' | 'PRO';
    return {
      ...subscription,
      limits: SUBSCRIPTION_LIMITS[tier]
    };
  }

  /**
   * Get invoices for a store
   */
  async getInvoices(storeId: string) {
    const subscription = await prisma.subscription.findUnique({
      where: { storeId }
    });

    if (!subscription || !subscription.stripeCustomerId) {
      return [];
    }

    // Retrieve invoices from Stripe
    const invoices = await stripe.invoices.list({
      customer: subscription.stripeCustomerId,
      limit: 100
    });

    return invoices.data.map(invoice => ({
      id: invoice.id,
      number: invoice.number,
      amount: invoice.amount_paid / 100, // Convert from cents
      currency: invoice.currency,
      status: invoice.status,
      pdfUrl: invoice.invoice_pdf,
      hostedUrl: invoice.hosted_invoice_url,
      created: new Date(invoice.created * 1000),
      periodStart: new Date(invoice.period_start * 1000),
      periodEnd: new Date(invoice.period_end * 1000)
    }));
  }

  /**
   * Check if a store can perform an action based on subscription limits
   */
  async checkFeatureLimit(storeId: string, feature: 'products' | 'orders' | 'storage' | 'advancedAnalytics' | 'customThemes' | 'aiFeatures' | 'customDomain') {
    const subscription = await this.getCurrentSubscription(storeId);
    const tier = subscription.tier as 'FREE' | 'BASIC' | 'PRO';
    const limits = SUBSCRIPTION_LIMITS[tier];

    // Check feature access
    if (feature === 'advancedAnalytics' || feature === 'customThemes' || feature === 'aiFeatures' || feature === 'customDomain') {
      return limits.features[feature];
    }

    // Check resource limits
    if (feature === 'products') {
      if (limits.maxProducts === -1) return true; // Unlimited
      
      const productCount = await prisma.product.count({
        where: { storeId }
      });
      
      return productCount < limits.maxProducts;
    }

    if (feature === 'orders') {
      if (limits.maxOrders === -1) return true; // Unlimited
      
      const orderCount = await prisma.order.count({
        where: { storeId }
      });
      
      return orderCount < limits.maxOrders;
    }

    return true;
  }

  /**
   * Handle Stripe webhook events
   */
  async handleWebhook(event: Stripe.Event) {
    switch (event.type) {
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      
      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      
      case 'invoice.payment_succeeded':
        await this.handlePaymentSucceeded(event.data.object as Stripe.Invoice);
        break;
      
      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }

  /**
   * Handle subscription updated webhook
   */
  private async handleSubscriptionUpdated(stripeSubscription: Stripe.Subscription) {
    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId: stripeSubscription.id }
    });

    if (!subscription) {
      console.error('Subscription not found for Stripe subscription:', stripeSubscription.id);
      return;
    }

    // Map Stripe status to our status
    let status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'TRIALING' = 'ACTIVE';
    if (stripeSubscription.status === 'past_due') status = 'PAST_DUE';
    if (stripeSubscription.status === 'canceled') status = 'CANCELLED';
    if (stripeSubscription.status === 'trialing') status = 'TRIALING';

    const periodStart = typeof (stripeSubscription as any).current_period_start === 'number'
      ? (stripeSubscription as any).current_period_start
      : Date.now() / 1000;
    const periodEnd = typeof (stripeSubscription as any).current_period_end === 'number'
      ? (stripeSubscription as any).current_period_end
      : (Date.now() / 1000) + (30 * 24 * 60 * 60);

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status,
        currentPeriodStart: new Date(periodStart * 1000),
        currentPeriodEnd: new Date(periodEnd * 1000),
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end || false
      }
    });
  }

  /**
   * Handle subscription deleted webhook
   */
  private async handleSubscriptionDeleted(stripeSubscription: Stripe.Subscription) {
    const subscription = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId: stripeSubscription.id }
    });

    if (!subscription) {
      console.error('Subscription not found for Stripe subscription:', stripeSubscription.id);
      return;
    }

    // Downgrade to FREE tier
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        tier: 'FREE',
        status: 'CANCELLED',
        stripeSubscriptionId: null
      }
    });
  }

  /**
   * Handle payment succeeded webhook
   */
  private async handlePaymentSucceeded(invoice: Stripe.Invoice) {
    const subscription = await prisma.subscription.findFirst({
      where: { stripeCustomerId: invoice.customer as string }
    });

    if (!subscription) {
      console.error('Subscription not found for customer:', invoice.customer);
      return;
    }

    // Update subscription status to ACTIVE
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'ACTIVE'
      }
    });

    // TODO: Send payment success email
  }

  /**
   * Handle payment failed webhook
   */
  private async handlePaymentFailed(invoice: Stripe.Invoice) {
    const subscription = await prisma.subscription.findFirst({
      where: { stripeCustomerId: invoice.customer as string },
      include: {
        store: {
          include: {
            owner: {
              select: {
                email: true,
              },
            },
          },
        },
      },
    });

    if (!subscription) {
      console.error('Subscription not found for customer:', invoice.customer);
      return;
    }

    // Update subscription status to PAST_DUE
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'PAST_DUE'
      }
    });

    // Send payment failed email
    if (subscription.store.owner?.email) {
      emailService.sendSubscriptionNotification(
        {
          storeOwnerName: subscription.store.owner.email.split('@')[0],
          storeName: subscription.store.name,
          notificationType: 'payment_failed',
          details: 'Please update your payment method to avoid service interruption.',
        },
        subscription.store.owner.email
      ).catch((error) => {
        console.error('Failed to send payment failed email:', error);
      });
    }
  }
}

export const subscriptionsService = new SubscriptionsService();
export { SubscriptionsService, SUBSCRIPTION_LIMITS };
