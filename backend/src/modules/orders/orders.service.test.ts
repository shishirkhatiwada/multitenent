import { OrderService } from './orders.service';
import { prisma } from '../../config/database';

// Mock the dependencies
jest.mock('../../config/database', () => ({
  prisma: {
    order: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      aggregate: jest.fn(),
    },
    discount: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    refund: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('../inventory/inventory.service');

describe('OrderService', () => {
  let orderService: OrderService;

  beforeEach(() => {
    orderService = new OrderService();
    jest.clearAllMocks();
  });

  describe('generateOrderNumber', () => {
    it('should generate a unique order number with correct format', async () => {
      const orderNumber = await (orderService as any).generateOrderNumber();
      
      expect(orderNumber).toMatch(/^ORD-[A-Z0-9]+-[A-Z0-9]+$/);
      expect(orderNumber).toContain('ORD-');
    });

    it('should generate different order numbers on subsequent calls', async () => {
      const orderNumber1 = await (orderService as any).generateOrderNumber();
      const orderNumber2 = await (orderService as any).generateOrderNumber();
      
      expect(orderNumber1).not.toBe(orderNumber2);
    });
  });

  describe('calculateTotals', () => {
    it('should calculate subtotal and total correctly', () => {
      const items = [
        { price: 10, quantity: 2 },
        { price: 15, quantity: 1 },
      ];
      
      const result = (orderService as any).calculateTotals(items, 0, 0, 0);
      
      expect(result.subtotal).toBe(35); // (10*2) + (15*1)
      expect(result.total).toBe(35);
    });

    it('should apply discount correctly', () => {
      const items = [{ price: 100, quantity: 1 }];
      const discount = 10;
      
      const result = (orderService as any).calculateTotals(items, discount, 0, 0);
      
      expect(result.subtotal).toBe(100);
      expect(result.total).toBe(90); // 100 - 10
    });

    it('should add shipping and tax correctly', () => {
      const items = [{ price: 100, quantity: 1 }];
      const shipping = 5;
      const tax = 10;
      
      const result = (orderService as any).calculateTotals(items, 0, shipping, tax);
      
      expect(result.subtotal).toBe(100);
      expect(result.total).toBe(115); // 100 + 5 + 10
    });

    it('should calculate total with all components', () => {
      const items = [{ price: 100, quantity: 2 }];
      const discount = 20;
      const shipping = 10;
      const tax = 15;
      
      const result = (orderService as any).calculateTotals(items, discount, shipping, tax);
      
      expect(result.subtotal).toBe(200);
      expect(result.total).toBe(205); // 200 - 20 + 10 + 15
    });
  });

  describe('validateStatusTransition', () => {
    it('should allow valid status transitions', () => {
      expect(() => {
        (orderService as any).validateStatusTransition('PENDING', 'PAID');
      }).not.toThrow();

      expect(() => {
        (orderService as any).validateStatusTransition('PAID', 'PROCESSING');
      }).not.toThrow();

      expect(() => {
        (orderService as any).validateStatusTransition('PROCESSING', 'SHIPPED');
      }).not.toThrow();

      expect(() => {
        (orderService as any).validateStatusTransition('SHIPPED', 'DELIVERED');
      }).not.toThrow();
    });

    it('should reject invalid status transitions', () => {
      expect(() => {
        (orderService as any).validateStatusTransition('PENDING', 'SHIPPED');
      }).toThrow('Invalid status transition');

      expect(() => {
        (orderService as any).validateStatusTransition('DELIVERED', 'PENDING');
      }).toThrow('Invalid status transition');

      expect(() => {
        (orderService as any).validateStatusTransition('REFUNDED', 'PAID');
      }).toThrow('Invalid status transition');
    });

    it('should allow cancellation from valid states', () => {
      expect(() => {
        (orderService as any).validateStatusTransition('PENDING', 'CANCELLED');
      }).not.toThrow();

      expect(() => {
        (orderService as any).validateStatusTransition('PAID', 'CANCELLED');
      }).not.toThrow();

      expect(() => {
        (orderService as any).validateStatusTransition('PROCESSING', 'CANCELLED');
      }).not.toThrow();
    });
  });

  describe('getOrderById', () => {
    it('should return order when found', async () => {
      const mockOrder = {
        id: 'order-1',
        orderNumber: 'ORD-123',
        storeId: 'store-1',
        status: 'PENDING',
      };

      (prisma.order.findFirst as jest.Mock).mockResolvedValue(mockOrder);

      const result = await orderService.getOrderById('order-1', 'store-1');

      expect(result).toEqual(mockOrder);
      expect(prisma.order.findFirst).toHaveBeenCalledWith({
        where: { id: 'order-1', storeId: 'store-1' },
        include: expect.any(Object),
      });
    });

    it('should throw error when order not found', async () => {
      (prisma.order.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        orderService.getOrderById('order-1', 'store-1')
      ).rejects.toThrow('Order not found');
    });
  });

  describe('getOrderStats', () => {
    it('should return correct order statistics', async () => {
      (prisma.order.count as jest.Mock)
        .mockResolvedValueOnce(100) // totalOrders
        .mockResolvedValueOnce(10)  // pendingOrders
        .mockResolvedValueOnce(80); // completedOrders

      (prisma.order.aggregate as jest.Mock).mockResolvedValue({
        _sum: { total: 5000 },
      });

      const result = await orderService.getOrderStats('store-1');

      expect(result).toEqual({
        totalOrders: 100,
        pendingOrders: 10,
        completedOrders: 80,
        totalRevenue: 5000,
      });
    });

    it('should handle zero revenue correctly', async () => {
      (prisma.order.count as jest.Mock)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);

      (prisma.order.aggregate as jest.Mock).mockResolvedValue({
        _sum: { total: null },
      });

      const result = await orderService.getOrderStats('store-1');

      expect(result.totalRevenue).toBe(0);
    });
  });
});
