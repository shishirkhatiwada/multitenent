# Payment Processing Module

This module handles payment processing for multiple payment gateways including Stripe, Khalti, eSewa, and Cash on Delivery (COD).

## Features

- **Stripe Integration**: Create payment intents and handle webhooks
- **Khalti Integration**: Initiate payments and verify transactions
- **eSewa Integration**: Generate payment forms and handle callbacks
- **COD Support**: Create orders without payment processing
- **Webhook Verification**: Secure webhook signature verification for Stripe
- **Payment Status Management**: Track and update payment statuses

## API Endpoints

### Stripe

#### Create Payment Intent
```
POST /api/v1/payments/stripe/create-intent
```

**Request Body:**
```json
{
  "orderId": "order_id",
  "amount": 100.00,
  "currency": "usd",
  "metadata": {
    "customField": "value"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "clientSecret": "pi_xxx_secret_xxx",
    "paymentIntentId": "pi_xxx"
  }
}
```

#### Stripe Webhook
```
POST /api/v1/payments/webhooks/stripe
```

**Headers:**
- `stripe-signature`: Webhook signature from Stripe

**Supported Events:**
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `payment_intent.canceled`

### Khalti

#### Initiate Payment
```
POST /api/v1/payments/khalti/initiate
```

**Request Body:**
```json
{
  "orderId": "order_id",
  "amount": 1000,
  "productIdentity": "product_id",
  "productName": "Product Name",
  "productUrl": "https://example.com/product",
  "customerInfo": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "9841234567"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "paymentUrl": "https://khalti.com/payment/xxx",
    "pidx": "khalti_pidx_xxx"
  }
}
```

#### Khalti Webhook
```
POST /api/v1/payments/webhooks/khalti
```

**Request Body:**
```json
{
  "pidx": "khalti_pidx_xxx",
  "purchase_order_id": "ORD-XXX",
  "status": "Completed"
}
```

### eSewa

#### Initiate Payment
```
POST /api/v1/payments/esewa/initiate
```

**Request Body:**
```json
{
  "orderId": "order_id",
  "amount": 1000,
  "taxAmount": 100,
  "serviceCharge": 50,
  "deliveryCharge": 50,
  "productCode": "EPAYTEST",
  "successUrl": "https://example.com/success",
  "failureUrl": "https://example.com/failure"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "paymentUrl": "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    "formData": {
      "amount": "1000",
      "tax_amount": "100",
      "total_amount": "1200",
      "transaction_uuid": "ORD-XXX",
      "product_code": "EPAYTEST",
      "signature": "xxx"
    }
  }
}
```

#### eSewa Webhook
```
POST /api/v1/payments/webhooks/esewa
```

**Request Body:**
```json
{
  "transaction_uuid": "ORD-XXX",
  "status": "COMPLETE",
  "transaction_code": "esewa_txn_xxx"
}
```

### Payment Queries

#### Get Payment by Order ID
```
GET /api/v1/payments/orders/:orderId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "payment_id",
    "orderId": "order_id",
    "amount": "100.00",
    "method": "STRIPE",
    "status": "PAID",
    "transactionId": "pi_xxx",
    "metadata": {},
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### Get All Payments
```
GET /api/v1/payments?status=PAID&method=STRIPE&page=1&limit=20
```

**Query Parameters:**
- `status`: Filter by payment status (PENDING, PAID, FAILED, REFUNDED)
- `method`: Filter by payment method (STRIPE, KHALTI, ESEWA, COD)
- `startDate`: Filter by start date (ISO 8601)
- `endDate`: Filter by end date (ISO 8601)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "hasNext": true
  }
}
```

## Environment Variables

```bash
# Stripe
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Khalti
KHALTI_SECRET_KEY=xxx

# eSewa
ESEWA_MERCHANT_ID=xxx
ESEWA_SECRET_KEY=xxx
```

## Payment Flow

### Stripe Flow
1. Client creates payment intent via API
2. Client completes payment on Stripe
3. Stripe sends webhook to `/api/v1/payments/webhooks/stripe`
4. System verifies webhook signature
5. System updates order and payment status

### Khalti Flow
1. Client initiates payment via API
2. Client is redirected to Khalti payment page
3. After payment, Khalti sends webhook
4. System verifies payment with Khalti API
5. System updates order and payment status

### eSewa Flow
1. Client initiates payment via API
2. Client submits form to eSewa
3. After payment, eSewa redirects to success/failure URL
4. eSewa sends webhook with transaction details
5. System updates order and payment status

### COD Flow
1. Order is created with COD payment method
2. Payment record is created with PENDING status
3. No payment processing required
4. Payment is marked as PAID upon delivery

## Security

- **Stripe Webhooks**: Signature verification using `stripe-signature` header
- **Khalti Webhooks**: Payment verification via Khalti API lookup
- **eSewa Webhooks**: HMAC signature verification
- **Authentication**: All non-webhook endpoints require authentication
- **Tenant Isolation**: All payments are scoped to store

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

Common error codes:
- `STORE_ID_REQUIRED`: Store context is missing
- `MISSING_REQUIRED_FIELDS`: Required fields are missing
- `PAYMENT_INTENT_CREATION_FAILED`: Failed to create Stripe payment intent
- `WEBHOOK_PROCESSING_FAILED`: Failed to process webhook
- `KHALTI_INITIATION_FAILED`: Failed to initiate Khalti payment
- `ESEWA_INITIATION_FAILED`: Failed to initiate eSewa payment
- `PAYMENT_NOT_FOUND`: Payment record not found

## Testing

### Stripe Test Cards
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- Requires authentication: `4000 0025 0000 3155`

### Khalti Test Credentials
Use Khalti sandbox environment for testing.

### eSewa Test Credentials
Use eSewa test merchant ID for testing.

## Notes

- All amounts are in the smallest currency unit (e.g., cents for USD, paisa for NPR)
- Webhook endpoints do not require authentication
- Payment records are automatically created when initiating payments
- Order status is automatically updated when payment is confirmed
- Failed payments can be retried by creating a new payment intent
