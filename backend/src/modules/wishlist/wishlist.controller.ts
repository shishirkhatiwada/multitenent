import { Request, Response } from 'express';
import { wishlistService } from './wishlist.service';
import { ResponseUtil } from '../../utils/response.util';

class WishlistController {
  /**
   * GET /api/v1/wishlist
   * Get customer's wishlist with product details
   */
  async getWishlist(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      const wishlist = await wishlistService.getWishlist(customerId, storeId);

      return ResponseUtil.success(res, wishlist, 'Wishlist retrieved successfully');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'GET_WISHLIST_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/wishlist
   * Add product to wishlist
   */
  async addToWishlist(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const { productId } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      const wishlistItem = await wishlistService.addToWishlist({
        customerId,
        productId,
        storeId,
      });

      return ResponseUtil.success(res, wishlistItem, 'Product added to wishlist', 201);
    } catch (error: any) {
      if (error.message.includes('already in wishlist')) {
        return ResponseUtil.error(res, 'ALREADY_IN_WISHLIST', error.message, 409);
      }
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'ADD_TO_WISHLIST_ERROR', error.message, 500);
    }
  }

  /**
   * DELETE /api/v1/wishlist/:productId
   * Remove product from wishlist
   */
  async removeFromWishlist(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const { productId } = req.params;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      const result = await wishlistService.removeFromWishlist(customerId, productId, storeId);

      return ResponseUtil.success(res, result, 'Product removed from wishlist');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'REMOVE_FROM_WISHLIST_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/wishlist/:productId/move-to-cart
   * Move wishlist item to cart
   */
  async moveToCart(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const { productId } = req.params;
      const { variantId } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      const result = await wishlistService.moveToCart({
        customerId,
        productId,
        storeId,
        variantId,
      });

      return ResponseUtil.success(res, result, 'Product moved to cart');
    } catch (error: any) {
      if (error.message.includes('out of stock')) {
        return ResponseUtil.error(res, 'OUT_OF_STOCK', error.message, 422);
      }
      if (error.message.includes('Insufficient inventory')) {
        return ResponseUtil.error(res, 'INSUFFICIENT_INVENTORY', error.message, 422);
      }
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'MOVE_TO_CART_ERROR', error.message, 500);
    }
  }

  /**
   * GET /api/v1/wishlist/count
   * Get wishlist item count
   */
  async getWishlistCount(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      const count = await wishlistService.getWishlistCount(customerId, storeId);

      return ResponseUtil.success(res, { count }, 'Wishlist count retrieved successfully');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'GET_WISHLIST_COUNT_ERROR', error.message, 500);
    }
  }

  /**
   * GET /api/v1/wishlist/check/:productId
   * Check if product is in wishlist
   */
  async checkInWishlist(req: Request, res: Response) {
    try {
      const customerId = req.user?.userId;
      const { productId } = req.params;

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      const isInWishlist = await wishlistService.isInWishlist(customerId, productId);

      return ResponseUtil.success(res, { isInWishlist }, 'Wishlist check completed');
    } catch (error: any) {
      return ResponseUtil.error(res, 'CHECK_WISHLIST_ERROR', error.message, 500);
    }
  }
}

export const wishlistController = new WishlistController();
