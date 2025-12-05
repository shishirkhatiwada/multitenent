import { prisma } from '../../config/database';
import { Decimal } from '@prisma/client/runtime/library';

interface CreateDiscountInput {
  code: string;
  type: 'PERCENTAGE' | 'FIXED' | 'FREE_SHIPPING';
  value: number;
  minPurchase?: number;
  maxUses?: number;
  autoApply?: boolean;
  startsAt?: Date;
  endsAt?: Date;
}

interface UpdateDiscountInput {
  code?: string;
  type?: 'PERCENTAGE' | 'FIXED' | 'FREE_SHIPPING';
  value?: number;
  minPurchase?: number;
  maxUses?: number;
  autoApply?: boolean;
  startsAt?: Date;
  endsAt?: Date;
}

interface ValidateDiscountInput {
  code: string;
  storeId: string;
  subtotal: number;
}

interface DiscountValidationResult {
  valid: boolean;
  discount?: any;
  discountAmount?: number;
  error?: string;
}

class DiscountsService {
  /**
   * Create a new discount with validation
   */
  async createDiscount(storeId: string, input: CreateDiscountInput) {
    const { code, type, value, minPurchase, maxUses, autoApply, startsAt, endsAt } = input;

    // Validate discount code uniqueness for the store
    const existingDiscount = await prisma.discount.findUnique({
      where: {
        storeId_code: {
          storeId,
          code: code.toUpperCase()
        }
      }
    });

    if (existingDiscount) {
      throw new Error('Discount code already exists for this store');
    }

    // Validate discount value based on type
    if (type === 'PERCENTAGE' && (value <= 0 || value > 100)) {
      throw new Error('Percentage discount must be between 0 and 100');
    }

    if ((type === 'FIXED' || type === 'FREE_SHIPPING') && value < 0) {
      throw new Error('Discount value must be positive');
    }

    // Validate date range
    if (startsAt && endsAt && startsAt >= endsAt) {
      throw new Error('Start date must be before end date');
    }

    // Create discount
    const discount = await prisma.discount.create({
      data: {
        storeId,
        code: code.toUpperCase(),
        type,
        value: new Decimal(value),
        minPurchase: minPurchase ? new Decimal(minPurchase) : null,
        maxUses,
        autoApply: autoApply || false,
        startsAt,
        endsAt
      }
    });

    return discount;
  }

  /**
   * Get all discounts for a store
   */
  async getDiscounts(storeId: string, filters?: { active?: boolean }) {
    const where: any = { storeId };

    // Filter for active discounts
    if (filters?.active) {
      const now = new Date();
      where.OR = [
        { startsAt: null, endsAt: null },
        { startsAt: { lte: now }, endsAt: null },
        { startsAt: null, endsAt: { gte: now } },
        { startsAt: { lte: now }, endsAt: { gte: now } }
      ];
    }

    const discounts = await prisma.discount.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    return discounts;
  }

  /**
   * Get a single discount by ID
   */
  async getDiscountById(id: string, storeId: string) {
    const discount = await prisma.discount.findFirst({
      where: {
        id,
        storeId
      }
    });

    if (!discount) {
      throw new Error('Discount not found');
    }

    return discount;
  }

  /**
   * Update a discount
   */
  async updateDiscount(id: string, storeId: string, input: UpdateDiscountInput) {
    // Check if discount exists
    const existingDiscount = await this.getDiscountById(id, storeId);

    // If code is being updated, check uniqueness
    if (input.code && input.code.toUpperCase() !== existingDiscount.code) {
      const codeExists = await prisma.discount.findUnique({
        where: {
          storeId_code: {
            storeId,
            code: input.code.toUpperCase()
          }
        }
      });

      if (codeExists) {
        throw new Error('Discount code already exists for this store');
      }
    }

    // Validate discount value based on type
    const type = input.type || existingDiscount.type;
    const value = input.value !== undefined ? input.value : Number(existingDiscount.value);

    if (type === 'PERCENTAGE' && (value <= 0 || value > 100)) {
      throw new Error('Percentage discount must be between 0 and 100');
    }

    if ((type === 'FIXED' || type === 'FREE_SHIPPING') && value < 0) {
      throw new Error('Discount value must be positive');
    }

    // Validate date range
    const startsAt = input.startsAt !== undefined ? input.startsAt : existingDiscount.startsAt;
    const endsAt = input.endsAt !== undefined ? input.endsAt : existingDiscount.endsAt;

    if (startsAt && endsAt && startsAt >= endsAt) {
      throw new Error('Start date must be before end date');
    }

    // Update discount
    const updateData: any = {};
    if (input.code) updateData.code = input.code.toUpperCase();
    if (input.type) updateData.type = input.type;
    if (input.value !== undefined) updateData.value = new Decimal(input.value);
    if (input.minPurchase !== undefined) updateData.minPurchase = input.minPurchase ? new Decimal(input.minPurchase) : null;
    if (input.maxUses !== undefined) updateData.maxUses = input.maxUses;
    if (input.autoApply !== undefined) updateData.autoApply = input.autoApply;
    if (input.startsAt !== undefined) updateData.startsAt = input.startsAt;
    if (input.endsAt !== undefined) updateData.endsAt = input.endsAt;

    const discount = await prisma.discount.update({
      where: { id },
      data: updateData
    });

    return discount;
  }

  /**
   * Delete a discount
   */
  async deleteDiscount(id: string, storeId: string) {
    // Check if discount exists
    await this.getDiscountById(id, storeId);

    await prisma.discount.delete({
      where: { id }
    });

    return { success: true, message: 'Discount deleted successfully' };
  }

  /**
   * Validate discount code and calculate discount amount
   */
  async validateDiscount(input: ValidateDiscountInput): Promise<DiscountValidationResult> {
    const { code, storeId, subtotal } = input;

    // Find discount
    const discount = await prisma.discount.findUnique({
      where: {
        storeId_code: {
          storeId,
          code: code.toUpperCase()
        }
      }
    });

    if (!discount) {
      return {
        valid: false,
        error: 'Invalid discount code'
      };
    }

    // Check if discount has started
    if (discount.startsAt && new Date() < discount.startsAt) {
      return {
        valid: false,
        error: 'Discount is not yet active'
      };
    }

    // Check if discount has expired
    if (discount.endsAt && new Date() > discount.endsAt) {
      return {
        valid: false,
        error: 'Discount has expired'
      };
    }

    // Check usage limit
    if (discount.maxUses && discount.usedCount >= discount.maxUses) {
      return {
        valid: false,
        error: 'Discount usage limit reached'
      };
    }

    // Check minimum purchase requirement
    if (discount.minPurchase && subtotal < Number(discount.minPurchase)) {
      return {
        valid: false,
        error: `Minimum purchase of $${discount.minPurchase} required`
      };
    }

    // Calculate discount amount
    let discountAmount = 0;

    if (discount.type === 'PERCENTAGE') {
      discountAmount = (subtotal * Number(discount.value)) / 100;
    } else if (discount.type === 'FIXED') {
      discountAmount = Math.min(Number(discount.value), subtotal);
    } else if (discount.type === 'FREE_SHIPPING') {
      // Free shipping discount - amount will be applied to shipping cost
      discountAmount = Number(discount.value);
    }

    return {
      valid: true,
      discount,
      discountAmount
    };
  }

  /**
   * Apply discount to an order (increment usage count)
   */
  async applyDiscount(discountId: string) {
    await prisma.discount.update({
      where: { id: discountId },
      data: {
        usedCount: {
          increment: 1
        }
      }
    });
  }

  /**
   * Get auto-apply discounts for a store
   */
  async getAutoApplyDiscounts(storeId: string, subtotal: number) {
    const now = new Date();

    const discounts = await prisma.discount.findMany({
      where: {
        storeId,
        autoApply: true,
        AND: [
          {
            OR: [
              { startsAt: null, endsAt: null },
              { startsAt: { lte: now }, endsAt: null },
              { startsAt: null, endsAt: { gte: now } },
              { startsAt: { lte: now }, endsAt: { gte: now } }
            ]
          },
          {
            OR: [
              { maxUses: null },
              { usedCount: { lt: prisma.discount.fields.maxUses } }
            ]
          },
          {
            OR: [
              { minPurchase: null },
              { minPurchase: { lte: new Decimal(subtotal) } }
            ]
          }
        ]
      },
      orderBy: { value: 'desc' } // Apply highest value discount first
    });

    // Return the first applicable discount
    if (discounts.length > 0) {
      const discount = discounts[0];
      
      // Calculate discount amount
      let discountAmount = 0;
      if (discount.type === 'PERCENTAGE') {
        discountAmount = (subtotal * Number(discount.value)) / 100;
      } else if (discount.type === 'FIXED') {
        discountAmount = Math.min(Number(discount.value), subtotal);
      } else if (discount.type === 'FREE_SHIPPING') {
        discountAmount = Number(discount.value);
      }

      return {
        discount,
        discountAmount
      };
    }

    return null;
  }
}

export const discountsService = new DiscountsService();
export { DiscountsService };
