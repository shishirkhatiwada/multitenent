/**
 * Property-Based Testing Utilities
 * 
 * Generators and utilities for property-based testing with fast-check
 */

import * as fc from 'fast-check';
import { Role, StoreStatus, ProductStatus, OrderStatus, PaymentStatus, PaymentMethod, DiscountType, SubscriptionTier } from '@prisma/client';

/**
 * Arbitrary generators for domain models
 */

// Email generator
export const arbEmail = (): fc.Arbitrary<string> => {
  return fc.tuple(
    fc.stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')), { minLength: 3, maxLength: 20 }),
    fc.constantFrom('example.com', 'test.com', 'mail.com')
  ).map(([local, domain]) => `${local}@${domain}`);
};

// Password generator (meets complexity requirements)
export const arbPassword = (): fc.Arbitrary<string> => {
  return fc.tuple(
    fc.stringOf(fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')), { minLength: 1, maxLength: 3 }),
    fc.stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz'.split('')), { minLength: 1, maxLength: 5 }),
    fc.stringOf(fc.constantFrom(...'0123456789'.split('')), { minLength: 1, maxLength: 3 }),
    fc.constantFrom('!', '@', '#', '$', '%', '^', '&', '*')
  ).map(([upper, lower, digit, special]) => `${upper}${lower}${digit}${special}`);
};

// Subdomain generator (valid subdomain format)
export const arbSubdomain = (): fc.Arbitrary<string> => {
  return fc.stringOf(
    fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789-'.split('')),
    { minLength: 3, maxLength: 20 }
  ).filter(s => {
    // Must start and end with alphanumeric
    return /^[a-z0-9]/.test(s) && /[a-z0-9]$/.test(s) && !s.includes('--');
  });
};

// SKU generator (valid SKU format)
export const arbSKU = (): fc.Arbitrary<string> => {
  return fc.stringOf(
    fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'.split('')),
    { minLength: 3, maxLength: 20 }
  );
};

// Price generator (positive decimal with max 2 decimal places)
export const arbPrice = (): fc.Arbitrary<number> => {
  return fc.integer({ min: 1, max: 100000 }).map(cents => cents / 100);
};

// Positive integer generator
export const arbPositiveInt = (max: number = 1000): fc.Arbitrary<number> => {
  return fc.integer({ min: 1, max });
};

// Non-negative integer generator
export const arbNonNegativeInt = (max: number = 1000): fc.Arbitrary<number> => {
  return fc.integer({ min: 0, max });
};

// Role generator
export const arbRole = (): fc.Arbitrary<Role> => {
  return fc.constantFrom(Role.SUPER_ADMIN, Role.STORE_OWNER, Role.CUSTOMER);
};

// Store status generator
export const arbStoreStatus = (): fc.Arbitrary<StoreStatus> => {
  return fc.constantFrom(StoreStatus.ACTIVE, StoreStatus.SUSPENDED, StoreStatus.PENDING);
};

// Product status generator
export const arbProductStatus = (): fc.Arbitrary<ProductStatus> => {
  return fc.constantFrom(ProductStatus.DRAFT, ProductStatus.ACTIVE, ProductStatus.HIDDEN, ProductStatus.ARCHIVED);
};

// Order status generator
export const arbOrderStatus = (): fc.Arbitrary<OrderStatus> => {
  return fc.constantFrom(
    OrderStatus.PENDING,
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
    OrderStatus.CANCELLED,
    OrderStatus.REFUNDED
  );
};

// Payment status generator
export const arbPaymentStatus = (): fc.Arbitrary<PaymentStatus> => {
  return fc.constantFrom(
    PaymentStatus.PENDING,
    PaymentStatus.PAID,
    PaymentStatus.FAILED,
    PaymentStatus.REFUNDED,
    PaymentStatus.PARTIALLY_REFUNDED
  );
};

// Payment method generator
export const arbPaymentMethod = (): fc.Arbitrary<PaymentMethod> => {
  return fc.constantFrom(PaymentMethod.STRIPE, PaymentMethod.KHALTI, PaymentMethod.ESEWA, PaymentMethod.COD);
};

// Discount type generator
export const arbDiscountType = (): fc.Arbitrary<DiscountType> => {
  return fc.constantFrom(DiscountType.PERCENTAGE, DiscountType.FIXED, DiscountType.FREE_SHIPPING);
};

// Subscription tier generator
export const arbSubscriptionTier = (): fc.Arbitrary<SubscriptionTier> => {
  return fc.constantFrom(SubscriptionTier.FREE, SubscriptionTier.BASIC, SubscriptionTier.PRO);
};

// Product title generator
export const arbProductTitle = (): fc.Arbitrary<string> => {
  return fc.stringOf(
    fc.constantFrom(...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '.split('')),
    { minLength: 5, maxLength: 100 }
  ).filter(s => s.trim().length >= 5);
};

// Product description generator
export const arbProductDescription = (): fc.Arbitrary<string> => {
  return fc.lorem({ maxCount: 50 });
};

// Slug generator
export const arbSlug = (): fc.Arbitrary<string> => {
  return fc.stringOf(
    fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789-'.split('')),
    { minLength: 3, maxLength: 50 }
  ).filter(s => /^[a-z0-9]/.test(s) && /[a-z0-9]$/.test(s));
};

// Discount code generator
export const arbDiscountCode = (): fc.Arbitrary<string> => {
  return fc.stringOf(
    fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('')),
    { minLength: 3, maxLength: 20 }
  );
};

// Address generator
export const arbAddress = (): fc.Arbitrary<any> => {
  return fc.record({
    street: fc.string({ minLength: 5, maxLength: 100 }),
    city: fc.string({ minLength: 3, maxLength: 50 }),
    state: fc.stringOf(fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')), { minLength: 2, maxLength: 2 }),
    zip: fc.stringOf(fc.constantFrom(...'0123456789'.split('')), { minLength: 5, maxLength: 5 }),
    country: fc.constantFrom('US', 'CA', 'UK', 'AU'),
  });
};

// Date in the past generator
export const arbPastDate = (): fc.Arbitrary<Date> => {
  const now = Date.now();
  const oneYearAgo = now - 365 * 24 * 60 * 60 * 1000;
  return fc.integer({ min: oneYearAgo, max: now }).map(ms => new Date(ms));
};

// Date in the future generator
export const arbFutureDate = (): fc.Arbitrary<Date> => {
  const now = Date.now();
  const oneYearLater = now + 365 * 24 * 60 * 60 * 1000;
  return fc.integer({ min: now, max: oneYearLater }).map(ms => new Date(ms));
};

// JWT token generator (mock format)
export const arbJWTToken = (): fc.Arbitrary<string> => {
  return fc.tuple(
    fc.base64String({ minLength: 20, maxLength: 40 }),
    fc.base64String({ minLength: 50, maxLength: 100 }),
    fc.base64String({ minLength: 30, maxLength: 60 })
  ).map(([header, payload, signature]) => `${header}.${payload}.${signature}`);
};

/**
 * Helper function to run property tests with custom configuration
 */
export const runPropertyTest = (
  property: fc.IProperty<any>,
  params?: fc.Parameters<any>
): void => {
  fc.assert(property, {
    numRuns: params?.numRuns || 100,
    verbose: params?.verbose ?? false,
    ...params,
  });
};

/**
 * Helper to create a property test with default configuration
 */
export const property = fc.property;

/**
 * Helper to create async property test
 */
export const asyncProperty = fc.asyncProperty;
