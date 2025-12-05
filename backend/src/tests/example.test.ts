/**
 * Example Test File
 * 
 * This file demonstrates how to use the testing framework
 */

import * as fc from 'fast-check';
import { 
  UserFactory, 
  StoreFactory, 
  ProductFactory,
  clearAllDatabases,
  setupTestDatabases,
  teardownTestDatabases,
  arbEmail,
  arbPassword,
  arbSubdomain,
  runPropertyTest,
} from './index';

describe('Testing Framework Examples', () => {
  beforeAll(async () => {
    await setupTestDatabases();
  });

  afterAll(async () => {
    await teardownTestDatabases();
  });

  beforeEach(async () => {
    await clearAllDatabases();
  });

  describe('Factory Examples', () => {
    it('should create a user with factory', async () => {
      const user = await UserFactory.create({
        email: 'test@example.com',
      });

      expect(user).toBeDefined();
      expect(user.email).toBe('test@example.com');
      expect(user.id).toBeDefined();
    });

    it('should create a store with owner', async () => {
      const store = await StoreFactory.createWithOwner();

      expect(store).toBeDefined();
      expect(store.ownerId).toBeDefined();
      expect(store.subdomain).toBeDefined();
    });

    it('should create a product with variants', async () => {
      const { product, variants } = await ProductFactory.createWithVariants({}, 3);

      expect(product).toBeDefined();
      expect(variants).toHaveLength(3);
      expect(variants[0].productId).toBe(product.id);
    });
  });

  describe('Property-Based Testing Examples', () => {
    it('should generate valid emails', () => {
      runPropertyTest(
        fc.property(arbEmail(), (email) => {
          expect(email).toMatch(/^[a-z0-9]+@(example|test|mail)\.com$/);
        }),
        { numRuns: 50 }
      );
    });

    it('should generate valid passwords', () => {
      runPropertyTest(
        fc.property(arbPassword(), (password) => {
          // Password should have uppercase, lowercase, digit, and special char
          expect(password).toMatch(/[A-Z]/);
          expect(password).toMatch(/[a-z]/);
          expect(password).toMatch(/[0-9]/);
          expect(password).toMatch(/[!@#$%^&*]/);
        }),
        { numRuns: 50 }
      );
    });

    it('should generate valid subdomains', () => {
      runPropertyTest(
        fc.property(arbSubdomain(), (subdomain) => {
          // Subdomain should start and end with alphanumeric
          expect(subdomain).toMatch(/^[a-z0-9]/);
          expect(subdomain).toMatch(/[a-z0-9]$/);
          // Should not have consecutive hyphens
          expect(subdomain).not.toMatch(/--/);
        }),
        { numRuns: 50 }
      );
    });
  });

  describe('Database Isolation Examples', () => {
    it('should isolate data between stores', async () => {
      const store1 = await StoreFactory.create({ subdomain: 'store1' });
      const store2 = await StoreFactory.create({ subdomain: 'store2' });

      const product1 = await ProductFactory.create({ 
        storeId: store1.id,
        title: 'Store 1 Product',
      });
      
      const product2 = await ProductFactory.create({ 
        storeId: store2.id,
        title: 'Store 2 Product',
      });

      expect(product1.storeId).toBe(store1.id);
      expect(product2.storeId).toBe(store2.id);
      expect(product1.storeId).not.toBe(product2.storeId);
    });
  });
});
