import { InventoryService } from './inventory.service';
import { prisma } from '../../config/database';

// Mock the prisma client
jest.mock('../../config/database', () => ({
  prisma: {
    $transaction: jest.fn(),
    productVariant: {
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    inventoryLog: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

describe('InventoryService', () => {
  let inventoryService: InventoryService;

  beforeEach(() => {
    inventoryService = new InventoryService();
    jest.clearAllMocks();
  });

  describe('deductInventory', () => {
    it('should deduct inventory successfully when sufficient stock is available', async () => {
      const mockVariant = {
        id: 'variant-1',
        inventory: 10,
        sku: 'TEST-SKU-001',
      };

      const mockTransaction = jest.fn(async (callback) => {
        const tx = {
          productVariant: {
            findUnique: jest.fn().mockResolvedValue(mockVariant),
            update: jest.fn().mockResolvedValue({ ...mockVariant, inventory: 5 }),
          },
          inventoryLog: {
            create: jest.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      (prisma.$transaction as jest.Mock) = mockTransaction;

      await inventoryService.deductInventory(
        [{ variantId: 'variant-1', quantity: 5 }],
        'Order placement',
        'user-1'
      );

      expect(mockTransaction).toHaveBeenCalled();
    });

    it('should throw error when insufficient inventory', async () => {
      const mockVariant = {
        id: 'variant-1',
        inventory: 3,
        sku: 'TEST-SKU-001',
      };

      const mockTransaction = jest.fn(async (callback) => {
        const tx = {
          productVariant: {
            findUnique: jest.fn().mockResolvedValue(mockVariant),
            update: jest.fn(),
          },
          inventoryLog: {
            create: jest.fn(),
          },
        };
        return callback(tx);
      });

      (prisma.$transaction as jest.Mock) = mockTransaction;

      await expect(
        inventoryService.deductInventory(
          [{ variantId: 'variant-1', quantity: 5 }],
          'Order placement',
          'user-1'
        )
      ).rejects.toThrow('Insufficient inventory');
    });

    it('should throw error when variant not found', async () => {
      const mockTransaction = jest.fn(async (callback) => {
        const tx = {
          productVariant: {
            findUnique: jest.fn().mockResolvedValue(null),
            update: jest.fn(),
          },
          inventoryLog: {
            create: jest.fn(),
          },
        };
        return callback(tx);
      });

      (prisma.$transaction as jest.Mock) = mockTransaction;

      await expect(
        inventoryService.deductInventory(
          [{ variantId: 'variant-1', quantity: 5 }],
          'Order placement',
          'user-1'
        )
      ).rejects.toThrow('Variant variant-1 not found');
    });
  });

  describe('restoreInventory', () => {
    it('should restore inventory successfully', async () => {
      const mockVariant = {
        id: 'variant-1',
        sku: 'TEST-SKU-001',
      };

      const mockTransaction = jest.fn(async (callback) => {
        const tx = {
          productVariant: {
            findUnique: jest.fn().mockResolvedValue(mockVariant),
            update: jest.fn().mockResolvedValue({ ...mockVariant, inventory: 10 }),
          },
          inventoryLog: {
            create: jest.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      (prisma.$transaction as jest.Mock) = mockTransaction;

      await inventoryService.restoreInventory(
        [{ variantId: 'variant-1', quantity: 5 }],
        'Order cancellation',
        'user-1'
      );

      expect(mockTransaction).toHaveBeenCalled();
    });
  });

  describe('updateInventory', () => {
    it('should update inventory successfully', async () => {
      const mockVariant = {
        id: 'variant-1',
        inventory: 10,
        sku: 'TEST-SKU-001',
      };

      const mockTransaction = jest.fn(async (callback) => {
        const tx = {
          productVariant: {
            findUnique: jest.fn().mockResolvedValue(mockVariant),
            update: jest.fn().mockResolvedValue({ ...mockVariant, inventory: 15 }),
          },
          inventoryLog: {
            create: jest.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      (prisma.$transaction as jest.Mock) = mockTransaction;

      await inventoryService.updateInventory({
        variantId: 'variant-1',
        change: 5,
        reason: 'Stock replenishment',
        userId: 'user-1',
      });

      expect(mockTransaction).toHaveBeenCalled();
    });

    it('should throw error when update would result in negative inventory', async () => {
      const mockVariant = {
        id: 'variant-1',
        inventory: 3,
        sku: 'TEST-SKU-001',
      };

      const mockTransaction = jest.fn(async (callback) => {
        const tx = {
          productVariant: {
            findUnique: jest.fn().mockResolvedValue(mockVariant),
            update: jest.fn(),
          },
          inventoryLog: {
            create: jest.fn(),
          },
        };
        return callback(tx);
      });

      (prisma.$transaction as jest.Mock) = mockTransaction;

      await expect(
        inventoryService.updateInventory({
          variantId: 'variant-1',
          change: -5,
          reason: 'Adjustment',
          userId: 'user-1',
        })
      ).rejects.toThrow('Cannot update inventory');
    });
  });

  describe('checkLowStock', () => {
    it('should return variants with low stock', async () => {
      const mockLowStockVariants = [
        {
          id: 'variant-1',
          sku: 'TEST-SKU-001',
          inventory: 5,
          product: { title: 'Test Product 1' },
        },
        {
          id: 'variant-2',
          sku: 'TEST-SKU-002',
          inventory: 8,
          product: { title: 'Test Product 2' },
        },
      ];

      (prisma.productVariant.findMany as jest.Mock).mockResolvedValue(
        mockLowStockVariants
      );

      const result = await inventoryService.checkLowStock('store-1', 10);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        variantId: 'variant-1',
        sku: 'TEST-SKU-001',
        productTitle: 'Test Product 1',
        inventory: 5,
      });
    });
  });

  describe('checkInventoryAvailability', () => {
    it('should return available true when all items have sufficient inventory', async () => {
      const mockVariant = {
        inventory: 10,
        sku: 'TEST-SKU-001',
      };

      (prisma.productVariant.findUnique as jest.Mock).mockResolvedValue(
        mockVariant
      );

      const result = await inventoryService.checkInventoryAvailability([
        { variantId: 'variant-1', quantity: 5 },
      ]);

      expect(result.available).toBe(true);
      expect(result.insufficientItems).toHaveLength(0);
    });

    it('should return available false when items have insufficient inventory', async () => {
      const mockVariant = {
        inventory: 3,
        sku: 'TEST-SKU-001',
      };

      (prisma.productVariant.findUnique as jest.Mock).mockResolvedValue(
        mockVariant
      );

      const result = await inventoryService.checkInventoryAvailability([
        { variantId: 'variant-1', quantity: 5 },
      ]);

      expect(result.available).toBe(false);
      expect(result.insufficientItems).toHaveLength(1);
      expect(result.insufficientItems[0]).toEqual({
        variantId: 'variant-1',
        sku: 'TEST-SKU-001',
        required: 5,
        available: 3,
      });
    });
  });

  describe('getVariantInventory', () => {
    it('should return current inventory for a variant', async () => {
      const mockVariant = {
        inventory: 15,
      };

      (prisma.productVariant.findUnique as jest.Mock).mockResolvedValue(
        mockVariant
      );

      const result = await inventoryService.getVariantInventory('variant-1');

      expect(result).toBe(15);
    });

    it('should throw error when variant not found', async () => {
      (prisma.productVariant.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        inventoryService.getVariantInventory('variant-1')
      ).rejects.toThrow('Variant variant-1 not found');
    });
  });

  describe('isInStock', () => {
    it('should return true when inventory is greater than 0', async () => {
      const mockVariant = {
        inventory: 5,
      };

      (prisma.productVariant.findUnique as jest.Mock).mockResolvedValue(
        mockVariant
      );

      const result = await inventoryService.isInStock('variant-1');

      expect(result).toBe(true);
    });

    it('should return false when inventory is 0', async () => {
      const mockVariant = {
        inventory: 0,
      };

      (prisma.productVariant.findUnique as jest.Mock).mockResolvedValue(
        mockVariant
      );

      const result = await inventoryService.isInStock('variant-1');

      expect(result).toBe(false);
    });
  });
});
