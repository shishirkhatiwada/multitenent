# Logging Service Usage Guide

This document explains how to use the logging service for activity logging, error logging, analytics events, and admin audit trails.

## Overview

The logging service provides centralized logging functionality that stores logs in MongoDB. It supports:

1. **Activity Logging** - Track user actions (Requirements 16.1)
2. **Error Logging** - Log errors with stack traces (Requirements 16.2)
3. **Analytics Events** - Track user behavior (Requirements 16.3)
4. **Admin Audit Logs** - Track sensitive admin operations (Requirements 16.5)
5. **Log Querying** - Query logs with filters (Requirements 16.4)

## Automatic Logging

### Request Logging

All authenticated requests are automatically logged by the `requestLoggingMiddleware`. This middleware:
- Logs the HTTP method, path, status code, and duration
- Captures user and tenant context
- Extracts IP address and user agent
- Runs asynchronously to not block responses

### Error Logging

All errors are automatically logged by the enhanced `errorHandler` middleware. This captures:
- Error type and message
- Stack trace
- Request URL, method, and body
- User and tenant context
- HTTP status code

## Manual Logging in Controllers/Services

### Activity Logging

Use `LoggingService.logActivityFromRequest()` for critical operations:

```typescript
import { LoggingService } from '../../services/logging.service';

// In a controller
async createProduct(req: Request, res: Response) {
  const product = await productService.create(req.body, storeId);
  
  // Log the critical action
  await LoggingService.logActivityFromRequest(
    req,
    'CREATE_PRODUCT',
    'product',
    product.id,
    { title: product.title, status: product.status }
  );
  
  return ResponseUtil.success(res, product);
}
```

### Direct Activity Logging

For operations outside request context:

```typescript
import { LoggingService } from '../../services/logging.service';

await LoggingService.logActivity({
  userId: user.id,
  storeId: store.id,
  action: 'BULK_IMPORT',
  resource: 'products',
  metadata: { count: 100, source: 'csv' },
  ip: '192.168.1.1',
  userAgent: 'Internal Script',
});
```

### Analytics Event Logging

Track user behavior for analytics:

```typescript
import { LoggingService } from '../../services/logging.service';

// Track product view
await LoggingService.logAnalyticsEvent({
  storeId: store.id,
  eventType: 'product_view',
  sessionId: req.sessionID,
  customerId: customer?.id,
  metadata: {
    productId: product.id,
    category: product.category?.name,
  },
});

// Track purchase
await LoggingService.logAnalyticsEvent({
  storeId: store.id,
  eventType: 'purchase',
  sessionId: req.sessionID,
  customerId: customer.id,
  metadata: {
    revenue: order.total,
    productId: order.items[0].productId,
  },
});
```

### Admin Audit Logging

For sensitive admin operations:

```typescript
import { LoggingService } from '../../services/logging.service';

// Log store suspension
await LoggingService.logAdminAction({
  adminId: admin.id,
  action: 'SUSPEND_STORE',
  targetType: 'store',
  targetId: store.id,
  changes: {
    status: { from: 'ACTIVE', to: 'SUSPENDED' },
  },
  reason: 'Terms of service violation',
});
```

### Error Logging

Manually log errors in try-catch blocks:

```typescript
import { LoggingService } from '../../services/logging.service';

try {
  await externalApiCall();
} catch (error) {
  await LoggingService.logErrorFromRequest(req, error as Error, 502);
  throw error;
}
```

## Querying Logs

### Query Activity Logs

```typescript
import { LoggingService } from '../../services/logging.service';

const { logs, total } = await LoggingService.queryActivityLogs({
  storeId: 'store-123',
  action: 'CREATE_PRODUCT',
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-12-31'),
  limit: 50,
  skip: 0,
});
```

### Query Error Logs

```typescript
const { logs, total } = await LoggingService.queryErrorLogs({
  storeId: 'store-123',
  errorType: 'ValidationError',
  statusCode: 400,
  startDate: new Date('2024-12-01'),
  limit: 100,
});
```

### Query Admin Logs

```typescript
const { logs, total } = await LoggingService.queryAdminLogs({
  adminId: 'admin-123',
  targetType: 'store',
  action: 'SUSPEND_STORE',
  startDate: new Date('2024-01-01'),
  limit: 50,
});
```

## Critical Operations to Log

Always log these operations:

### Product Management
- `CREATE_PRODUCT` - Product creation
- `UPDATE_PRODUCT` - Product updates
- `DELETE_PRODUCT` - Product deletion
- `PUBLISH_PRODUCT` - Status change to ACTIVE
- `UNPUBLISH_PRODUCT` - Status change to DRAFT/HIDDEN

### Order Management
- `CREATE_ORDER` - Order placement
- `CANCEL_ORDER` - Order cancellation
- `REFUND_ORDER` - Refund processing
- `SHIP_ORDER` - Order shipment
- `DELIVER_ORDER` - Order delivery

### Customer Management
- `CREATE_CUSTOMER` - Customer creation
- `UPDATE_CUSTOMER` - Customer updates
- `DELETE_CUSTOMER` - Customer deletion
- `ADD_CUSTOMER_TAG` - Tag addition
- `ADD_CUSTOMER_NOTE` - Note addition

### Store Management
- `CREATE_STORE` - Store creation
- `UPDATE_STORE` - Store updates
- `SUSPEND_STORE` - Store suspension (admin)
- `ACTIVATE_STORE` - Store activation (admin)

### Payment Operations
- `PAYMENT_INITIATED` - Payment started
- `PAYMENT_COMPLETED` - Payment successful
- `PAYMENT_FAILED` - Payment failure
- `REFUND_INITIATED` - Refund started
- `REFUND_COMPLETED` - Refund successful

### Subscription Operations
- `SUBSCRIBE` - Subscription creation
- `UPGRADE_SUBSCRIPTION` - Tier upgrade
- `CANCEL_SUBSCRIPTION` - Subscription cancellation
- `SUBSCRIPTION_RENEWED` - Auto-renewal

### Security Events
- `LOGIN_SUCCESS` - Successful login
- `LOGIN_FAILED` - Failed login attempt
- `PASSWORD_RESET` - Password reset
- `EMAIL_VERIFIED` - Email verification
- `TOKEN_REFRESH` - Token refresh

## Best Practices

1. **Don't Block Operations**: All logging is asynchronous and should not block main operations
2. **Fail Silently**: Logging failures should not crash the application
3. **Include Context**: Always include relevant metadata for debugging
4. **Use Consistent Action Names**: Use UPPERCASE_SNAKE_CASE for action names
5. **Log Before and After**: For critical operations, consider logging both initiation and completion
6. **Sensitive Data**: Never log passwords, tokens, or sensitive payment information
7. **Performance**: Logging is async but still has overhead - don't log excessively in tight loops

## Log Retention

- **Activity Logs**: Retained indefinitely (consider archiving old logs)
- **Error Logs**: Auto-deleted after 30 days (TTL index)
- **Analytics Events**: Auto-deleted after 90 days (TTL index)
- **Admin Logs**: Retained indefinitely for audit compliance

## Example: Complete Controller with Logging

```typescript
import { Request, Response } from 'express';
import { LoggingService } from '../../services/logging.service';
import { ResponseUtil } from '../../utils/response.util';
import { ProductService } from './products.service';

export class ProductController {
  private productService: ProductService;

  constructor() {
    this.productService = new ProductService();
  }

  async createProduct(req: Request, res: Response) {
    try {
      const storeId = (req as any).tenant.storeId;
      const product = await this.productService.create(req.body, storeId);

      // Log the creation
      await LoggingService.logActivityFromRequest(
        req,
        'CREATE_PRODUCT',
        'product',
        product.id,
        {
          title: product.title,
          status: product.status,
          categoryId: product.categoryId,
        }
      );

      return ResponseUtil.success(res, product, 'Product created successfully');
    } catch (error) {
      // Error is automatically logged by error middleware
      throw error;
    }
  }

  async deleteProduct(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const storeId = (req as any).tenant.storeId;

      const product = await this.productService.findById(id, storeId);
      await this.productService.delete(id, storeId);

      // Log the deletion with product details
      await LoggingService.logActivityFromRequest(
        req,
        'DELETE_PRODUCT',
        'product',
        id,
        {
          title: product.title,
          variantCount: product.variants?.length || 0,
        }
      );

      return ResponseUtil.success(res, null, 'Product deleted successfully');
    } catch (error) {
      throw error;
    }
  }
}
```

## Monitoring and Alerts

Consider setting up alerts for:
- High error rates (> 100 errors/hour)
- Specific error types (e.g., payment failures)
- Failed login attempts (potential security issue)
- Admin actions (for audit purposes)

Use the query functions to build monitoring dashboards and alert systems.
