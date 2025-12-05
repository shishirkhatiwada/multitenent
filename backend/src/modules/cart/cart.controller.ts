import { Request, Response } from 'express';
import { cartService } from './cart.service';
import { ResponseUtil } from '../../utils/response.util';

class CartController {
  /**
   * GET /api/v1/cart
   * Get current cart
   */
  async getCart(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId; // If authenticated
      const sessionId = req.headers['x-session-id'] as string; // For guest users

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const cart = await cartService.getCart(customerId, sessionId, storeId);

      return ResponseUtil.success(res, cart, 'Cart retrieved successfully');
    } catch (error: any) {
      return ResponseUtil.error(res, 'GET_CART_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/cart/items
   * Add item to cart
   */
  async addToCart(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const sessionId = req.headers['x-session-id'] as string;
      const { variantId, quantity } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId && !sessionId) {
        return ResponseUtil.error(res, 'SESSION_REQUIRED', 'Session ID is required for guest users', 400);
      }

      const cartItem = await cartService.addToCart({
        variantId,
        quantity,
        customerId,
        sessionId,
        storeId
      });

      return ResponseUtil.success(res, cartItem, 'Item added to cart', 201);
    } catch (error: any) {
      if (error.message.includes('Insufficient inventory')) {
        return ResponseUtil.error(res, 'INSUFFICIENT_INVENTORY', error.message, 422);
      }
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'ADD_TO_CART_ERROR', error.message, 500);
    }
  }

  /**
   * PATCH /api/v1/cart/items/:itemId
   * Update cart item quantity
   */
  async updateCartItem(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { itemId } = req.params;
      const { quantity } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const cartItem = await cartService.updateCartItem(itemId, { quantity }, storeId);

      return ResponseUtil.success(res, cartItem, 'Cart item updated');
    } catch (error: any) {
      if (error.message.includes('Insufficient inventory')) {
        return ResponseUtil.error(res, 'INSUFFICIENT_INVENTORY', error.message, 422);
      }
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'UPDATE_CART_ITEM_ERROR', error.message, 500);
    }
  }

  /**
   * DELETE /api/v1/cart/items/:itemId
   * Remove item from cart
   */
  async removeCartItem(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const { itemId } = req.params;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const result = await cartService.removeCartItem(itemId, storeId);

      return ResponseUtil.success(res, result, 'Item removed from cart');
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return ResponseUtil.error(res, 'NOT_FOUND', error.message, 404);
      }
      return ResponseUtil.error(res, 'REMOVE_CART_ITEM_ERROR', error.message, 500);
    }
  }

  /**
   * DELETE /api/v1/cart
   * Clear entire cart
   */
  async clearCart(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const sessionId = req.headers['x-session-id'] as string;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      const result = await cartService.clearCart(customerId, sessionId, storeId);

      return ResponseUtil.success(res, result, 'Cart cleared');
    } catch (error: any) {
      return ResponseUtil.error(res, 'CLEAR_CART_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/cart/checkout
   * Checkout and create order
   */
  async checkout(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const sessionId = req.headers['x-session-id'] as string;
      const { shippingAddress, billingAddress, paymentMethod, discountCode } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId && !sessionId) {
        return ResponseUtil.error(res, 'SESSION_REQUIRED', 'Session ID is required for guest users', 400);
      }

      const order = await cartService.checkout({
        customerId,
        sessionId,
        storeId,
        shippingAddress,
        billingAddress,
        paymentMethod,
        discountCode
      });

      return ResponseUtil.success(res, order, 'Order created successfully', 201);
    } catch (error: any) {
      if (error.message.includes('validation failed')) {
        return ResponseUtil.error(res, 'CHECKOUT_VALIDATION_ERROR', error.message, 422);
      }
      if (error.message.includes('Cart is empty')) {
        return ResponseUtil.error(res, 'EMPTY_CART', error.message, 400);
      }
      return ResponseUtil.error(res, 'CHECKOUT_ERROR', error.message, 500);
    }
  }

  /**
   * POST /api/v1/cart/sync
   * Sync guest cart to customer cart (called after login)
   */
  async syncCart(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      const customerId = req.user?.userId;
      const { sessionId } = req.body;

      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_REQUIRED', 'Store context is required', 400);
      }

      if (!customerId) {
        return ResponseUtil.error(res, 'AUTH_REQUIRED', 'Authentication required', 401);
      }

      if (!sessionId) {
        return ResponseUtil.error(res, 'SESSION_REQUIRED', 'Session ID is required', 400);
      }

      const result = await cartService.syncCart(sessionId, customerId, storeId);

      return ResponseUtil.success(res, result, 'Cart synced successfully');
    } catch (error: any) {
      return ResponseUtil.error(res, 'SYNC_CART_ERROR', error.message, 500);
    }
  }
}

export const cartController = new CartController();
