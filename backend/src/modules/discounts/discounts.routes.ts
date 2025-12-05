import { Router } from 'express';
import { discountsController } from './discounts.controller';
import { validate } from '../../middleware/validation.middleware';
import { 
  createDiscountSchema,
  updateDiscountSchema,
  getDiscountSchema,
  deleteDiscountSchema,
  validateDiscountSchema,
  getDiscountsSchema
} from './discounts.validation';
import { authenticate } from '../../middleware/auth.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';

const router = Router();

// Apply authentication and tenant middleware to all discount routes (auth must be first)
router.use(authenticate);
router.use(tenantMiddleware);

/**
 * @route   POST /api/v1/discounts/validate
 * @desc    Validate a discount code
 * @access  Public (used during checkout)
 */
router.post(
  '/validate',
  validate(validateDiscountSchema),
  discountsController.validateDiscount
);

/**
 * @route   GET /api/v1/discounts
 * @desc    Get all discounts for a store
 * @access  Private (Store Owner, Super Admin)
 */
router.get(
  '/',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(getDiscountsSchema),
  discountsController.getDiscounts
);

/**
 * @route   POST /api/v1/discounts
 * @desc    Create a new discount
 * @access  Private (Store Owner, Super Admin)
 */
router.post(
  '/',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(createDiscountSchema),
  discountsController.createDiscount
);

/**
 * @route   GET /api/v1/discounts/:id
 * @desc    Get a single discount by ID
 * @access  Private (Store Owner, Super Admin)
 */
router.get(
  '/:id',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(getDiscountSchema),
  discountsController.getDiscountById
);

/**
 * @route   PATCH /api/v1/discounts/:id
 * @desc    Update a discount
 * @access  Private (Store Owner, Super Admin)
 */
router.patch(
  '/:id',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(updateDiscountSchema),
  discountsController.updateDiscount
);

/**
 * @route   DELETE /api/v1/discounts/:id
 * @desc    Delete a discount
 * @access  Private (Store Owner, Super Admin)
 */
router.delete(
  '/:id',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(deleteDiscountSchema),
  discountsController.deleteDiscount
);

export default router;
