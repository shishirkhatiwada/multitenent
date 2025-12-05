import { Router } from 'express';
import { themeController } from './themes.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { rbac } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { uploadSingle } from '../../middleware/upload.middleware';
import {
  updateThemeSettingsSchema,
  updateColorsSchema,
  updateCustomCSSSchema
} from './themes.validation';

const router = Router();

/**
 * GET /api/v1/themes
 * Get all available themes
 * Public endpoint - no authentication required
 */
router.get(
  '/',
  themeController.getAllThemes.bind(themeController)
);

/**
 * GET /api/v1/themes/settings
 * Get theme settings for the authenticated store
 * Requires: Authentication, Store Owner role, Tenant context
 * NOTE: Must be before /:id route to avoid matching "settings" as an ID
 */
router.get(
  '/settings',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  themeController.getThemeSettings.bind(themeController)
);

/**
 * GET /api/v1/themes/:id
 * Get a specific theme by ID
 * Public endpoint - no authentication required
 */
router.get(
  '/:id',
  themeController.getThemeById.bind(themeController)
);

/**
 * POST /api/v1/themes/:id/apply
 * Apply a theme to the authenticated store
 * Requires: Authentication, Store Owner role, Tenant context
 */
router.post(
  '/:id/apply',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  themeController.applyTheme.bind(themeController)
);

/**
 * PATCH /api/v1/themes/settings
 * Update theme settings for the authenticated store
 * Requires: Authentication, Store Owner role, Tenant context
 */
router.patch(
  '/settings',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  validate(updateThemeSettingsSchema),
  themeController.updateThemeSettings.bind(themeController)
);

/**
 * POST /api/v1/themes/settings/hero-image
 * Update hero image for the authenticated store
 * Requires: Authentication, Store Owner role, Tenant context
 */
router.post(
  '/settings/hero-image',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  uploadSingle,
  themeController.updateHeroImage.bind(themeController)
);

/**
 * PATCH /api/v1/themes/settings/colors
 * Update theme colors for the authenticated store
 * Requires: Authentication, Store Owner role, Tenant context
 */
router.patch(
  '/settings/colors',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  validate(updateColorsSchema),
  themeController.updateColors.bind(themeController)
);

/**
 * PATCH /api/v1/themes/settings/custom-css
 * Update custom CSS for the authenticated store
 * Requires: Authentication, Store Owner role, Tenant context
 */
router.patch(
  '/settings/custom-css',
  authenticate,
  tenantMiddleware,
  rbac(['STORE_OWNER']),
  validate(updateCustomCSSSchema),
  themeController.updateCustomCSS.bind(themeController)
);

export default router;
