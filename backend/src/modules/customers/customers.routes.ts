import { Router } from 'express';
import { CustomerController } from './customers.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  createCustomerSchema,
  updateCustomerSchema,
  addCustomerTagSchema,
  addCustomerNoteSchema,
  customerFiltersSchema,
} from './customers.validation';

const router = Router();
const customerController = new CustomerController();

// Apply authentication and tenant middleware to all routes
router.use(authenticate);
router.use(tenantMiddleware);

// Apply RBAC middleware - only store owners and admins can manage customers
const ownerOrAdmin = rbac(['STORE_OWNER', 'SUPER_ADMIN']);

/**
 * GET /api/v1/customers
 * Get all customers with filters and pagination
 */
router.get(
  '/',
  ownerOrAdmin,
  validate(customerFiltersSchema),
  customerController.getCustomers
);

/**
 * POST /api/v1/customers
 * Create a new customer
 */
router.post(
  '/',
  ownerOrAdmin,
  validate(createCustomerSchema),
  customerController.createCustomer
);

/**
 * GET /api/v1/customers/:id
 * Get customer by ID
 */
router.get('/:id', ownerOrAdmin, customerController.getCustomerById);

/**
 * PATCH /api/v1/customers/:id
 * Update customer
 */
router.patch(
  '/:id',
  ownerOrAdmin,
  validate(updateCustomerSchema),
  customerController.updateCustomer
);

/**
 * DELETE /api/v1/customers/:id
 * Delete customer
 */
router.delete('/:id', ownerOrAdmin, customerController.deleteCustomer);

/**
 * GET /api/v1/customers/:id/orders
 * Get customer order history
 */
router.get('/:id/orders', ownerOrAdmin, customerController.getCustomerOrders);

/**
 * POST /api/v1/customers/:id/tags
 * Add tag to customer
 */
router.post(
  '/:id/tags',
  ownerOrAdmin,
  validate(addCustomerTagSchema),
  customerController.addCustomerTag
);

/**
 * DELETE /api/v1/customers/:id/tags/:tag
 * Remove tag from customer
 */
router.delete('/:id/tags/:tag', ownerOrAdmin, customerController.removeCustomerTag);

/**
 * POST /api/v1/customers/:id/notes
 * Add note to customer
 */
router.post(
  '/:id/notes',
  ownerOrAdmin,
  validate(addCustomerNoteSchema),
  customerController.addCustomerNote
);

/**
 * GET /api/v1/customers/:id/stats
 * Get customer statistics
 */
router.get('/:id/stats', ownerOrAdmin, customerController.getCustomerStats);

export default router;
