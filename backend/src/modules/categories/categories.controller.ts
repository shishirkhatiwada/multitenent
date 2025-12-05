import { Request, Response, NextFunction } from 'express';
import { CategoryService } from './categories.service';
import { HTTP_STATUS } from '../../config/constants';
import { ResponseUtil } from '../../utils/response.util';

export class CategoryController {
  private service: CategoryService;

  constructor() {
    this.service = new CategoryService();
  }

  /**
   * GET /api/v1/categories
   * List all categories for a store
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
   * POST /api/v1/categories
   * Create a new category
   */
  createCategory = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      const category = await this.service.createCategory(storeId, req.body);

      return ResponseUtil.created(res, category, 'Category created successfully');
    } catch (error) {
      if (error instanceof Error && error.message === 'Parent category not found') {
        return ResponseUtil.notFound(res, 'Parent category not found');
      }
      next(error);
    }
  };

  /**
   * GET /api/v1/categories/:id
   * Get a single category by ID
   */
  getCategory = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      const category = await this.service.getCategoryById(id, storeId);

      return ResponseUtil.success(
        res,
        category,
        'Category retrieved successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'Category not found') {
        return ResponseUtil.notFound(res, 'Category not found');
      }
      next(error);
    }
  };

  /**
   * PATCH /api/v1/categories/:id
   * Update a category
   */
  updateCategory = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      const category = await this.service.updateCategory(id, storeId, req.body);

      return ResponseUtil.success(
        res,
        category,
        'Category updated successfully',
        HTTP_STATUS.OK
      );
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Category not found') {
          return ResponseUtil.notFound(res, 'Category not found');
        }
        if (error.message === 'Parent category not found') {
          return ResponseUtil.notFound(res, 'Parent category not found');
        }
        if (error.message === 'Category cannot be its own parent') {
          return ResponseUtil.error(
            res,
            'INVALID_PARENT',
            'Category cannot be its own parent',
            HTTP_STATUS.BAD_REQUEST
          );
        }
        if (error.message === 'Cannot set a descendant as parent') {
          return ResponseUtil.error(
            res,
            'INVALID_PARENT',
            'Cannot set a descendant as parent',
            HTTP_STATUS.BAD_REQUEST
          );
        }
      }
      next(error);
    }
  };

  /**
   * DELETE /api/v1/categories/:id
   * Delete a category
   */
  deleteCategory = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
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

      await this.service.deleteCategory(id, storeId);

      return ResponseUtil.success(res, null, 'Category deleted successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Category not found') {
          return ResponseUtil.notFound(res, 'Category not found');
        }
        if (error.message === 'Cannot delete category with subcategories') {
          return ResponseUtil.error(
            res,
            'CATEGORY_HAS_CHILDREN',
            'Cannot delete category with subcategories',
            HTTP_STATUS.BAD_REQUEST
          );
        }
        if (error.message === 'Cannot delete category with products') {
          return ResponseUtil.error(
            res,
            'CATEGORY_HAS_PRODUCTS',
            'Cannot delete category with products',
            HTTP_STATUS.BAD_REQUEST
          );
        }
      }
      next(error);
    }
  };
}
