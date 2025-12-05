import { Request, Response, NextFunction } from 'express';
import { ProductService } from './products.service';
import { HTTP_STATUS } from '../../config/constants';
import { ResponseUtil } from '../../utils/response.util';
import { LoggingService } from '../../services/logging.service';

export class ProductController {
  private service: ProductService;

  constructor() {
    this.service = new ProductService();
  }

  /**
   * GET /api/v1/products
   * List all products for a store with pagination and filters
   */
  listProducts = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      const { page, limit, status, categoryId, search } = req.query;

      const result = await this.service.getProducts(
        storeId,
        {
          status: status as any,
          categoryId: categoryId as string,
          search: search as string,
        },
        {
          page: page ? parseInt(page as string, 10) : 1,
          limit: limit ? parseInt(limit as string, 10) : 20,
        }
      );

      return ResponseUtil.success(res, result, 'Products retrieved successfully', HTTP_STATUS.OK);
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/products
   * Create a new product
   */
  createProduct = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      const product = await this.service.createProduct(storeId, req.body);

      // Log critical action: product creation
      await LoggingService.logActivityFromRequest(
        req,
        'CREATE_PRODUCT',
        'product',
        product.id,
        {
          title: product.title,
          status: product.status,
          categoryId: product.categoryId,
        }
      );

      return ResponseUtil.created(res, product, 'Product created successfully');
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/products/:id
   * Get a single product by ID
   */
  getProduct = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      const product = await this.service.getProductById(id, storeId);

      return ResponseUtil.success(res, product, 'Product retrieved successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * PATCH /api/v1/products/:id
   * Update a product
   */
  updateProduct = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      const product = await this.service.updateProduct(id, storeId, req.body);

      // Log critical action: product update
      await LoggingService.logActivityFromRequest(
        req,
        'UPDATE_PRODUCT',
        'product',
        product.id,
        {
          title: product.title,
          status: product.status,
          updatedFields: Object.keys(req.body),
        }
      );

      return ResponseUtil.success(res, product, 'Product updated successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * DELETE /api/v1/products/:id
   * Delete a product
   */
  deleteProduct = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      // Get product details before deletion for logging
      const product = await this.service.getProductById(id, storeId);
      
      await this.service.deleteProduct(id, storeId);

      // Log critical action: product deletion
      await LoggingService.logActivityFromRequest(
        req,
        'DELETE_PRODUCT',
        'product',
        id,
        {
          title: product.title,
          variantCount: product.variants?.length || 0,
        }
      );

      return ResponseUtil.success(res, null, 'Product deleted successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * POST /api/v1/products/:id/variants
   * Create a variant for a product
   */
  createVariant = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      const variant = await this.service.createVariant(id, storeId, req.body);

      return ResponseUtil.created(res, variant, 'Variant created successfully');
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * PATCH /api/v1/products/:id/variants/:variantId
   * Update a variant
   */
  updateVariant = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id, variantId } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      const variant = await this.service.updateVariant(variantId, id, storeId, req.body);

      return ResponseUtil.success(res, variant, 'Variant updated successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * DELETE /api/v1/products/:id/variants/:variantId
   * Delete a variant
   */
  deleteVariant = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id, variantId } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      await this.service.deleteVariant(variantId, id, storeId);

      return ResponseUtil.success(res, null, 'Variant deleted successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      next(error);
    }
  };

  /**
   * POST /api/v1/products/:id/images
   * Upload product image
   */
  uploadImage = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      // Check if file was uploaded
      if (!req.file) {
        return ResponseUtil.error(res, 'FILE_REQUIRED', 'Image file is required', HTTP_STATUS.BAD_REQUEST);
      }

      const { altText } = req.body;

      const image = await this.service.uploadProductImage(
        id,
        storeId,
        req.file.buffer,
        altText
      );

      return ResponseUtil.created(res, image, 'Image uploaded successfully');
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      if (error instanceof Error && error.message.includes('Failed to upload image')) {
        return ResponseUtil.error(res, 'UPLOAD_FAILED', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
      }
      next(error);
    }
  };

  /**
   * DELETE /api/v1/products/:id/images/:imageId
   * Delete product image
   */
  deleteImage = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const storeId = req.tenant?.storeId;
      const { id, imageId } = req.params;
      
      if (!storeId) {
        return ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context not found', HTTP_STATUS.BAD_REQUEST);
      }

      await this.service.deleteProductImage(imageId, id, storeId);

      return ResponseUtil.success(res, null, 'Image deleted successfully', HTTP_STATUS.OK);
    } catch (error) {
      if (error instanceof Error && error.message === 'Product not found') {
        return ResponseUtil.notFound(res, 'Product not found');
      }
      if (error instanceof Error && error.message === 'Image not found') {
        return ResponseUtil.notFound(res, 'Image not found');
      }
      next(error);
    }
  };
}
