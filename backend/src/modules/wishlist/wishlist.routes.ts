import { Router } from 'express';
import { wishlistController } from './wishlist.controller';
import { validate } from '../../middleware/validation.middleware';
import { 
  addToWishlistSchema, 
  moveToCartSchema,
  productIdParamSchema 
} from './wishlist.validation';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';

const router = Router();

// Apply authentication - wishlist requires authenticated users (must be first)
router.use(authenticate);

// Apply tenant middleware to all wishlist routes
router.use(tenantMiddleware);

/**
 * @route   GET /api/v1/wishlist
 * @desc    Get customer's wishlist with product details
 * @access  Private
 */
router.get('/', wishlistController.getWishlist);

/**
 * @route   GET /api/v1/wishlist/count
 * @desc    Get wishlist item count
 * @access  Private
 */
router.get('/count', wishlistController.getWishlistCount);

/**
 * @route   GET /api/v1/wishlist/check/:productId
 * @desc    Check if product is in wishlist
 * @access  Private
 */
router.get('/check/:productId', validate(productIdParamSchema), wishlistController.checkInWishlist);

/**
 * @route   POST /api/v1/wishlist
 * @desc    Add product to wishlist
 * @access  Private
 */
router.post('/', validate(addToWishlistSchema), wishlistController.addToWishlist);

/**
 * @route   DELETE /api/v1/wishlist/:productId
 * @desc    Remove product from wishlist
 * @access  Private
 */
router.delete('/:productId', validate(productIdParamSchema), wishlistController.removeFromWishlist);

/**
 * @route   POST /api/v1/wishlist/:productId/move-to-cart
 * @desc    Move wishlist item to cart
 * @access  Private
 */
router.post('/:productId/move-to-cart', validate(productIdParamSchema), validate(moveToCartSchema), wishlistController.moveToCart);

export default router;
