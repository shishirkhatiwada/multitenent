import { Router } from 'express';
import { storesController } from './stores.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  createStoreSchema,
  updateStoreSchema,
  updateStoreSettingsSchema,
  storeIdParamSchema,
} from './stores.validation';

const router = Router();

/**
 * POST /api/v1/stores
 * Create a new store
 * Requires authentication
 */
router.post(
  '/',
  authenticate,
  validate(createStoreSchema),
  storesController.createStore.bind(storesController)
);

/**
 * GET /api/v1/stores/:id
 * Get store by ID
 * Requires authentication
 */
router.get(
  '/:id',
  authenticate,
  validate(storeIdParamSchema),
  storesController.getStore.bind(storesController)
);

/**
 * PATCH /api/v1/stores/:id
 * Update store
 * Requires authentication and STORE_OWNER or SUPER_ADMIN role
 */
router.patch(
  '/:id',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(storeIdParamSchema),
  validate(updateStoreSchema),
  storesController.updateStore.bind(storesController)
);

/**
 * GET /api/v1/stores/:id/settings
 * Get store settings
 * Requires authentication
 */
router.get(
  '/:id/settings',
  authenticate,
  validate(storeIdParamSchema),
  storesController.getStoreSettings.bind(storesController)
);

/**
 * PATCH /api/v1/stores/:id/settings
 * Update store settings
 * Requires authentication and STORE_OWNER or SUPER_ADMIN role
 */
router.patch(
  '/:id/settings',
  authenticate,
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(storeIdParamSchema),
  validate(updateStoreSettingsSchema),
  storesController.updateStoreSettings.bind(storesController)
);

export default router;
