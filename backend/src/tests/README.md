# Testing Framework Documentation

This directory contains all testing utilities, factories, and configuration for the eCommerce SaaS platform backend.

## Overview

The testing framework is built on:
- **Jest**: Test runner and assertion library
- **Supertest**: HTTP endpoint testing
- **fast-check**: Property-based testing
- **Prisma**: PostgreSQL test database
- **Mongoose**: MongoDB test database

## Test Structure

```
src/tests/
├── setup.ts           # Jest setup and global configuration
├── db.utils.ts        # Database connection and cleanup utilities
├── factories.ts       # Test data factories
├── pbt.utils.ts       # Property-based testing generators
├── http.utils.ts      # HTTP testing utilities
├── mock.utils.ts      # Mock utilities for external services
├── index.ts           # Central export
└── README.md          # This file
```

## Environment Setup

### Test Database Configuration

Create a `.env.test` file or set environment variables:

```bash
# PostgreSQL test database
TEST_DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_saas_test?schema=public"

# MongoDB test database
TEST_MONGODB_URI="mongodb://localhost:27017/ecommerce_saas_test"

# JWT secrets for testing
JWT_ACCESS_SECRET=test-access-secret-key-for-testing-only
JWT_REFRESH_SECRET=test-refresh-secret-key-for-testing-only
```

### Database Setup

Before running tests, ensure test databases exist:

```bash
# Create PostgreSQL test database
createdb ecommerce_saas_test

# Run migrations on test database
DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_saas_test" npx prisma migrate deploy
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- path/to/test.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="should create user"
```

## Writing Tests

### Unit Tests

```typescript
import { UserFactory } from '../tests/factories';
import { getPrismaTestClient } from '../tests/db.utils';

describe('UserService', () => {
  const prisma = getPrismaTestClient();

  beforeEach(async () => {
    await clearPostgresDatabase();
  });

  it('should create a user', async () => {
    const user = await UserFactory.create({
      email: 'test@example.com',
    });

    expect(user).toBeDefined();
    expect(user.email).toBe('test@example.com');
  });
});
```

### Property-Based Tests

```typescript
import * as fc from 'fast-check';
import { arbEmail, arbPassword, runPropertyTest } from '../tests/pbt.utils';
import { AuthService } from './auth.service';

describe('AuthService - Property Tests', () => {
  it('should generate valid tokens for any valid credentials', () => {
    runPropertyTest(
      fc.asyncProperty(
        arbEmail(),
        arbPassword(),
        async (email, password) => {
          const user = await UserFactory.create({ email, password });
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

### HTTP Integration Tests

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

### Database Utilities (`db.utils.ts`)

- `getPrismaTestClient()`: Get Prisma client for test database
- `connectTestMongoDB()`: Connect to MongoDB test database
- `disconnectTestMongoDB()`: Disconnect from MongoDB
- `clearPostgresDatabase()`: Clear all PostgreSQL data
- `clearMongoDatabase()`: Clear all MongoDB data
- `clearAllDatabases()`: Clear both databases
- `setupTestDatabases()`: Connect and clear databases
- `teardownTestDatabases()`: Clear and disconnect databases

### Factories (`factories.ts`)

Pre-configured factories for creating test data:

- `UserFactory`: Create users with different roles
- `StoreFactory`: Create stores with owners
- `ProductFactory`: Create products with variants
- `ProductVariantFactory`: Create product variants
- `CategoryFactory`: Create categories
- `CollectionFactory`: Create collections
- `CustomerFactory`: Create customers
- `OrderFactory`: Create orders with items
- `OrderItemFactory`: Create order items
- `DiscountFactory`: Create discounts
- `SubscriptionFactory`: Create subscriptions

Example:
```typescript
// Create a store with owner
const store = await StoreFactory.createWithOwner();

// Create a product with 3 variants
const { product, variants } = await ProductFactory.createWithVariants({}, 3);

// Create an order with 2 items
const { order, items } = await OrderFactory.createWithItems({}, 2);
```

### Property-Based Testing (`pbt.utils.ts`)

Generators for property-based testing:

- `arbEmail()`: Generate valid emails
- `arbPassword()`: Generate valid passwords
- `arbSubdomain()`: Generate valid subdomains
- `arbSKU()`: Generate valid SKUs
- `arbPrice()`: Generate valid prices
- `arbRole()`: Generate user roles
- `arbProductStatus()`: Generate product statuses
- `arbOrderStatus()`: Generate order statuses
- And many more...

### HTTP Utilities (`http.utils.ts`)

- `authenticatedRequest()`: Create authenticated HTTP requests
- `requestWithSubdomain()`: Create requests with subdomain header
- `authenticatedRequestWithSubdomain()`: Combine both
- `expectSuccess()`: Assert successful response
- `expectError()`: Assert error response
- `expectValidationError()`: Assert validation error
- `expectUnauthorized()`: Assert 401 response
- `expectForbidden()`: Assert 403 response
- `expectNotFound()`: Assert 404 response
- `expectPaginatedResponse()`: Assert paginated response

### Mock Utilities (`mock.utils.ts`)

- `createMockRequest()`: Create mock Express request
- `createMockResponse()`: Create mock Express response
- `createMockNext()`: Create mock next function
- `mockStripe`: Mock Stripe service
- `mockCloudinary`: Mock Cloudinary service
- `mockEmailTransport`: Mock email service
- `mockAIService`: Mock AI service
- `resetAllMocks()`: Reset all mocks

## Best Practices

1. **Isolate Tests**: Each test should be independent and not rely on other tests
2. **Clean Up**: Always clear databases between tests
3. **Use Factories**: Use factories instead of manually creating test data
4. **Property Tests**: Use property-based tests for universal properties
5. **Mock External Services**: Mock external APIs (Stripe, Cloudinary, etc.)
6. **Test Real Logic**: Avoid mocking internal business logic
7. **Descriptive Names**: Use clear, descriptive test names
8. **Arrange-Act-Assert**: Follow the AAA pattern in tests

## Common Patterns

### Setup and Teardown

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

  // Tests here...
});
```

### Testing Multi-Tenancy

```typescript
it('should isolate data by tenant', async () => {
  const store1 = await StoreFactory.create();
  const store2 = await StoreFactory.create();
  
  const product1 = await ProductFactory.create({ storeId: store1.id });
  const product2 = await ProductFactory.create({ storeId: store2.id });
  
  // Query with store1 context should only return product1
  const results = await ProductService.list(store1.id);
  expect(results).toHaveLength(1);
  expect(results[0].id).toBe(product1.id);
});
```

### Testing Error Cases

```typescript
it('should throw error for invalid input', async () => {
  await expect(
    ProductService.create({ title: '' })
  ).rejects.toThrow('Title is required');
});
```

## Troubleshooting

### Database Connection Issues

If tests fail with database connection errors:
1. Ensure PostgreSQL and MongoDB are running
2. Verify test database URLs in environment variables
3. Check that test databases exist
4. Run migrations on test database

### Test Timeouts

If tests timeout:
1. Increase timeout in jest.config.js
2. Check for unclosed database connections
3. Ensure async operations are properly awaited

### Flaky Tests

If tests are inconsistent:
1. Ensure proper cleanup between tests
2. Check for race conditions
3. Avoid relying on timing or order
4. Use proper async/await patterns

## Additional Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [fast-check Documentation](https://github.com/dubzzz/fast-check)
- [Prisma Testing Guide](https://www.prisma.io/docs/guides/testing)
