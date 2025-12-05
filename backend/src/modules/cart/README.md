# Cart Module

This module handles shopping cart functionality for the eCommerce platform, supporting both authenticated and guest users.

## Features

- **Add to Cart**: Add products to cart with inventory validation
- **Update Cart**: Modify item quantities
- **Remove Items**: Remove individual items from cart
- **Clear Cart**: Empty the entire cart
- **Checkout**: Create orders from cart items
- **Cart Sync**: Merge guest cart with customer cart on login
- **Inventory Validation**: Ensure sufficient stock before checkout

## Database Models

### Cart
- Stores cart information for customers or guest sessions
- Links to store via `storeId`
- Can be associated with either `customerId` (authenticated) or `sessionId` (guest)

### CartItem
- Individual items in a cart
- Links to product variant
- Tracks quantity

## API Endpoints

### GET /api/v1/cart
Get current cart with all items and totals.

**Headers:**
- `x-session-id`: Required for guest users
- `Authorization`: Optional for authenticated users

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "cart_id",
    "items": [
      {
        "id": "item_id",
        "variant": {
          "id": "variant_id",
          "title": "Product Title - Size M",
          "price": 29.99,
          "inventory": 10,
          "product": {
            "title": "Product Title",
            "images": [...]
          }
        },
        "quantity": 2
      }
    ],
    "subtotal": 59.98,
    "itemCount": 2
  }
}
```

### POST /api/v1/cart/items
Add item to cart.

**Body:**
```json
{
  "variantId": "variant_id",
  "quantity": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "item_id",
    "variant": {...},
    "quantity": 1
  },
  "message": "Item added to cart"
}
```

### PATCH /api/v1/cart/items/:itemId
Update cart item quantity.

**Body:**
```json
{
  "quantity": 3
}
```

### DELETE /api/v1/cart/items/:itemId
Remove item from cart.

### DELETE /api/v1/cart
Clear entire cart.

### POST /api/v1/cart/checkout
Create order from cart.

**Body:**
```json
{
  "shippingAddress": {
    "firstName": "John",
    "lastName": "Doe",
    "address1": "123 Main St",
    "city": "New York",
    "postalCode": "10001",
    "country": "US",
    "phone": "+1234567890"
  },
  "billingAddress": {...},
  "paymentMethod": "STRIPE",
  "discountCode": "SAVE10"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "order_id",
    "orderNumber": "ORD-123456",
    "status": "PENDING",
    ...
  },
  "message": "Order created successfully"
}
```

### POST /api/v1/cart/sync
Sync guest cart to customer cart (called after login).

**Body:**
```json
{
  "sessionId": "guest_session_id"
}
```

## Service Methods

### `getOrCreateCart(customerId?, sessionId?, storeId)`
Get existing cart or create new one.

### `addToCart(input)`
Add item to cart with inventory validation.

### `getCart(customerId?, sessionId?, storeId)`
Get cart with calculated totals.

### `updateCartItem(itemId, input, storeId)`
Update cart item quantity.

### `removeCartItem(itemId, storeId)`
Remove item from cart.

### `clearCart(customerId?, sessionId?, storeId)`
Clear all items from cart.

### `validateCheckout(customerId?, sessionId?, storeId)`
Validate cart items before checkout (inventory, product status).

### `checkout(input)`
Create order from cart and clear cart.

### `syncCart(sessionId, customerId, storeId)`
Merge guest cart into customer cart.

## Usage Examples

### Guest User Flow
```typescript
// 1. Add item to cart (with session ID)
POST /api/v1/cart/items
Headers: { 'x-session-id': 'guest_123' }
Body: { variantId: 'var_1', quantity: 1 }

// 2. Get cart
GET /api/v1/cart
Headers: { 'x-session-id': 'guest_123' }

// 3. Checkout
POST /api/v1/cart/checkout
Headers: { 'x-session-id': 'guest_123' }
Body: { shippingAddress: {...}, paymentMethod: 'COD' }
```

### Authenticated User Flow
```typescript
// 1. Add item to cart (with auth token)
POST /api/v1/cart/items
Headers: { 'Authorization': 'Bearer token' }
Body: { variantId: 'var_1', quantity: 1 }

// 2. Get cart
GET /api/v1/cart
Headers: { 'Authorization': 'Bearer token' }

// 3. Checkout
POST /api/v1/cart/checkout
Headers: { 'Authorization': 'Bearer token' }
Body: { shippingAddress: {...}, paymentMethod: 'STRIPE' }
```

### Login Cart Sync
```typescript
// After user logs in, sync guest cart
POST /api/v1/cart/sync
Headers: { 'Authorization': 'Bearer token' }
Body: { sessionId: 'guest_123' }
```

## Validation

All cart operations validate:
- Product variant exists
- Product belongs to the current store
- Sufficient inventory available
- Product is in ACTIVE status (for checkout)

## Error Handling

Common error codes:
- `STORE_REQUIRED`: Store context missing
- `SESSION_REQUIRED`: Session ID required for guest users
- `INSUFFICIENT_INVENTORY`: Not enough stock
- `NOT_FOUND`: Cart item or variant not found
- `EMPTY_CART`: Attempting to checkout with empty cart
- `CHECKOUT_VALIDATION_ERROR`: Checkout validation failed

## Requirements Validated

This module implements:
- **Requirement 8.1**: Cart state management and sync
- **Requirement 8.2**: Checkout inventory validation
- **Requirement 8.4**: Order creation from cart
- **Requirement 8.5**: Cart state preservation on validation failure

## Testing

Run tests:
```bash
npm test -- cart
```

## Future Enhancements

- [ ] Implement discount code validation in checkout
- [ ] Add shipping cost calculation
- [ ] Add tax calculation
- [ ] Implement cart expiration for guest users
- [ ] Add cart item recommendations
- [ ] Implement save for later functionality
