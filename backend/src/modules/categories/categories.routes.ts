import { Router } from 'express';
import { CategoryController } from './categories.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  createCategorySchema,
  updateCategorySchema,
  getCategorySchema,
  deleteCategorySchema,
} from './categories.validation';

const router = Router();
const controller = new CategoryController();

// Apply authentication and tenant middleware to all routes
router.use(authenticate);
router.use(tenantMiddleware);

// Category routes
router.get('/', rbac(['STORE_OWNER', 'SUPER_ADMIN']), controller.listCategories);

router.post(
  '/',
  rbac(['STORE_OWNER']),
  validate(createCategorySchema),
  controller.createCategory
);

router.get(
  '/:id',
  rbac(['STORE_OWNER', 'SUPER_ADMIN']),
  validate(getCategorySchema),
  controller.getCategory
);

router.patch(
  '/:id',
  rbac(['STORE_OWNER']),
  validate(updateCategorySchema),
  controller.updateCategory
);

router.delete(
  '/:id',
  rbac(['STORE_OWNER']),
  validate(deleteCategorySchema),
  controller.deleteCategory
);

export default router;
