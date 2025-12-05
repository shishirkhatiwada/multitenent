import { Request, Response, NextFunction } from 'express';
import { StorefrontService } from './storefront.service';
import { HTTP_STATUS } from '../../config/constants';
import { ResponseUtil } from '../../utils/response.util';

export class StorefrontController {
  private service: StorefrontService;

  constructor() {
    this.service = new StorefrontService();
  }

  /**
   * GET /api/v1/storefront/products
   * List all ACTIVE products for storefront with pagination and filters
   */
  listProducts = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      const {
        page,
        limit,
        categoryId,
        collectionId,
        search,
        minPrice,
        maxPrice,
        inStock,
      } = req.query;

      const result = await this.service.getProducts(
        storeId,
        {
          categoryId: categoryId as string,
          collectionId: collectionId as string,
          search: search as string,
          minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
          maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
          inStock: inStock === 'true',
        },
        {
          page: page ? parseInt(page as string, 10) : 1,
          limit: limit ? parseInt(limit as string, 10) : 20,
        }
      );

      return ResponseUtil.success(
        res,
        result,
        'Products retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/storefront/products/:slug
   * Get a single ACTIVE product by slug for storefront
   */
  getProductBySlug = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { slug } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const product = await this.service.getProductBySlug(slug, storeId);

      return ResponseUtil.success(
        res,
        product,
        'Product retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * GET /api/v1/storefront/collections
   * List all collections for storefront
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
   * GET /api/v1/storefront/collections/:slug
   * Get a single collection by slug with its ACTIVE products
   */
  getCollectionBySlug = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { slug } = req.params;

      if (!storeId) {
        return ResponseUtil.error(
          res,
          'STORE_CONTEXT_MISSING',
          'Store context not found',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const collection = await this.service.getCollectionBySlug(slug, storeId);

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
   * GET /api/v1/storefront/categories
   * List all categories for storefront
   */
  listCategories = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      const categories = await this.service.getCategories(storeId);

      return ResponseUtil.success(
        res,
        categories,
        'Categories retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/storefront/theme
   * Get theme settings for storefront
   */
  getTheme = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      const themeSettings = await this.service.getThemeSettings(storeId);

      return ResponseUtil.success(
        res,
        themeSettings,
        'Theme settings retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'Store not found') {
        return ResponseUtil.notFound(res, 'Store not found');
      }
      next(error);
    }
  };
}
