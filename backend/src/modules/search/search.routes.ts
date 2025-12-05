import { Router } from 'express';
import { SearchController } from './search.controller';
import { validate } from '../../middleware/validation.middleware';
import { searchProductsSchema } from './search.validation';

const router = Router();
const searchController = new SearchController();

/**
 * Search products
 * GET /api/v1/storefront/search
 * Query params: q, query, categoryId, minPrice, maxPrice, inStock, page, limit
 */
router.get('/', validate(searchProductsSchema), searchController.search);

/**
 * Get categories for filtering
 * GET /api/v1/storefront/search/categories
 */
router.get('/categories', searchController.getCategories);

/**
 * Get price range for filtering
 * GET /api/v1/storefront/search/price-range
 */
router.get('/price-range', searchController.getPriceRange);

export default router;
