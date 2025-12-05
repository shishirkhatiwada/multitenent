# Order Management Module

This module handles all order-related operations including order creation, status management, cancellations, refunds, and order lifecycle tracking.

## Features

- ✅ Create orders from cart with inventory validation
- ✅ Generate unique order numbers
- ✅ Apply discount codes with validation
- ✅ Calculate order totals (subtotal, discount, shipping, tax)
- ✅ Manage order status transitions
- ✅ Cancel orders with automatic inventory restoration
- ✅ Create and manage refunds
- ✅ Track order lifecycle (PENDING → PAID → PROCESSING → SHIPPED → DELIVERED)
- ✅ Get order statistics and analytics

## Order Status Flow

```
PENDING → PAID → PROCESSING → SHIPPED → DELIVERED
   ↓        ↓         ↓
CANCELLED ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← 
   ↓
REFUNDED
```

### Valid Status Transitions

- **PENDING** → PAID, CANCELLED
- **PAID** → PROCESSING, CANCELLED
- **PROCESSING** → SHIPPED, CANCELLED
- **SHIPPED** → DELIVERED
- **DELIVERED** → REFUNDED
- **CANCELLED** → REFUNDED

## API Endpoints

### Get Orders
```
GET /api/v1/orders
Query Parameters:
  - status: Filter by order status
  - paymentStatus: Filter by payment status
  - customerId: Filter by customer
  - startDate: Filter by start date
  - endDate: Filter by end date
  - search: Search by order number or customer email
  - page: Page number (default: 1)
  - limit: Items per page (default: 20, max: 100)

Access: STORE_OWNER, SUPER_ADMIN
```

### Create Order
```
POST /api/v1/orders
Body:
{
  "customerId": "string (optional)",
  "paymentMethod": "STRIPE | KHALTI | ESEWA | COD",
  "items": [
    {
      "variantId": "string",
      "quantity": number,
      "price": number
    }
  ],
  "shippingAddress": {
    "firstName": "string",
    "lastName": "string",
    "address": "string",
    "city": "string",
    "state": "string",
    "postalCode": "string",
    "country": "string",
    "phone": "string"
  },
  "billingAddress": { ... },
  "discountCode": "string (optional)",
  "shipping": number (optional),
  "tax": number (optional),
  "notes": "string (optional)"
}

Access: CUSTOMER, STORE_OWNER, SUPER_ADMIN
```

### Get Order by ID
```
GET /api/v1/orders/:id

Access: CUSTOMER (own orders), STORE_OWNER, SUPER_ADMIN
```

### Update Order
```
PATCH /api/v1/orders/:id
Body:
{
  "status": "PENDING | PAID | PROCESSING | SHIPPED | DELIVERED | CANCELLED | REFUNDED",
  "paymentStatus": "PENDING | PAID | FAILED | REFUNDED | PARTIALLY_REFUNDED",
  "notes": "string"
}

Access: STORE_OWNER, SUPER_ADMIN
```

### Cancel Order
```
POST /api/v1/orders/:id/cancel

- Automatically restores inventory
- Creates refund record if order was paid

Access: CUSTOMER (own orders), STORE_OWNER, SUPER_ADMIN
```

### Create Refund
```
POST /api/v1/orders/:id/refund
Body:
{
  "amount": number,
  "reason": "string (optional)"
}

Access: STORE_OWNER, SUPER_ADMIN
```

### Ship Order
```
POST /api/v1/orders/:id/ship

- Updates status to SHIPPED
- Can only ship orders with status PAID or PROCESSING

Access: STORE_OWNER, SUPER_ADMIN
```

### Deliver Order
```
POST /api/v1/orders/:id/deliver

- Updates status to DELIVERED
- Can only deliver orders with status SHIPPED

Access: STORE_OWNER, SUPER_ADMIN
```

### Get Order Statistics
```
GET /api/v1/orders/stats

Returns:
{
  "totalOrders": number,
  "pendingOrders": number,
  "completedOrders": number,
  "totalRevenue": number
}

Access: STORE_OWNER, SUPER_ADMIN
```

## Service Methods

### OrderService

#### `createOrder(storeId, data, userId?)`
Creates a new order with inventory validation and discount application.

**Features:**
- Validates inventory availability before creating order
- Applies and validates discount codes
- Generates unique order number
- Deducts inventory in transaction
- Updates discount usage count

**Throws:**
- `Insufficient inventory` - When items are out of stock
- `Discount code errors` - When discount is invalid, expired, or at usage limit

#### `getOrderById(orderId, storeId)`
Retrieves a single order with all related data (items, customer, payments, refunds).

#### `getOrders(storeId, filters, page, limit)`
Retrieves orders with filtering and pagination.

#### `updateOrder(orderId, storeId, data)`
Updates order details with status transition validation.

#### `cancelOrder(orderId, storeId, userId?)`
Cancels an order and restores inventory.

**Features:**
- Validates order can be cancelled (PENDING, PAID, or PROCESSING status)
- Restores inventory for all order items
- Creates refund record if order was paid

#### `createRefund(orderId, storeId, data)`
Creates a refund for an order.

**Features:**
- Validates order can be refunded (DELIVERED or CANCELLED status)
- Validates refund amount doesn't exceed order total
- Supports partial refunds
- Updates order payment status

#### `shipOrder(orderId, storeId)`
Marks order as shipped.

#### `deliverOrder(orderId, storeId)`
Marks order as delivered.

#### `getOrderStats(storeId)`
Returns order statistics for a store.

## Order Number Format

Order numbers follow the format: `ORD-{TIMESTAMP}-{RANDOM}`

Example: `ORD-L8K9M2N3-A4B5`

- Timestamp: Base36 encoded timestamp for uniqueness
- Random: 4-character random string for additional uniqueness

## Discount Code Validation

When applying a discount code, the system validates:

1. **Existence**: Discount code exists for the store
2. **Start Date**: Discount has started (if startsAt is set)
3. **End Date**: Discount hasn't expired (if endsAt is set)
4. **Usage Limit**: Discount hasn't reached max uses (if maxUses is set)
5. **Minimum Purchase**: Order subtotal meets minimum requirement (if minPurchase is set)

### Discount Types

- **PERCENTAGE**: Reduces order by percentage (e.g., 10% off)
- **FIXED**: Reduces order by fixed amount (e.g., $10 off)
- **FREE_SHIPPING**: Removes shipping cost

## Inventory Management

The order module integrates with the inventory service to:

1. **Check Availability**: Before creating order, validates all items are in stock
2. **Deduct Inventory**: On order creation, deducts inventory in transaction
3. **Restore Inventory**: On order cancellation, restores inventory with logging

All inventory operations are atomic and logged for audit trail.

## Error Handling

### Common Errors

- `INSUFFICIENT_INVENTORY`: One or more items are out of stock
- `DISCOUNT_ERROR`: Discount code is invalid, expired, or at usage limit
- `INVALID_STATUS_TRANSITION`: Attempted status change is not allowed
- `INVALID_CANCELLATION`: Order cannot be cancelled in current status
- `INVALID_REFUND`: Order cannot be refunded or refund amount is invalid
- `ORDER_NOT_FOUND`: Order doesn't exist or doesn't belong to store

## Testing

Run tests:
```bash
npm test -- orders.service.test.ts
```

The test suite covers:
- Order number generation
- Total calculations
- Status transition validation
- Order retrieval
- Order statistics

## Requirements Validated

This module implements the following requirements from the design document:

- **Requirement 6.1**: Order creation with PENDING status
- **Requirement 6.2**: Payment confirmation and status updates
- **Requirement 6.3**: Order shipping and status transitions
- **Requirement 6.4**: Order cancellation with inventory restoration
- **Requirement 6.5**: Refund creation and management

## Related Modules

- **Inventory Module**: For inventory validation and management
- **Product Module**: For product and variant data
- **Customer Module**: For customer information
- **Discount Module**: For discount code validation
- **Payment Module**: For payment processing (future integration)
