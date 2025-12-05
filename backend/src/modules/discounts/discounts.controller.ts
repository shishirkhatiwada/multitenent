import { Request, Response } from 'express';
import { discountsService } from './discounts.service';
import { ResponseUtil } from '../../utils/response.util';

class DiscountsController {
  /**
   * GET /api/v1/discounts
   * Get all discounts for a store
   */
  async getDiscounts(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { active } = req.query;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const filters = active === 'true' ? { active: true } : undefined;
      const discounts = await discountsService.getDiscounts(storeId, filters);

      return ResponseUtil.success(res, discounts, 'Discounts retrieved successfully');
    } catch (error: any) {
      return ResponseUtil.error(res, 'GET_DISCOUNTS_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/discounts
   * Create a new discount
   */
  async createDiscount(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const discountData = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const discount = await discountsService.createDiscount(storeId, discountData);

      return ResponseUtil.success(res, discount, 'Discount created successfully', 201);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return ResponseUtil.error(res, 'DUPLICATE_CODE', error.message, 409);
      }
      if (error.message.includes('must be between') || error.message.includes('must be positive') || error.message.includes('must be before')) {
        return ResponseUtil.error(res, 'VALIDATION_ERROR', error.message, 400);
      }
      return ResponseUtil.error(res, 'CREATE_DISCOUNT_ERROR', error.message, 500);
    }
  }

  /**
   * GET /api/v1/discounts/:id
   * Get a single discount by ID
   */
  async getDiscountById(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const discount = await discountsService.getDiscountById(id, storeId);

      return ResponseUtil.success(res, discount, 'Discount retrieved successfully');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'GET_DISCOUNT_ERROR', error.message, 500);
    }
  }

  /**
   * PATCH /api/v1/discounts/:id
   * Update a discount
   */
  async updateDiscount(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;
      const updateData = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const discount = await discountsService.updateDiscount(id, storeId, updateData);

      return ResponseUtil.success(res, discount, 'Discount updated successfully');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      if (error.message.includes('already exists')) {
        return ResponseUtil.error(res, 'DUPLICATE_CODE', error.message, 409);
      }
      if (error.message.includes('must be between') || error.message.includes('must be positive') || error.message.includes('must be before')) {
        return ResponseUtil.error(res, 'VALIDATION_ERROR', error.message, 400);
      }
      return ResponseUtil.error(res, 'UPDATE_DISCOUNT_ERROR', error.message, 500);
    }
  }

  /**
   * DELETE /api/v1/discounts/:id
   * Delete a discount
   */
  async deleteDiscount(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const result = await discountsService.deleteDiscount(id, storeId);

      return ResponseUtil.success(res, result, 'Discount deleted successfully');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'DELETE_DISCOUNT_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/discounts/validate
   * Validate a discount code
   */
  async validateDiscount(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { code, subtotal } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const result = await discountsService.validateDiscount({
        code,
        storeId,
        subtotal
      });

      if (!result.valid) {
        return ResponseUtil.error(res, 'INVALID_DISCOUNT', result.error || 'Invalid discount code', 422);
      }

      return ResponseUtil.success(res, {
        discount: result.discount,
        discountAmount: result.discountAmount
      }, 'Discount is valid');
    } catch (error: any) {
      return ResponseUtil.error(res, 'VALIDATE_DISCOUNT_ERROR', error.message, 500);
    }
  }
}

export const discountsController = new DiscountsController();
