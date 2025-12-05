# Inventory Management Module

This module handles all inventory-related operations for the eCommerce platform, including inventory deduction, restoration, updates, and logging.

## Features

- **Transactional Inventory Operations**: All inventory changes are performed within database transactions to ensure atomicity
- **Automatic Logging**: Every inventory change is automatically logged with timestamp, reason, and user information
- **Low Stock Detection**: Identify variants that are running low on inventory
- **Inventory Validation**: Check inventory availability before order placement
- **Race Condition Prevention**: Uses database row locking to prevent concurrent inventory issues

## Service Methods

### `deductInventory(items, reason, userId?)`

Deducts inventory for multiple variants within a transaction. This is typically used during order placement.

**Parameters:**
- `items`: Array of `{variantId: string, quantity: number}`
- `reason`: String describing why inventory is being deducted (e.g., "Order placement")
- `userId`: Optional user ID who initiated the deduction

**Throws:**
- Error if any variant is not found
- Error if insufficient inventory is available for any variant

**Example:**
```typescript
await inventoryService.deductInventory(
  [
    { variantId: 'variant-1', quantity: 2 },
    { variantId: 'variant-2', quantity: 1 }
  ],
  'Order #12345 placement',
  'user-123'
);
```

### `restoreInventory(items, reason, userId?)`

Restores inventory for multiple variants. This is typically used during order cancellation.

**Parameters:**
- `items`: Array of `{variantId: string, quantity: number}`
- `reason`: String describing why inventory is being restored (e.g., "Order cancellation")
- `userId`: Optional user ID who initiated the restoration

**Example:**
```typescript
await inventoryService.restoreInventory(
  [
    { variantId: 'variant-1', quantity: 2 },
    { variantId: 'variant-2', quantity: 1 }
  ],
  'Order #12345 cancelled',
  'user-123'
);
```

### `updateInventory(data)`

Updates inventory for a single variant with logging. Can be used for manual adjustments, stock replenishment, etc.

**Parameters:**
- `data`: Object with `{variantId, change, reason, userId?}`
  - `change`: Positive number to increase inventory, negative to decrease

**Throws:**
- Error if variant is not found
- Error if change would result in negative inventory

**Example:**
```typescript
await inventoryService.updateInventory({
  variantId: 'variant-1',
  change: 50,
  reason: 'Stock replenishment',
  userId: 'user-123'
});
```

### `checkLowStock(storeId, threshold?)`

Returns a list of variants that have inventory below the specified threshold.

**Parameters:**
- `storeId`: Store ID to check
- `threshold`: Inventory threshold (default: 10)

**Returns:**
Array of objects with `{variantId, sku, productTitle, inventory}`

**Example:**
```typescript
const lowStockItems = await inventoryService.checkLowStock('store-1', 5);
// Returns variants with inventory <= 5 and > 0
```

### `markOutOfStock(storeId)`

Identifies all variants with 0 inventory for a store.

**Parameters:**
- `storeId`: Store ID to check

**Returns:**
Array of variant IDs that are out of stock

### `getInventoryLogs(variantId, limit?)`

Retrieves inventory change history for a variant.

**Parameters:**
- `variantId`: Variant ID
- `limit`: Maximum number of logs to return (default: 50)

**Returns:**
Array of log entries with `{id, change, reason, userId, createdAt}`

### `getVariantInventory(variantId)`

Gets the current inventory count for a variant.

**Parameters:**
- `variantId`: Variant ID

**Returns:**
Current inventory count (number)

### `isInStock(variantId)`

Checks if a variant is currently in stock.

**Parameters:**
- `variantId`: Variant ID

**Returns:**
Boolean indicating if inventory > 0

### `checkInventoryAvailability(items)`

Validates if sufficient inventory is available for multiple items before order placement.

**Parameters:**
- `items`: Array of `{variantId: string, quantity: number}`

**Returns:**
Object with:
- `available`: Boolean indicating if all items have sufficient inventory
- `insufficientItems`: Array of items with insufficient inventory, each containing `{variantId, sku, required, available}`

**Example:**
```typescript
const check = await inventoryService.checkInventoryAvailability([
  { variantId: 'variant-1', quantity: 5 },
  { variantId: 'variant-2', quantity: 3 }
]);

if (!check.available) {
  console.log('Insufficient inventory:', check.insufficientItems);
}
```

## Usage in Order Flow

### Order Placement
```typescript
// 1. Check inventory availability
const check = await inventoryService.checkInventoryAvailability(orderItems);

if (!check.available) {
  throw new Error('Insufficient inventory');
}

// 2. Deduct inventory
await inventoryService.deductInventory(
  orderItems,
  `Order ${orderNumber} placement`,
  userId
);

// 3. Create order
const order = await createOrder(...);
```

### Order Cancellation
```typescript
// 1. Get order items
const orderItems = order.items.map(item => ({
  variantId: item.variantId,
  quantity: item.quantity
}));

// 2. Restore inventory
await inventoryService.restoreInventory(
  orderItems,
  `Order ${order.orderNumber} cancelled`,
  userId
);

// 3. Update order status
await updateOrderStatus(orderId, 'CANCELLED');
```

## Database Schema

### InventoryLog Model
```prisma
model InventoryLog {
  id          String          @id @default(cuid())
  variantId   String
  variant     ProductVariant  @relation(fields: [variantId], references: [id], onDelete: Cascade)
  change      Int             // Positive for increase, negative for decrease
  reason      String          // Description of why inventory changed
  userId      String?         // User who made the change (optional)
  createdAt   DateTime        @default(now())
  
  @@index([variantId])
  @@index([createdAt])
}
```

## Requirements Validation

This module implements the following requirements:

- **Requirement 5.1**: Inventory deduction on order placement
- **Requirement 5.2**: Out-of-stock marking when inventory reaches zero
- **Requirement 5.3**: Inventory change logging with timestamp and reason
- **Requirement 5.4**: Inventory restoration on order cancellation

## Testing

Run the unit tests:
```bash
npm test -- inventory.service.test.ts
```

The test suite covers:
- Successful inventory deduction
- Insufficient inventory errors
- Variant not found errors
- Inventory restoration
- Inventory updates
- Negative inventory prevention
- Low stock detection
- Inventory availability checking
- Current inventory retrieval
- In-stock status checking
