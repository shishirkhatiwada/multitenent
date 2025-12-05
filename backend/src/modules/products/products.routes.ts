import { Router } from 'express';
import { ProductController } from './products.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { uploadSingle } from '../../middleware/upload.middleware';
import {
  createProductSchema,
  updateProductSchema,
  getProductSchema,
  deleteProductSchema,
  listProductsSchema,
  createVariantSchema,
  updateVariantSchema,
  deleteVariantSchema,
} from './products.validation';

const router = Router();
const controller = new ProductController();

// Apply authentication and tenant middleware to all routes
router.use(authenticate);
router.use(tenantMiddleware);

// Product routes
router.get(
  '/',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(listProductsSchema),
  controller.listProducts
);

router.post(
  '/',
  rbac(['STORE_OWNER']),
  validate(createProductSchema),
  controller.createProduct
);

router.get(
  '/:id',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(getProductSchema),
  controller.getProduct
);

router.patch(
  '/:id',
  rbac(['STORE_OWNER']),
  validate(updateProductSchema),
  controller.updateProduct
);

router.delete(
  '/:id',
  rbac(['STORE_OWNER']),
  validate(deleteProductSchema),
  controller.deleteProduct
);

// Variant routes
router.post(
  '/:id/variants',
  rbac(['STORE_OWNER']),
  validate(createVariantSchema),
  controller.createVariant
);

router.patch(
  '/:id/variants/:variantId',
  rbac(['STORE_OWNER']),
  validate(updateVariantSchema),
  controller.updateVariant
);

router.delete(
  '/:id/variants/:variantId',
  rbac(['STORE_OWNER']),
  validate(deleteVariantSchema),
  controller.deleteVariant
);

// Image routes
router.post(
  '/:id/images',
  rbac(['STORE_OWNER']),
  uploadSingle,
  controller.uploadImage
);

router.delete(
  '/:id/images/:imageId',
  rbac(['STORE_OWNER']),
  controller.deleteImage
);

export default router;
