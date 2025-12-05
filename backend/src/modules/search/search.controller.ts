import { Request, Response } from 'express';
import { SearchService, SearchFilters, SearchPaginationOptions } from './search.service';

export class SearchController {
  private searchService: SearchService;

  constructor() {
    this.searchService = new SearchService();
  }

  /**
   * Search products endpoint
   * GET /api/v1/storefront/search
   */
  search = async (req: Request, res: Response) => {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      // Extract query parameters
      const {
        q,
        query,
        categoryId,
        minPrice,
        maxPrice,
        inStock,
        page,
        limit,
      } = req.query;

      // Build filters
      const filters: SearchFilters = {
        query: (q || query) as string,
        categoryId: categoryId as string,
        minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
        inStock: inStock === 'true' || inStock === '1',
      };

      // Build pagination options
      const pagination: SearchPaginationOptions = {
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      };

      // Validate pagination
      if (pagination.page && pagination.page < 1) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PAGE',
            message: 'Page must be greater than 0',
          },
        });
      }

      if (pagination.limit && (pagination.limit < 1 || pagination.limit > 100)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_LIMIT',
            message: 'Limit must be between 1 and 100',
          },
        });
      }

      // Validate price range
      if (filters.minPrice !== undefined && filters.minPrice < 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_MIN_PRICE',
            message: 'Minimum price must be greater than or equal to 0',
          },
        });
      }

      if (filters.maxPrice !== undefined && filters.maxPrice < 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_MAX_PRICE',
            message: 'Maximum price must be greater than or equal to 0',
          },
        });
      }

      if (
        filters.minPrice !== undefined &&
        filters.maxPrice !== undefined &&
        filters.minPrice > filters.maxPrice
      ) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PRICE_RANGE',
            message: 'Minimum price must be less than or equal to maximum price',
          },
        });
      }

      // Execute search
      const result = await this.searchService.searchProducts(
        storeId,
        filters,
        pagination
      );

      return res.status(200).json({
        success: true,
        data: result.products,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error('Search error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'SEARCH_ERROR',
          message: 'An error occurred while searching products',
        },
      });
    }
  };

  /**
   * Get categories for filtering
   * GET /api/v1/storefront/search/categories
   */
  getCategories = async (req: Request, res: Response) => {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const categories = await this.searchService.getCategories(storeId);

      return res.status(200).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      console.error('Get categories error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_CATEGORIES_ERROR',
          message: 'An error occurred while fetching categories',
        },
      });
    }
  };

  /**
   * Get price range for filtering
   * GET /api/v1/storefront/search/price-range
   */
  getPriceRange = async (req: Request, res: Response) => {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const priceRange = await this.searchService.getPriceRange(storeId);

      return res.status(200).json({
        success: true,
        data: priceRange,
      });
    } catch (error) {
      console.error('Get price range error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_PRICE_RANGE_ERROR',
          message: 'An error occurred while fetching price range',
        },
      });
    }
  };
}
