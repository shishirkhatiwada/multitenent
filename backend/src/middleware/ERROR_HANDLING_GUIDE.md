# Error Handling and Validation Guide

This guide explains how to use the error handling and validation system in the eCommerce SaaS platform.

## Table of Contents

1. [Error Handling](#error-handling)
2. [Validation](#validation)
3. [Error Response Format](#error-response-format)
4. [Custom Error Classes](#custom-error-classes)
5. [Best Practices](#best-practices)

## Error Handling

### Global Error Handler

The global error handler middleware catches all errors and returns consistent error responses. It automatically:

- Maps errors to appropriate HTTP status codes
- Logs errors to MongoDB
- Returns user-friendly error messages
- Includes request IDs for tracking
- Formats timestamps in ISO 8601

### Error Categories

#### 1. Validation Errors (400)
- Invalid input data
- Missing required fields
- Format violations
- Business rule violations

#### 2. Authentication Errors (401)
- Invalid or expired JWT
- Missing authentication token
- Invalid credentials

#### 3. Authorization Errors (403)
- Insufficient permissions
- Tenant isolation violations
- Subscription tier restrictions

#### 4. Not Found Errors (404)
- Resource does not exist
- Invalid resource ID

#### 5. Conflict Errors (409)
- Duplicate subdomain
- Duplicate SKU
- Concurrent modification conflicts

#### 6. Business Logic Errors (422)
- Insufficient inventory
- Expired discount code
- Subscription limit exceeded

#### 7. External Service Errors (502/503)
- Payment gateway failures
- Email service failures
- Storage service failures
- AI API failures

#### 8. Internal Server Errors (500)
- Unexpected exceptions
- Database connection failures

## Custom Error Classes

### AppError

Base error class for all custom errors.

```typescript
import { AppError } from '../middleware/error.middleware';

throw new AppError(
  400,                    // statusCode
  'INVALID_INPUT',        // code
  'Invalid input data',   // message
  { field: 'email' },     // details (optional)
  'email'                 // field (optional)
);
```

### ValidationError

For validation errors (400).

```typescript
import { ValidationError } from '../middleware/error.middleware';

throw new ValidationError(
  'Email is required',
  { field: 'email' },
  'email'
);
```

### AuthenticationError

For authentication errors (401).

```typescript
import { AuthenticationError } from '../middleware/error.middleware';

throw new AuthenticationError('Invalid credentials');
```

### AuthorizationError

For authorization errors (403).

```typescript
import { AuthorizationError } from '../middleware/error.middleware';

throw new AuthorizationError('Access forbidden');
```

### NotFoundError

For not found errors (404).

```typescript
import { NotFoundError } from '../middleware/error.middleware';

throw new NotFoundError('Product not found');
```

### ConflictError

For conflict errors (409).

```typescript
import { ConflictError } from '../middleware/error.middleware';

throw new ConflictError(
  'Subdomain already exists',
  { subdomain: 'mystore' }
);
```

### BusinessLogicError

For business logic errors (422).

```typescript
import { BusinessLogicError } from '../middleware/error.middleware';

throw new BusinessLogicError(
  'INSUFFICIENT_INVENTORY',
  'Not enough inventory available',
  { available: 5, requested: 10 }
);
```

### ExternalServiceError

For external service errors (502).

```typescript
import { ExternalServiceError } from '../middleware/error.middleware';

throw new ExternalServiceError(
  'Stripe',
  'Payment processing failed',
  { error: stripeError }
);
```

## Validation

### Using Zod Schemas

Create validation schemas using Zod:

```typescript
import { z } from 'zod';

export const createProductSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
    description: z.string().optional(),
    price: z.number().positive('Price must be positive'),
    categoryId: z.string().optional(),
  }),
});
```

### Applying Validation Middleware

Use the `validate` middleware in routes:

```typescript
import { validate } from '../../middleware/validation.middleware';
import { createProductSchema } from './products.validation';

router.post(
  '/products',
  validate(createProductSchema),
  productController.create
);
```

### Validation Helpers

#### validatePagination

Validates pagination query parameters:

```typescript
import { validatePagination } from '../../middleware/validation.middleware';

router.get('/products', validatePagination, productController.list);
```

#### validateObjectId

Validates MongoDB ObjectId format:

```typescript
import { validateObjectId } from '../../middleware/validation.middleware';

router.get('/logs/:id', validateObjectId('id'), logsController.get);
```

#### validateUUID

Validates UUID format:

```typescript
import { validateUUID } from '../../middleware/validation.middleware';

router.get('/products/:id', validateUUID('id'), productController.get);
```

#### validateFields

Custom field validation:

```typescript
import { validateFields } from '../../middleware/validation.middleware';

router.patch(
  '/products/:id',
  validateFields({
    title: (value) => typeof value === 'string' && value.length > 0,
    price: (value) => typeof value === 'number' && value > 0,
  }),
  productController.update
);
```

## Error Response Format

All error responses follow this format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ],
    "field": "email",
    "timestamp": "2024-12-05T10:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

### Fields

- `success`: Always `false` for errors
- `error.code`: Machine-readable error code (e.g., `VALIDATION_ERROR`)
- `error.message`: User-friendly error message
- `error.details`: Additional error context (optional)
- `error.field`: Field name for validation errors (optional)
- `error.timestamp`: ISO 8601 timestamp
- `error.requestId`: Unique request identifier for tracking

## Best Practices

### 1. Use Specific Error Classes

Use the most specific error class for your use case:

```typescript
// Good
throw new NotFoundError('Product not found');

// Bad
throw new AppError(404, 'NOT_FOUND', 'Product not found');
```

### 2. Provide Context in Error Details

Include relevant context in error details:

```typescript
throw new BusinessLogicError(
  'INSUFFICIENT_INVENTORY',
  'Not enough inventory available',
  {
    productId: product.id,
    available: product.inventory,
    requested: quantity,
  }
);
```

### 3. Validate Early

Validate input data as early as possible in the request lifecycle:

```typescript
// Good - validation middleware before controller
router.post('/products', validate(createProductSchema), controller.create);

// Bad - validation in controller
router.post('/products', controller.create);
```

### 4. Use Zod for Complex Validation

Use Zod's powerful validation features:

```typescript
export const createOrderSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          variantId: z.string(),
          quantity: z.number().int().positive(),
        })
      )
      .min(1, 'At least one item is required'),
    shippingAddress: addressSchema,
    billingAddress: addressSchema,
  }),
});
```

### 5. Handle Async Errors

Always use try-catch for async operations:

```typescript
async createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.create(req.body);
    return ResponseUtil.created(res, product);
  } catch (error) {
    next(error); // Pass to error handler
  }
}
```

### 6. Log Errors Appropriately

The error handler automatically logs errors to MongoDB. In development, detailed logs are shown in the console. In production, only minimal information is logged to avoid exposing sensitive data.

### 7. Don't Expose Internal Details in Production

The error handler automatically sanitizes error messages in production:

```typescript
// Development
{
  "error": {
    "message": "Database connection failed: Connection timeout",
    "details": { "host": "localhost", "port": 5432 }
  }
}

// Production
{
  "error": {
    "message": "An unexpected error occurred"
  }
}
```

### 8. Use Request IDs for Debugging

Every error response includes a unique request ID. Use this to track errors in logs:

```typescript
// Error response
{
  "error": {
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}

// Find in logs
await ErrorLog.findOne({ requestId: '550e8400-e29b-41d4-a716-446655440000' });
```

## Examples

### Example 1: Product Creation with Validation

```typescript
// products.validation.ts
export const createProductSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(255),
    price: z.number().positive(),
    inventory: z.number().int().min(0),
  }),
});

// products.routes.ts
router.post(
  '/products',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  validate(createProductSchema),
  productController.create
);

// products.controller.ts
async create(req: Request, res: Response, next: NextFunction) {
  try {
    const { title, price, inventory } = req.body;
    const storeId = req.tenant.storeId;

    // Check subscription limits
    const productCount = await prisma.product.count({ where: { storeId } });
    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
    });

    if (subscription.tier === 'FREE' && productCount >= 10) {
      throw new BusinessLogicError(
        'SUBSCRIPTION_LIMIT_EXCEEDED',
        'Free tier allows maximum 10 products',
        { limit: 10, current: productCount }
      );
    }

    const product = await prisma.product.create({
      data: { title, price, inventory, storeId },
    });

    return ResponseUtil.created(res, product);
  } catch (error) {
    next(error);
  }
}
```

### Example 2: Order Processing with Error Handling

```typescript
async createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, customerId } = req.body;
    const storeId = req.tenant.storeId;

    // Validate inventory
    for (const item of items) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: item.variantId },
      });

      if (!variant) {
        throw new NotFoundError(`Variant ${item.variantId} not found`);
      }

      if (variant.inventory < item.quantity) {
        throw new BusinessLogicError(
          'INSUFFICIENT_INVENTORY',
          `Not enough inventory for ${variant.title}`,
          {
            variantId: variant.id,
            available: variant.inventory,
            requested: item.quantity,
          }
        );
      }
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        storeId,
        customerId,
        items: {
          create: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            price: item.price,
          })),
        },
      },
    });

    return ResponseUtil.created(res, order);
  } catch (error) {
    next(error);
  }
}
```

### Example 3: External Service Error Handling

```typescript
async processPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { orderId, paymentMethod } = req.body;

    if (paymentMethod === 'STRIPE') {
      try {
        const paymentIntent = await stripe.paymentIntents.create({
          amount: order.total * 100,
          currency: 'usd',
        });

        return ResponseUtil.success(res, { clientSecret: paymentIntent.client_secret });
      } catch (stripeError) {
        throw new ExternalServiceError(
          'Stripe',
          'Payment processing failed',
          { error: stripeError.message }
        );
      }
    }
  } catch (error) {
    next(error);
  }
}
```

## Testing Error Handling

### Unit Tests

```typescript
describe('Error Handler', () => {
  it('should handle ValidationError', () => {
    const error = new ValidationError('Email is required', { field: 'email' }, 'email');
    
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Email is required');
  });

  it('should handle NotFoundError', () => {
    const error = new NotFoundError('Product not found');
    
    expect(error.statusCode).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });
});
```

### Integration Tests

```typescript
describe('POST /api/v1/products', () => {
  it('should return validation error for invalid data', async () => {
    const response = await request(app)
      .post('/api/v1/products')
      .send({ title: '' }) // Invalid: empty title
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toHaveLength(1);
  });

  it('should return 404 for non-existent product', async () => {
    const response = await request(app)
      .get('/api/v1/products/invalid-id')
      .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
```

## Conclusion

This error handling and validation system provides:

- Consistent error responses across the API
- Comprehensive error logging
- Type-safe validation with Zod
- User-friendly error messages
- Request tracking with unique IDs
- Automatic error categorization
- Production-safe error sanitization

Follow the best practices and examples in this guide to ensure robust error handling throughout the application.
