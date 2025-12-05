import { DiscountsService } from './discounts.service';
import { prisma } from '../../config/database';
import { Decimal } from '@prisma/client/runtime/library';

// Mock the database
jest.mock('../../config/database', () => ({
  prisma: {
    discount: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

describe('DiscountsService', () => {
  let discountsService: DiscountsService;
  const mockStoreId = 'store-123';

  beforeEach(() => {
    discountsService = new DiscountsService();
    jest.clearAllMocks();
  });

  describe('createDiscount', () => {
    it('should create a discount with valid data', async () => {
      const mockDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'SUMMER2024',
        type: 'PERCENTAGE',
        value: new Decimal(20),
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        autoApply: false,
        startsAt: null,
        endsAt: null,
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.discount.create as jest.Mock).mockResolvedValue(mockDiscount);

      const result = await discountsService.createDiscount(mockStoreId, {
        code: 'summer2024',
        type: 'PERCENTAGE',
        value: 20,
      });

      expect(result).toEqual(mockDiscount);
      expect(prisma.discount.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          storeId: mockStoreId,
          code: 'SUMMER2024',
          type: 'PERCENTAGE',
        }),
      });
    });

    it('should throw error for duplicate discount code', async () => {
      const existingDiscount = {
        id: 'discount-1',
        code: 'SUMMER2024',
        storeId: mockStoreId,
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(existingDiscount);

      await expect(
        discountsService.createDiscount(mockStoreId, {
          code: 'summer2024',
          type: 'PERCENTAGE',
          value: 20,
        })
      ).rejects.toThrow('Discount code already exists for this store');
    });

    it('should throw error for invalid percentage value', async () => {
      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        discountsService.createDiscount(mockStoreId, {
          code: 'INVALID',
          type: 'PERCENTAGE',
          value: 150,
        })
      ).rejects.toThrow('Percentage discount must be between 0 and 100');
    });
  });

  describe('validateDiscount', () => {
    it('should validate a valid discount code', async () => {
      const mockDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'SUMMER2024',
        type: 'PERCENTAGE',
        value: new Decimal(20),
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        autoApply: false,
        startsAt: null,
        endsAt: null,
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(mockDiscount);

      const result = await discountsService.validateDiscount({
        code: 'SUMMER2024',
        storeId: mockStoreId,
        subtotal: 100,
      });

      expect(result.valid).toBe(true);
      expect(result.discountAmount).toBe(20);
    });

    it('should reject invalid discount code', async () => {
      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await discountsService.validateDiscount({
        code: 'INVALID',
        storeId: mockStoreId,
        subtotal: 100,
      });

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid discount code');
    });

    it('should reject expired discount', async () => {
      const expiredDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'EXPIRED',
        type: 'PERCENTAGE',
        value: new Decimal(20),
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        autoApply: false,
        startsAt: null,
        endsAt: new Date('2020-01-01'),
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(expiredDiscount);

      const result = await discountsService.validateDiscount({
        code: 'EXPIRED',
        storeId: mockStoreId,
        subtotal: 100,
      });

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Discount has expired');
    });

    it('should reject discount when usage limit reached', async () => {
      const limitReachedDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'LIMITED',
        type: 'PERCENTAGE',
        value: new Decimal(20),
        minPurchase: null,
        maxUses: 10,
        usedCount: 10,
        autoApply: false,
        startsAt: null,
        endsAt: null,
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(limitReachedDiscount);

      const result = await discountsService.validateDiscount({
        code: 'LIMITED',
        storeId: mockStoreId,
        subtotal: 100,
      });

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Discount usage limit reached');
    });

    it('should reject discount when minimum purchase not met', async () => {
      const minPurchaseDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'MINPURCHASE',
        type: 'PERCENTAGE',
        value: new Decimal(20),
        minPurchase: new Decimal(50),
        maxUses: null,
        usedCount: 0,
        autoApply: false,
        startsAt: null,
        endsAt: null,
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(minPurchaseDiscount);

      const result = await discountsService.validateDiscount({
        code: 'MINPURCHASE',
        storeId: mockStoreId,
        subtotal: 30,
      });

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Minimum purchase');
    });

    it('should calculate correct discount for FIXED type', async () => {
      const fixedDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'FIXED10',
        type: 'FIXED',
        value: new Decimal(10),
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        autoApply: false,
        startsAt: null,
        endsAt: null,
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(fixedDiscount);

      const result = await discountsService.validateDiscount({
        code: 'FIXED10',
        storeId: mockStoreId,
        subtotal: 100,
      });

      expect(result.valid).toBe(true);
      expect(result.discountAmount).toBe(10);
    });

    it('should not exceed subtotal for FIXED discount', async () => {
      const fixedDiscount = {
        id: 'discount-1',
        storeId: mockStoreId,
        code: 'FIXED50',
        type: 'FIXED',
        value: new Decimal(50),
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        autoApply: false,
        startsAt: null,
        endsAt: null,
        createdAt: new Date(),
      };

      (prisma.discount.findUnique as jest.Mock).mockResolvedValue(fixedDiscount);

      const result = await discountsService.validateDiscount({
        code: 'FIXED50',
        storeId: mockStoreId,
        subtotal: 30,
      });

      expect(result.valid).toBe(true);
      expect(result.discountAmount).toBe(30); // Should not exceed subtotal
    });
  });

  describe('getDiscounts', () => {
    it('should return all discounts for a store', async () => {
      const mockDiscounts = [
        {
          id: 'discount-1',
          storeId: mockStoreId,
          code: 'SUMMER2024',
          type: 'PERCENTAGE',
          value: new Decimal(20),
        },
        {
          id: 'discount-2',
          storeId: mockStoreId,
          code: 'WINTER2024',
          type: 'FIXED',
          value: new Decimal(10),
        },
      ];

      (prisma.discount.findMany as jest.Mock).mockResolvedValue(mockDiscounts);

      const result = await discountsService.getDiscounts(mockStoreId);

      expect(result).toEqual(mockDiscounts);
      expect(prisma.discount.findMany).toHaveBeenCalledWith({
        where: { storeId: mockStoreId },
        orderBy: { createdAt: 'desc' },
      });
    });
  });
});
