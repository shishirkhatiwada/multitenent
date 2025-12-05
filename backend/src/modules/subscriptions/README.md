# Subscriptions Module

This module handles subscription management for the eCommerce SaaS platform, including Stripe integration for billing.

## Features

- **Subscription Plans**: FREE, BASIC, and PRO tiers with different limits
- **Stripe Integration**: Automated billing and payment processing
- **Feature Limits**: Enforce product, order, and storage limits based on tier
- **Subscription Upgrades**: Upgrade with automatic proration
- **Webhook Handling**: Process Stripe webhook events for subscription updates
- **Invoice Management**: Retrieve and display billing history

## Subscription Tiers

### FREE
- **Price**: $0/month
- **Limits**:
  - Up to 10 products
  - Up to 50 orders
  - 100MB storage
- **Features**:
  - Basic analytics
  - Email support

### BASIC
- **Price**: $29/month
- **Limits**:
  - Up to 100 products
  - Up to 500 orders
  - 1GB storage
- **Features**:
  - Advanced analytics
  - AI-powered features
  - Email support

### PRO
- **Price**: $99/month
- **Limits**:
  - Unlimited products
  - Unlimited orders
  - 10GB storage
- **Features**:
  - Advanced analytics
  - AI-powered features
  - Custom themes
  - Custom domain
  - Priority support

## API Endpoints

### Public Endpoints

#### Get Subscription Plans
```
GET /api/v1/subscriptions/plans
```

Returns all available subscription plans with pricing and features.

#### Stripe Webhook
```
POST /api/v1/subscriptions/webhook
```

Handles Stripe webhook events. Must include `stripe-signature` header.

### Protected Endpoints (Store Owner, Super Admin)

#### Subscribe to a Plan
```
POST /api/v1/subscriptions/subscribe
Content-Type: application/json

{
  "tier": "BASIC",
  "email": "owner@example.com"
}
```

Creates a new subscription. Returns a client secret for payment completion.

#### Upgrade Subscription
```
PATCH /api/v1/subscriptions/upgrade
Content-Type: application/json

{
  "newTier": "PRO"
}
```

Upgrades to a higher tier with automatic proration.

#### Cancel Subscription
```
POST /api/v1/subscriptions/cancel
```

Cancels subscription at the end of the current billing period.

#### Get Current Subscription
```
GET /api/v1/subscriptions/current
```

Returns the current subscription details including limits and status.

#### Get Invoices
```
GET /api/v1/subscriptions/invoices
```

Returns billing history with invoice PDFs.

## Environment Variables

Required environment variables:

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_BASIC_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
```

## Feature Limit Checking

Use the `checkFeatureLimit` method to enforce subscription limits:

```typescript
const canCreateProduct = await subscriptionsService.checkFeatureLimit(
  storeId,
  'products'
);

if (!canCreateProduct) {
  throw new Error('Product limit reached. Please upgrade your subscription.');
}
```

## Webhook Events

The module handles the following Stripe webhook events:

- `customer.subscription.updated`: Updates subscription status and period
- `customer.subscription.deleted`: Downgrades to FREE tier
- `invoice.payment_succeeded`: Activates subscription
- `invoice.payment_failed`: Marks subscription as PAST_DUE

## Testing

To test the subscription flow:

1. Use Stripe test mode with test cards
2. Test card: `4242 4242 4242 4242`
3. Use Stripe CLI to forward webhooks: `stripe listen --forward-to localhost:4000/api/v1/subscriptions/webhook`

## Implementation Notes

- Subscriptions are created in Stripe first, then synced to the database
- Upgrades use Stripe's proration feature for fair billing
- Cancellations take effect at period end (no immediate downgrade)
- FREE tier is the default and doesn't require Stripe
- Feature limits are checked before resource creation
