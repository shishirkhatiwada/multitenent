import { Router } from 'express';
import { StorefrontController } from './storefront.controller';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  listStorefrontProductsSchema,
  getStorefrontProductSchema,
  getStorefrontCollectionSchema,
} from './storefront.validation';

const router = Router();
const controller = new StorefrontController();

// Apply tenant middleware to all storefront routes
// Note: No authentication required for storefront - it's public
router.use(tenantMiddleware);

// Product routes
router.get(
  '/products',
  validate(listStorefrontProductsSchema),
  controller.listProducts
);

router.get(
  '/products/:slug',
  validate(getStorefrontProductSchema),
  controller.getProductBySlug
);

// Collection routes
router.get('/collections', controller.listCollections);

router.get(
  '/collections/:slug',
  validate(getStorefrontCollectionSchema),
  controller.getCollectionBySlug
);

// Category routes
router.get('/categories', controller.listCategories);

// Theme routes
router.get('/theme', controller.getTheme);

export default router;
