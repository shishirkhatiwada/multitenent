# Testing Framework Quick Reference

## Import Everything

```typescript
import {
  // Database utilities
  getPrismaTestClient,
  connectTestMongoDB,
  disconnectTestMongoDB,
  clearPostgresDatabase,
  clearMongoDatabase,
  clearAllDatabases,
  setupTestDatabases,
  teardownTestDatabases,
  
  // Factories
  UserFactory,
  StoreFactory,
  ProductFactory,
  ProductVariantFactory,
  CategoryFactory,
  CollectionFactory,
  CustomerFactory,
  OrderFactory,
  OrderItemFactory,
  DiscountFactory,
  SubscriptionFactory,
  
  // Property-based testing
  arbEmail,
  arbPassword,
  arbSubdomain,
  arbSKU,
  arbPrice,
  arbProductTitle,
  arbSlug,
  arbDiscountCode,
  runPropertyTest,
  
  // HTTP utilities
  authenticatedRequest,
  requestWithSubdomain,
  authenticatedRequestWithSubdomain,
  expectSuccess,
  expectError,
  expectValidationError,
  expectUnauthorized,
  expectForbidden,
  expectNotFound,
  expectPaginatedResponse,
  
  // Mock utilities
  createMockRequest,
  createMockResponse,
  createMockNext,
  mockStripe,
  mockCloudinary,
  mockEmailTransport,
  mockAIService,
  resetAllMocks,
} from '../tests';
```

## Common Patterns

### Basic Test Setup

```typescript
describe('MyService', () => {
  beforeAll(async () => {
    await setupTestDatabases();
  });

  afterAll(async () => {
    await teardownTestDatabases();
  });

  beforeEach(async () => {
    await clearAllDatabases();
  });

  it('should do something', async () => {
    // Test here
  });
});
```

### Create Test Data

```typescript
// User
const user = await UserFactory.create();
const admin = await UserFactory.createSuperAdmin();
const owner = await UserFactory.createStoreOwner();

// Store
const store = await StoreFactory.create();
const storeWithOwner = await StoreFactory.createWithOwner();

// Product
const product = await ProductFactory.create();
const { product, variants } = await ProductFactory.createWithVariants({}, 3);

// Order
const order = await OrderFactory.create();
const { order, items } = await OrderFactory.createWithItems({}, 2);
```

### Property-Based Test

```typescript
import * as fc from 'fast-check';

it('should work for all valid inputs', () => {
  runPropertyTest(
    fc.property(arbEmail(), arbPassword(), (email, password) => {
      // Test logic
      expect(email).toMatch(/@/);
    }),
    { numRuns: 100 }
  );
});
```

### HTTP Test

```typescript
import request from 'supertest';
import app from '../app';

it('should create resource', async () => {
  const user = await UserFactory.createStoreOwner();
  const store = await StoreFactory.create({ ownerId: user.id });
  
  const req = authenticatedRequest(app, user.id, 'STORE_OWNER', store.id);
  const response = await req.post('/api/v1/products').send({
    title: 'Test Product',
  });

  expectSuccess(response, 201);
  expect(response.body.data).toHaveProperty('id');
});
```

### Mock External Service

```typescript
import { mockStripe } from '../tests';

beforeEach(() => {
  mockStripe.paymentIntents.create.mockResolvedValue({
    id: 'pi_test_123',
    client_secret: 'secret',
  });
});

it('should create payment intent', async () => {
  const result = await PaymentService.createIntent(100);
  
  expect(mockStripe.paymentIntents.create).toHaveBeenCalledWith({
    amount: 10000,
    currency: 'usd',
  });
});
```

## Run Tests

```bash
# All tests
npm test

# Watch mode
npm run test:watch

# Specific file
npm test -- path/to/test.test.ts

# Pattern matching
npm test -- --testNamePattern="should create"

# Coverage
npm test -- --coverage
```

## Common Assertions

```typescript
// Success
expectSuccess(response, 200);

// Errors
expectError(response, 400, 'VALIDATION_ERROR');
expectValidationError(response);
expectUnauthorized(response);
expectForbidden(response);
expectNotFound(response);

// Pagination
expectPaginatedResponse(response);

// Standard Jest
expect(value).toBe(expected);
expect(value).toEqual(expected);
expect(value).toBeDefined();
expect(value).toHaveProperty('key');
expect(array).toHaveLength(3);
expect(fn).toHaveBeenCalled();
expect(fn).toHaveBeenCalledWith(arg);
```

## Generators

```typescript
// Generate random test data
fc.sample(arbEmail(), 5);
// ['abc@example.com', 'test@mail.com', ...]

fc.sample(arbPrice(), 5);
// [99.99, 149.50, 29.99, ...]

fc.sample(arbSubdomain(), 5);
// ['mystore', 'test-shop', 'store123', ...]
```

## Tips

1. **Always clean up**: Use `clearAllDatabases()` in `beforeEach`
2. **Use factories**: Don't manually create test data
3. **Test real logic**: Mock external services, not internal logic
4. **Descriptive names**: Use clear test names
5. **AAA pattern**: Arrange, Act, Assert
6. **Property tests**: Use for universal properties (100+ runs)
7. **Unit tests**: Use for specific examples and edge cases

## Documentation

- Full docs: `src/tests/README.md`
- Testing guide: `backend/TESTING.md`
- Implementation: `src/tests/IMPLEMENTATION_SUMMARY.md`
