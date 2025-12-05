import { Request, Response, NextFunction } from 'express';
import { CollectionService } from './collections.service';
import { HTTP_STATUS } from '../../config/constants';
import { ResponseUtil } from '../../utils/response.util';

export class CollectionController {
  private service: CollectionService;

  constructor() {
    this.service = new CollectionService();
  }

  /**
   * GET /api/v1/collections
   * List all collections for a store
   */
  listCollections = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const collections = await this.service.getCollections(storeId);

      return ResponseUtil.success(
        res,
        collections,
        'Collections retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/collections
   * Create a new collection
   */
  createCollection = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const collection = await this.service.createCollection(storeId, req.body);

      return ResponseUtil.created(res, collection, 'Collection created successfully');
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/collections/:id
   * Get a single collection by ID
   */
  getCollection = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const collection = await this.service.getCollectionById(id, storeId);

      return ResponseUtil.success(
        res,
        collection,
        'Collection retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'Collection not found') {
        return ResponseUtil.notFound(res, 'Collection not found');
      }
      next(error);
    }
  };

  /**
   * PATCH /api/v1/collections/:id
   * Update a collection
   */
  updateCollection = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const collection = await this.service.updateCollection(id, storeId, req.body);

      return ResponseUtil.success(
        res,
        collection,
        'Collection updated successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'Collection not found') {
        return ResponseUtil.notFound(res, 'Collection not found');
      }
      next(error);
    }
  };

  /**
   * DELETE /api/v1/collections/:id
   * Delete a collection
   */
  deleteCollection = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      await this.service.deleteCollection(id, storeId);

      return ResponseUtil.success(res, null, 'Collection deleted successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Collection not found') {
        return ResponseUtil.notFound(res, 'Collection not found');
      }
      next(error);
    }
  };

  /**
   * POST /api/v1/collections/:id/products
   * Add a product to a collection
   */
  addProduct = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const result = await this.service.addProductToCollection(id, storeId, req.body);

      return ResponseUtil.created(res, result, 'Product added to collection successfully');
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Collection not found') {
          return ResponseUtil.notFound(res, 'Collection not found');
        }
        if (error.message === 'Product not found') {
          return ResponseUtil.notFound(res, 'Product not found');
        }
        if (error.message === 'Product already in collection') {
          return ResponseUtil.error(
            res,
            'PRODUCT_ALREADY_IN_COLLECTION',
            'Product already in collection',
            HTTP_STATUS.BAD_REQUEST
          );
        }
      }
      next(error);
    }
  };

  /**
   * DELETE /api/v1/collections/:id/products/:productId
   * Remove a product from a collection
   */
  removeProduct = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id, productId } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      await this.service.removeProductFromCollection(id, productId, storeId);

      return ResponseUtil.success(
        res,
        null,
        'Product removed from collection successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Collection not found') {
          return ResponseUtil.notFound(res, 'Collection not found');
        }
        if (error.message === 'Product not found') {
          return ResponseUtil.notFound(res, 'Product not found');
        }
        if (error.message === 'Product not in collection') {
          return ResponseUtil.error(
            res,
            'PRODUCT_NOT_IN_COLLECTION',
            'Product not in collection',
            HTTP_STATUS.BAD_REQUEST
          );
        }
      }
      next(error);
    }
  };
}
