import { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service';
import { ResponseUtil } from '../../utils/response.util';
import { StoreStatus, SubscriptionTier } from '@prisma/client';

export class AdminController {
  /**
   * GET /api/v1/admin/stores
   * Get all stores with metrics
   */
  async getAllStores(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { status, tier, search, page, limit } = req.query;

      const filters: any = {};

      if (status) {
        filters.status = status as StoreStatus;
      }

      if (tier) {
        filters.tier = tier as SubscriptionTier;
      }

      if (search) {
        filters.search = search as string;
      }

      if (page) {
        filters.page = parseInt(page as string, 10);
      }

      if (limit) {
        filters.limit = parseInt(limit as string, 10);
      }

      const result = await adminService.getAllStores(filters);

      return ResponseUtil.success(res, result, 'Stores retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/admin/stores/:id
   * Get single store by ID with detailed metrics
   */
  async getStoreById(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;

      const store = await adminService.getStoreById(id);

      return ResponseUtil.success(res, store, 'Store retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/admin/stores/:id/suspend
   * Suspend a store
   */
  async suspendStore(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const adminId = req.user!.userId;

      await adminService.suspendStore(id, adminId, reason);

      return ResponseUtil.success(res, null, 'Store suspended successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/admin/stores/:id/activate
   * Activate a suspended store
   */
  async activateStore(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const adminId = req.user!.userId;

      await adminService.activateStore(id, adminId, reason);

      return ResponseUtil.success(res, null, 'Store activated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/admin/stores/:id
   * Delete a store
   */
  async deleteStore(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const adminId = req.user!.userId;

      await adminService.deleteStore(id, adminId, reason);

      return ResponseUtil.success(res, null, 'Store deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/admin/analytics
   * Get platform-wide analytics
   */
  async getPlatformAnalytics(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const analytics = await adminService.getPlatformAnalytics();

      return ResponseUtil.success(res, analytics, 'Platform analytics retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/admin/users
   * Get all users with pagination
   */
  async getAllUsers(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { page, limit } = req.query;

      const pageNum = page ? parseInt(page as string, 10) : 1;
      const limitNum = limit ? parseInt(limit as string, 10) : 20;

      const result = await adminService.getAllUsers(pageNum, limitNum);

      return ResponseUtil.success(res, result, 'Users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/admin/subscriptions
   * Get all subscriptions with pagination
   */
  async getAllSubscriptions(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const { page, limit } = req.query;

      const pageNum = page ? parseInt(page as string, 10) : 1;
      const limitNum = limit ? parseInt(limit as string, 10) : 20;

      const result = await adminService.getAllSubscriptions(pageNum, limitNum);

      return ResponseUtil.success(res, result, 'Subscriptions retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/admin/stores/:id/approve-domain
   * Approve custom domain for a store
   */
  async approveDomain(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const { customDomain } = req.body;
      const adminId = req.user!.userId;

      await adminService.approveDomain(id, customDomain, adminId);

      return ResponseUtil.success(res, null, 'Domain approved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/admin/logs
   * Get logs with filtering
   */
  async getLogs(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { type, storeId, userId, action, startDate, endDate, page, limit } = req.query;

      const filters: any = {};

      if (type) {
        filters.type = type as 'activity' | 'admin' | 'error';
      }

      if (storeId) {
        filters.storeId = storeId as string;
      }

      if (userId) {
        filters.userId = userId as string;
      }

      if (action) {
        filters.action = action as string;
      }

      if (startDate) {
        filters.startDate = new Date(startDate as string);
      }

      if (endDate) {
        filters.endDate = new Date(endDate as string);
      }

      if (page) {
        filters.page = parseInt(page as string, 10);
      }

      if (limit) {
        filters.limit = parseInt(limit as string, 10);
      }

      const result = await adminService.getLogs(filters);

      return ResponseUtil.success(res, result, 'Logs retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
