import { Router } from 'express';
import { cartController } from './cart.controller';
import { validate } from '../../middleware/validation.middleware';
import { 
  addToCartSchema, 
  updateCartItemSchema, 
  removeCartItemSchema,
  checkoutSchema 
} from './cart.validation';
import { optionalAuthenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';

const router = Router();

// Apply optional authentication (allows both authenticated and guest users) - must be first
router.use(optionalAuthenticate);

// Apply tenant middleware to all cart routes
router.use(tenantMiddleware);

/**
 * @route   GET /api/v1/cart
 * @desc    Get current cart
 * @access  Public (with optional auth)
 */
router.get('/', cartController.getCart);

/**
 * @route   POST /api/v1/cart/items
 * @desc    Add item to cart
 * @access  Public (with optional auth)
 */
router.post('/items', validate(addToCartSchema), cartController.addToCart);

/**
 * @route   PATCH /api/v1/cart/items/:itemId
 * @desc    Update cart item quantity
 * @access  Public (with optional auth)
 */
router.patch('/items/:itemId', validate(updateCartItemSchema), cartController.updateCartItem);

/**
 * @route   DELETE /api/v1/cart/items/:itemId
 * @desc    Remove item from cart
 * @access  Public (with optional auth)
 */
router.delete('/items/:itemId', validate(removeCartItemSchema), cartController.removeCartItem);

/**
 * @route   DELETE /api/v1/cart
 * @desc    Clear entire cart
 * @access  Public (with optional auth)
 */
router.delete('/', cartController.clearCart);

/**
 * @route   POST /api/v1/cart/checkout
 * @desc    Checkout and create order
 * @access  Public (with optional auth)
 */
router.post('/checkout', validate(checkoutSchema), cartController.checkout);

/**
 * @route   POST /api/v1/cart/sync
 * @desc    Sync guest cart to customer cart
 * @access  Private (requires auth)
 */
router.post('/sync', cartController.syncCart);

export default router;
