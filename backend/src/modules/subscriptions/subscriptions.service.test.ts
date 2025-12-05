import { SubscriptionsService, SUBSCRIPTION_LIMITS } from './subscriptions.service';
import { prisma } from '../../config/database';

// Mock the database
jest.mock('../../config/database', () => ({
  prisma: {
    subscription: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
    },
    product: {
      count: jest.fn(),
    },
    order: {
      count: jest.fn(),
    },
  },
}));

// Mock Stripe
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    customers: {
      create: jest.fn(),
    },
    subscriptions: {
      create: jest.fn(),
      retrieve: jest.fn(),
      update: jest.fn(),
    },
    invoices: {
      list: jest.fn(),
    },
    webhooks: {
      constructEvent: jest.fn(),
    },
  }));
});

describe('SubscriptionsService', () => {
  let subscriptionsService: SubscriptionsService;
  const mockStoreId = 'store-123';

  beforeEach(() => {
    subscriptionsService = new SubscriptionsService();
    jest.clearAllMocks();
  });

  describe('getPlans', () => {
    it('should return all subscription plans', async () => {
      const plans = await subscriptionsService.getPlans();

      expect(plans).toHaveLength(3);
      expect(plans[0].tier).toBe('FREE');
      expect(plans[1].tier).toBe('BASIC');
      expect(plans[2].tier).toBe('PRO');
      expect(plans[0].price).toBe(0);
      expect(plans[1].price).toBe(29);
      expect(plans[2].price).toBe(99);
    });

    it('should include limits and features for each plan', async () => {
      const plans = await subscriptionsService.getPlans();

      plans.forEach(plan => {
        expect(plan).toHaveProperty('limits');
        expect(plan).toHaveProperty('features');
        expect(plan.limits).toHaveProperty('maxProducts');
        expect(plan.limits).toHaveProperty('maxOrders');
        expect(plan.limits).toHaveProperty('maxStorage');
      });
    });
  });

  describe('getCurrentSubscription', () => {
    it('should return FREE tier if no subscription exists', async () => {
      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await subscriptionsService.getCurrentSubscription(mockStoreId);

      expect(result.tier).toBe('FREE');
      expect(result.status).toBe('ACTIVE');
      expect(result.limits).toEqual(SUBSCRIPTION_LIMITS.FREE);
    });

    it('should return existing subscription with limits', async () => {
      const mockSubscription = {
        id: 'sub-1',
        storeId: mockStoreId,
        tier: 'BASIC',
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        store: {
          name: 'Test Store',
          subdomain: 'test'
        }
      };

      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(mockSubscription);

      const result = await subscriptionsService.getCurrentSubscription(mockStoreId);

      expect(result.tier).toBe('BASIC');
      expect(result.limits).toEqual(SUBSCRIPTION_LIMITS.BASIC);
    });
  });

  describe('checkFeatureLimit', () => {
    it('should allow unlimited products for PRO tier', async () => {
      const mockSubscription = {
        tier: 'PRO',
        status: 'ACTIVE',
        limits: SUBSCRIPTION_LIMITS.PRO
      };

      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(mockSubscription);

      const result = await subscriptionsService.checkFeatureLimit(mockStoreId, 'products');

      expect(result).toBe(true);
    });

    it('should enforce product limit for FREE tier', async () => {
      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.product.count as jest.Mock).mockResolvedValue(10);

      const result = await subscriptionsService.checkFeatureLimit(mockStoreId, 'products');

      expect(result).toBe(false);
    });

    it('should allow product creation when under limit', async () => {
      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.product.count as jest.Mock).mockResolvedValue(5);

      const result = await subscriptionsService.checkFeatureLimit(mockStoreId, 'products');

      expect(result).toBe(true);
    });

    it('should check feature access for BASIC tier', async () => {
      const mockSubscription = {
        tier: 'BASIC',
        status: 'ACTIVE',
        limits: SUBSCRIPTION_LIMITS.BASIC
      };

      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(mockSubscription);

      const advancedAnalytics = await subscriptionsService.checkFeatureLimit(mockStoreId, 'advancedAnalytics');
      const customThemes = await subscriptionsService.checkFeatureLimit(mockStoreId, 'customThemes');

      expect(advancedAnalytics).toBe(true);
      expect(customThemes).toBe(false);
    });

    it('should deny advanced features for FREE tier', async () => {
      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(null);

      const advancedAnalytics = await subscriptionsService.checkFeatureLimit(mockStoreId, 'advancedAnalytics');
      const customThemes = await subscriptionsService.checkFeatureLimit(mockStoreId, 'customThemes');
      const aiFeatures = await subscriptionsService.checkFeatureLimit(mockStoreId, 'aiFeatures');

      expect(advancedAnalytics).toBe(false);
      expect(customThemes).toBe(false);
      expect(aiFeatures).toBe(false);
    });

    it('should allow all features for PRO tier', async () => {
      const mockSubscription = {
        tier: 'PRO',
        status: 'ACTIVE',
        limits: SUBSCRIPTION_LIMITS.PRO
      };

      (prisma.subscription.findUnique as jest.Mock).mockResolvedValue(mockSubscription);

      const advancedAnalytics = await subscriptionsService.checkFeatureLimit(mockStoreId, 'advancedAnalytics');
      const customThemes = await subscriptionsService.checkFeatureLimit(mockStoreId, 'customThemes');
      const aiFeatures = await subscriptionsService.checkFeatureLimit(mockStoreId, 'aiFeatures');
      const customDomain = await subscriptionsService.checkFeatureLimit(mockStoreId, 'customDomain');

      expect(advancedAnalytics).toBe(true);
      expect(customThemes).toBe(true);
      expect(aiFeatures).toBe(true);
      expect(customDomain).toBe(true);
    });
  });

  describe('SUBSCRIPTION_LIMITS', () => {
    it('should have correct limits for FREE tier', () => {
      expect(SUBSCRIPTION_LIMITS.FREE.maxProducts).toBe(10);
      expect(SUBSCRIPTION_LIMITS.FREE.maxOrders).toBe(50);
      expect(SUBSCRIPTION_LIMITS.FREE.features.advancedAnalytics).toBe(false);
      expect(SUBSCRIPTION_LIMITS.FREE.features.customThemes).toBe(false);
    });

    it('should have correct limits for BASIC tier', () => {
      expect(SUBSCRIPTION_LIMITS.BASIC.maxProducts).toBe(100);
      expect(SUBSCRIPTION_LIMITS.BASIC.maxOrders).toBe(500);
      expect(SUBSCRIPTION_LIMITS.BASIC.features.advancedAnalytics).toBe(true);
      expect(SUBSCRIPTION_LIMITS.BASIC.features.aiFeatures).toBe(true);
      expect(SUBSCRIPTION_LIMITS.BASIC.features.customThemes).toBe(false);
    });

    it('should have unlimited limits for PRO tier', () => {
      expect(SUBSCRIPTION_LIMITS.PRO.maxProducts).toBe(-1);
      expect(SUBSCRIPTION_LIMITS.PRO.maxOrders).toBe(-1);
      expect(SUBSCRIPTION_LIMITS.PRO.features.advancedAnalytics).toBe(true);
      expect(SUBSCRIPTION_LIMITS.PRO.features.customThemes).toBe(true);
      expect(SUBSCRIPTION_LIMITS.PRO.features.aiFeatures).toBe(true);
      expect(SUBSCRIPTION_LIMITS.PRO.features.customDomain).toBe(true);
    });
  });
});
