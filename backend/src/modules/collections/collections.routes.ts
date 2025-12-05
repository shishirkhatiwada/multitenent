import { Router } from 'express';
import { CollectionController } from './collections.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  createCollectionSchema,
  updateCollectionSchema,
  getCollectionSchema,
  deleteCollectionSchema,
  addProductToCollectionSchema,
  removeProductFromCollectionSchema,
} from './collections.validation';

const router = Router();
const controller = new CollectionController();

// Apply authentication and tenant middleware to all routes
router.use(authenticate);
router.use(tenantMiddleware);

// Collection routes
router.get('/', rbac(['STORE_OWNER', 'SUPER_ADMIN']), controller.listCollections);

router.post(
  '/',
  rbac(['STORE_OWNER']),
  validate(createCollectionSchema),
  controller.createCollection
);

router.get(
  '/:id',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(getCollectionSchema),
  controller.getCollection
);

router.patch(
  '/:id',
  rbac(['STORE_OWNER']),
  validate(updateCollectionSchema),
  controller.updateCollection
);

router.delete(
  '/:id',
  rbac(['STORE_OWNER']),
  validate(deleteCollectionSchema),
  controller.deleteCollection
);

// Product association routes
router.post(
  '/:id/products',
  rbac(['STORE_OWNER']),
  validate(addProductToCollectionSchema),
  controller.addProduct
);

router.delete(
  '/:id/products/:productId',
  rbac(['STORE_OWNER']),
  validate(removeProductFromCollectionSchema),
  controller.removeProduct
);

export default router;
