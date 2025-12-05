/**
 * Test Data Factories
 * 
 * Factory functions for creating test data with sensible defaults
 */

import { PrismaClient, Role, StoreStatus, ProductStatus, OrderStatus, PaymentStatus, PaymentMethod, DiscountType, SubscriptionTier, SubscriptionStatus } from '@prisma/client';
import { EncryptionUtil } from '../utils/encryption.util';
import { getPrismaTestClient } from './db.utils';

const prisma = getPrismaTestClient();

/**
 * User Factory
 */
export class UserFactory {
  static async create(overrides: any = {}) {
    const defaultPassword = 'Test@1234';
    const passwordHash = await EncryptionUtil.hashPassword(defaultPassword);
    
    return prisma.user.create({
      data: {
        email: overrides.email || `test-${Date.now()}@example.com`,
        passwordHash: overrides.passwordHash || passwordHash,
        role: overrides.role || Role.STORE_OWNER,
        emailVerified: overrides.emailVerified ?? true,
        ...overrides,
      },
    });
  }

  static async createSuperAdmin(overrides: any = {}) {
    return this.create({ role: Role.SUPER_ADMIN, ...overrides });
  }

  static async createStoreOwner(overrides: any = {}) {
    return this.create({ role: Role.STORE_OWNER, ...overrides });
  }

  static async createCustomer(overrides: any = {}) {
    return this.create({ role: Role.CUSTOMER, ...overrides });
  }
}

/**
 * Store Factory
 */
export class StoreFactory {
  static async create(overrides: any = {}) {
    let owner = overrides.owner;
    
    if (!owner && !overrides.ownerId) {
      owner = await UserFactory.createStoreOwner();
    }

    return prisma.store.create({
      data: {
        name: overrides.name || `Test Store ${Date.now()}`,
        subdomain: overrides.subdomain || `test-${Date.now()}`,
        ownerId: overrides.ownerId || owner.id,
        status: overrides.status || StoreStatus.ACTIVE,
        customDomain: overrides.customDomain,
        ...overrides,
      },
    });
  }

  static async createWithOwner(ownerOverrides: any = {}, storeOverrides: any = {}) {
    const owner = await UserFactory.createStoreOwner(ownerOverrides);
    return this.create({ ownerId: owner.id, ...storeOverrides });
  }
}

/**
 * Theme Factory
 */
export class ThemeFactory {
  static async create(overrides: any = {}) {
    return prisma.theme.create({
      data: {
        name: overrides.name || `Test Theme ${Date.now()}`,
        description: overrides.description || 'A test theme',
        isDefault: overrides.isDefault ?? false,
        config: overrides.config || {},
        previewUrl: overrides.previewUrl,
        ...overrides,
      },
    });
  }
}

/**
 * Product Factory
 */
export class ProductFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    return prisma.product.create({
      data: {
        storeId: overrides.storeId || store.id,
        title: overrides.title || `Test Product ${Date.now()}`,
        description: overrides.description || 'A test product description',
        slug: overrides.slug || `test-product-${Date.now()}`,
        status: overrides.status || ProductStatus.ACTIVE,
        categoryId: overrides.categoryId,
        ...overrides,
      },
    });
  }

  static async createWithVariants(productOverrides: any = {}, variantCount: number = 2) {
    const product = await this.create(productOverrides);
    
    const variants = [];
    for (let i = 0; i < variantCount; i++) {
      const variant = await ProductVariantFactory.create({
        productId: product.id,
        title: `Variant ${i + 1}`,
        sku: `SKU-${Date.now()}-${i}`,
      });
      variants.push(variant);
    }
    
    return { product, variants };
  }
}

/**
 * Product Variant Factory
 */
export class ProductVariantFactory {
  static async create(overrides: any = {}) {
    let product = overrides.product;
    
    if (!product && !overrides.productId) {
      product = await ProductFactory.create();
    }

    return prisma.productVariant.create({
      data: {
        productId: overrides.productId || product.id,
        sku: overrides.sku || `SKU-${Date.now()}`,
        title: overrides.title || 'Default Variant',
        price: overrides.price || 99.99,
        compareAtPrice: overrides.compareAtPrice,
        inventory: overrides.inventory ?? 100,
        options: overrides.options || {},
        ...overrides,
      },
    });
  }
}

/**
 * Category Factory
 */
export class CategoryFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    return prisma.category.create({
      data: {
        storeId: overrides.storeId || store.id,
        name: overrides.name || `Test Category ${Date.now()}`,
        slug: overrides.slug || `test-category-${Date.now()}`,
        description: overrides.description,
        parentId: overrides.parentId,
        ...overrides,
      },
    });
  }
}

/**
 * Collection Factory
 */
export class CollectionFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    return prisma.collection.create({
      data: {
        storeId: overrides.storeId || store.id,
        name: overrides.name || `Test Collection ${Date.now()}`,
        slug: overrides.slug || `test-collection-${Date.now()}`,
        description: overrides.description,
        ...overrides,
      },
    });
  }
}

/**
 * Customer Factory
 */
export class CustomerFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    return prisma.customer.create({
      data: {
        storeId: overrides.storeId || store.id,
        email: overrides.email || `customer-${Date.now()}@example.com`,
        firstName: overrides.firstName || 'Test',
        lastName: overrides.lastName || 'Customer',
        phone: overrides.phone,
        tags: overrides.tags || [],
        notes: overrides.notes,
        userId: overrides.userId,
        ...overrides,
      },
    });
  }
}

/**
 * Order Factory
 */
export class OrderFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    return prisma.order.create({
      data: {
        storeId: overrides.storeId || store.id,
        orderNumber: overrides.orderNumber || `ORD-${Date.now()}`,
        customerId: overrides.customerId,
        status: overrides.status || OrderStatus.PENDING,
        paymentStatus: overrides.paymentStatus || PaymentStatus.PENDING,
        paymentMethod: overrides.paymentMethod || PaymentMethod.STRIPE,
        subtotal: overrides.subtotal || 100.00,
        discount: overrides.discount || 0,
        shipping: overrides.shipping || 10.00,
        tax: overrides.tax || 5.00,
        total: overrides.total || 115.00,
        notes: overrides.notes,
        shippingAddress: overrides.shippingAddress || {
          street: '123 Test St',
          city: 'Test City',
          state: 'TS',
          zip: '12345',
          country: 'US',
        },
        billingAddress: overrides.billingAddress || {
          street: '123 Test St',
          city: 'Test City',
          state: 'TS',
          zip: '12345',
          country: 'US',
        },
        ...overrides,
      },
    });
  }

  static async createWithItems(orderOverrides: any = {}, itemCount: number = 2) {
    const order = await this.create(orderOverrides);
    
    const items = [];
    for (let i = 0; i < itemCount; i++) {
      const variant = await ProductVariantFactory.create();
      const item = await OrderItemFactory.create({
        orderId: order.id,
        variantId: variant.id,
      });
      items.push(item);
    }
    
    return { order, items };
  }
}

/**
 * Order Item Factory
 */
export class OrderItemFactory {
  static async create(overrides: any = {}) {
    let order = overrides.order;
    let variant = overrides.variant;
    
    if (!order && !overrides.orderId) {
      order = await OrderFactory.create();
    }
    
    if (!variant && !overrides.variantId) {
      variant = await ProductVariantFactory.create();
    }

    const quantity = overrides.quantity || 1;
    const price = overrides.price || variant?.price || 99.99;
    const total = quantity * price;

    return prisma.orderItem.create({
      data: {
        orderId: overrides.orderId || order.id,
        variantId: overrides.variantId || variant.id,
        quantity,
        price,
        total,
        ...overrides,
      },
    });
  }
}

/**
 * Discount Factory
 */
export class DiscountFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    return prisma.discount.create({
      data: {
        storeId: overrides.storeId || store.id,
        code: overrides.code || `DISCOUNT${Date.now()}`,
        type: overrides.type || DiscountType.PERCENTAGE,
        value: overrides.value || 10,
        minPurchase: overrides.minPurchase,
        maxUses: overrides.maxUses,
        usedCount: overrides.usedCount || 0,
        autoApply: overrides.autoApply ?? false,
        startsAt: overrides.startsAt,
        endsAt: overrides.endsAt,
        ...overrides,
      },
    });
  }
}

/**
 * Subscription Factory
 */
export class SubscriptionFactory {
  static async create(overrides: any = {}) {
    let store = overrides.store;
    
    if (!store && !overrides.storeId) {
      store = await StoreFactory.create();
    }

    const now = new Date();
    const oneMonthLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    return prisma.subscription.create({
      data: {
        storeId: overrides.storeId || store.id,
        tier: overrides.tier || SubscriptionTier.FREE,
        status: overrides.status || SubscriptionStatus.ACTIVE,
        currentPeriodStart: overrides.currentPeriodStart || now,
        currentPeriodEnd: overrides.currentPeriodEnd || oneMonthLater,
        cancelAtPeriodEnd: overrides.cancelAtPeriodEnd ?? false,
        stripeCustomerId: overrides.stripeCustomerId,
        stripeSubscriptionId: overrides.stripeSubscriptionId,
        ...overrides,
      },
    });
  }
}
