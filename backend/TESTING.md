# Testing Guide

This document provides comprehensive information about testing the eCommerce SaaS platform backend.

## Quick Start

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- path/to/test.test.ts

# Run tests matching a pattern
npm test -- --testNamePattern="should create user"
```

## Test Framework

The testing framework consists of:

- **Jest**: Test runner and assertion library
- **Supertest**: HTTP endpoint testing
- **fast-check**: Property-based testing library
- **Prisma**: PostgreSQL ORM for test database
- **Mongoose**: MongoDB ODM for test database

## Test Structure

```
backend/src/tests/
├── setup.ts              # Global test setup
├── db.utils.ts           # Database utilities
├── factories.ts          # Test data factories
├── pbt.utils.ts          # Property-based testing generators
├── http.utils.ts         # HTTP testing utilities
├── mock.utils.ts         # Mock utilities
├── framework.test.ts     # Framework verification tests
├── example.test.ts       # Example tests (requires DB)
├── index.ts              # Central export
└── README.md             # Detailed documentation
```

## Environment Setup

### Prerequisites

1. **PostgreSQL** (for test database)
2. **MongoDB** (for test database)
3. **Node.js** 18+ and npm

### Configuration

Create test database configuration in `.env` or `.env.test`:

```bash
# Test Database URLs
TEST_DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_saas_test?schema=public"
TEST_MONGODB_URI="mongodb://localhost:27017/ecommerce_saas_test"

# JWT Secrets (for testing)
JWT_ACCESS_SECRET=test-access-secret-key-for-testing-only
JWT_REFRESH_SECRET=test-refresh-secret-key-for-testing-only
```

### Database Setup

```bash
# Create PostgreSQL test database
createdb ecommerce_saas_test

# Run migrations on test database
DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_saas_test" npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

## Test Types

### 1. Unit Tests

Test individual functions and modules in isolation.

```typescript
import { EncryptionUtil } from '../utils/encryption.util';

describe('EncryptionUtil', () => {
  it('should hash password', async () => {
    const password = 'Test@1234';
    const hash = await EncryptionUtil.hashPassword(password);
    
    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);
  });

  it('should verify correct password', async () => {
    const password = 'Test@1234';
    const hash = await EncryptionUtil.hashPassword(password);
    const isValid = await EncryptionUtil.comparePassword(password, hash);
    
    expect(isValid).toBe(true);
  });
});
```

### 2. Property-Based Tests

Test properties that should hold for all inputs.

```typescript
import * as fc from 'fast-check';
import { arbEmail, arbPassword, runPropertyTest } from '../tests/pbt.utils';

describe('Authentication - Property Tests', () => {
  it('should generate valid tokens for any valid credentials', () => {
    runPropertyTest(
      fc.asyncProperty(
        arbEmail(),
        arbPassword(),
        async (email, password) => {
          const user = await UserFactory.create({ email });
          const result = await AuthService.login(email, password);
          
          expect(result.accessToken).toBeDefined();
          expect(result.refreshToken).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### 3. Integration Tests

Test multiple components working together.

```typescript
import { setupTestDatabases, teardownTestDatabases, clearAllDatabases } from '../tests/db.utils';
import { UserFactory, StoreFactory, ProductFactory } from '../tests/factories';

describe('Product Service Integration', () => {
  beforeAll(async () => {
    await setupTestDatabases();
  });

  afterAll(async () => {
    await teardownTestDatabases();
  });

  beforeEach(async () => {
    await clearAllDatabases();
  });

  it('should create product with variants', async () => {
    const store = await StoreFactory.create();
    const product = await ProductService.create(store.id, {
      title: 'Test Product',
      variants: [
        { sku: 'SKU-1', price: 99.99 },
        { sku: 'SKU-2', price: 149.99 },
      ],
    });

    expect(product.variants).toHaveLength(2);
  });
});
```

### 4. HTTP/API Tests

Test HTTP endpoints with Supertest.

```typescript
import request from 'supertest';
import app from '../app';
import { authenticatedRequest, expectSuccess } from '../tests/http.utils';
import { UserFactory, StoreFactory } from '../tests/factories';

describe('POST /api/v1/products', () => {
  it('should create a product', async () => {
    const user = await UserFactory.createStoreOwner();
    const store = await StoreFactory.create({ ownerId: user.id });
    
    const req = authenticatedRequest(app, user.id, 'STORE_OWNER', store.id);
    
    const response = await req.post('/api/v1/products').send({
      title: 'Test Product',
      description: 'Test description',
      price: 99.99,
    });

    expectSuccess(response, 201);
    expect(response.body.data).toHaveProperty('id');
  });
});
```

## Test Utilities

### Factories

Create test data with sensible defaults:

```typescript
// Create a user
const user = await UserFactory.create({ email: 'test@example.com' });

// Create a store with owner
const store = await StoreFactory.createWithOwner();

// Create a product with 3 variants
const { product, variants } = await ProductFactory.createWithVariants({}, 3);

// Create an order with 2 items
const { order, items } = await OrderFactory.createWithItems({}, 2);
```

### Property-Based Testing Generators

```typescript
import { arbEmail, arbPassword, arbSubdomain, arbPrice } from '../tests/pbt.utils';

// Generate random emails
fc.sample(arbEmail(), 5);
// ['abc123@example.com', 'test456@mail.com', ...]

// Generate random prices
fc.sample(arbPrice(), 5);
// [99.99, 149.50, 29.99, ...]
```

### HTTP Utilities

```typescript
// Authenticated request
const req = authenticatedRequest(app, userId, 'STORE_OWNER', storeId);
const response = await req.get('/api/v1/products');

// Request with subdomain
const req = requestWithSubdomain(app, 'mystore');
const response = await req.get('/api/v1/storefront/products');

// Assertions
expectSuccess(response, 200);
expectError(response, 400, 'VALIDATION_ERROR');
expectUnauthorized(response);
expectForbidden(response);
expectNotFound(response);
```

### Mock Utilities

```typescript
// Mock Express objects
const req = createMockRequest({ body: { test: 'data' } });
const res = createMockResponse();
const next = createMockNext();

// Mock external services
import { mockStripe, mockCloudinary, mockEmailTransport } from '../tests/mock.utils';

// Use mocks in tests
mockStripe.paymentIntents.create.mockResolvedValue({ id: 'pi_123' });
```

## Best Practices

### 1. Test Isolation

Each test should be independent:

```typescript
beforeEach(async () => {
  await clearAllDatabases(); // Clean slate for each test
});
```

### 2. Use Factories

Don't manually create test data:

```typescript
// ❌ Bad
const user = await prisma.user.create({
  data: {
    email: 'test@example.com',
    passwordHash: await bcrypt.hash('password', 10),
    role: 'STORE_OWNER',
    emailVerified: true,
  },
});

// ✅ Good
const user = await UserFactory.createStoreOwner();
```

### 3. Test Real Logic

Avoid over-mocking internal logic:

```typescript
// ❌ Bad - mocking internal service
jest.mock('../services/product.service');

// ✅ Good - mock external dependencies only
jest.mock('stripe');
```

### 4. Descriptive Test Names

```typescript
// ❌ Bad
it('test 1', () => { ... });

// ✅ Good
it('should create order and decrement inventory', () => { ... });
```

### 5. Arrange-Act-Assert Pattern

```typescript
it('should apply discount to order', async () => {
  // Arrange
  const discount = await DiscountFactory.create({ value: 10, type: 'PERCENTAGE' });
  const order = await OrderFactory.create({ subtotal: 100 });
  
  // Act
  const result = await OrderService.applyDiscount(order.id, discount.code);
  
  // Assert
  expect(result.discount).toBe(10);
  expect(result.total).toBe(90);
});
```

## Running Tests

### All Tests

```bash
npm test
```

### Watch Mode

```bash
npm run test:watch
```

### Coverage Report

```bash
npm test -- --coverage
```

### Specific Test File

```bash
npm test -- src/modules/auth/auth.service.test.ts
```

### Tests Matching Pattern

```bash
npm test -- --testNamePattern="should create"
```

### Verbose Output

```bash
npm test -- --verbose
```

### Detect Open Handles

If tests hang:

```bash
npm test -- --detectOpenHandles
```

## Continuous Integration

The test suite is designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Run tests
  run: npm test
  env:
    TEST_DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
    TEST_MONGODB_URI: ${{ secrets.TEST_MONGODB_URI }}
```

## Troubleshooting

### Database Connection Errors

**Problem**: Tests fail with "database connection refused"

**Solution**:
1. Ensure PostgreSQL and MongoDB are running
2. Verify connection strings in environment variables
3. Check that test databases exist

### Test Timeouts

**Problem**: Tests timeout after 10 seconds

**Solution**:
1. Increase timeout in jest.config.js
2. Check for unclosed database connections
3. Ensure all async operations are awaited

### Flaky Tests

**Problem**: Tests pass sometimes and fail other times

**Solution**:
1. Ensure proper cleanup between tests
2. Check for race conditions
3. Avoid relying on timing or execution order
4. Use proper async/await patterns

### Memory Leaks

**Problem**: Jest warns about memory leaks

**Solution**:
1. Close all database connections in afterAll hooks
2. Clear all timers and intervals
3. Use --detectOpenHandles to find the source

## Additional Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [fast-check Documentation](https://github.com/dubzzz/fast-check)
- [Prisma Testing Guide](https://www.prisma.io/docs/guides/testing)
- [Testing Best Practices](https://testingjavascript.com/)

## Support

For detailed information about specific test utilities, see:
- `src/tests/README.md` - Comprehensive test utilities documentation
- `src/tests/framework.test.ts` - Framework verification tests
- `src/tests/example.test.ts` - Example test patterns
