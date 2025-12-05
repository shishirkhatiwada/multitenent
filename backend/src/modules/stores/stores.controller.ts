import { Request, Response, NextFunction } from 'express';
import { storesService } from './stores.service';
import { ResponseUtil } from '../../utils/response.util';

export class StoresController {
  /**
   * Create a new store
   * POST /api/v1/stores
   */
  async createStore(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { name, subdomain } = req.body;
      const ownerId = req.user!.userId; // From auth middleware

      const store = await storesService.createStore({
        name,
        subdomain,
        ownerId,
      });

      return ResponseUtil.created(res, store, 'Store created successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get store by ID
   * GET /api/v1/stores/:id
   */
  async getStore(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;

      const store = await storesService.getStoreById(id);

      if (!store) {
        return ResponseUtil.notFound(res, 'Store not found');
      }

      return ResponseUtil.success(res, store, 'Store retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update store
   * PATCH /api/v1/stores/:id
   */
  async updateStore(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const store = await storesService.updateStore(id, updateData);

      return ResponseUtil.success(res, store, 'Store updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get store settings
   * GET /api/v1/stores/:id/settings
   */
  async getStoreSettings(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;

      const settings = await storesService.getStoreSettings(id);

      return ResponseUtil.success(res, settings, 'Store settings retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update store settings
   * PATCH /api/v1/stores/:id/settings
   */
  async updateStoreSettings(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const settingsData = req.body;

      const settings = await storesService.updateStoreSettings(id, settingsData);

      return ResponseUtil.success(res, settings, 'Store settings updated successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const storesController = new StoresController();
