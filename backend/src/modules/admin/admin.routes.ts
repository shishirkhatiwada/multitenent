import { Router } from 'express';
import { adminController } from './admin.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { rbac } from '../../middleware/rbac.middleware';

const router = Router();

// All admin routes require authentication and SUPER_ADMIN role
router.use(authenticate);
router.use(rbac(['SUPER_ADMIN']));

/**
 * GET /api/v1/admin/stores
 * Get all stores with metrics
 */
router.get('/stores', adminController.getAllStores.bind(adminController));

/**
 * GET /api/v1/admin/stores/:id
 * Get single store by ID with detailed metrics
 */
router.get('/stores/:id', adminController.getStoreById.bind(adminController));

/**
 * PATCH /api/v1/admin/stores/:id/suspend
 * Suspend a store
 */
router.patch('/stores/:id/suspend', adminController.suspendStore.bind(adminController));

/**
 * PATCH /api/v1/admin/stores/:id/activate
 * Activate a suspended store
 */
router.patch('/stores/:id/activate', adminController.activateStore.bind(adminController));

/**
 * DELETE /api/v1/admin/stores/:id
 * Delete a store
 */
router.delete('/stores/:id', adminController.deleteStore.bind(adminController));

/**
 * GET /api/v1/admin/analytics
 * Get platform-wide analytics
 */
router.get('/analytics', adminController.getPlatformAnalytics.bind(adminController));

/**
 * GET /api/v1/admin/users
 * Get all users with pagination
 */
router.get('/users', adminController.getAllUsers.bind(adminController));

/**
 * GET /api/v1/admin/subscriptions
 * Get all subscriptions with pagination
 */
router.get('/subscriptions', adminController.getAllSubscriptions.bind(adminController));

/**
 * POST /api/v1/admin/stores/:id/approve-domain
 * Approve custom domain for a store
 */
router.post('/stores/:id/approve-domain', adminController.approveDomain.bind(adminController));

/**
 * GET /api/v1/admin/logs
 * Get logs with filtering
 */
router.get('/logs', adminController.getLogs.bind(adminController));

export default router;
