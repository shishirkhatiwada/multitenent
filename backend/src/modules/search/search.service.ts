import { Prisma, ProductStatus } from '@prisma/client';
import { prisma } from '../../config/database';

export interface SearchFilters {
  query?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}

export interface SearchPaginationOptions {
  page?: number;
  limit?: number;
}

export interface SearchResult {
  products: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export class SearchService {
  /**
   * Search products with filters
   * Implements Requirements 18.1, 18.2, 18.3, 18.4, 18.5
   */
  async searchProducts(
    storeId: string,
    filters: SearchFilters = {},
    pagination: SearchPaginationOptions = {}
  ): Promise<SearchResult> {
    const { query, categoryId, minPrice, maxPrice, inStock } = filters;
    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    // Build where clause with tenant scoping (Requirement 18.5)
    const where: Prisma.ProductWhereInput = {
      storeId, // Ensure tenant-scoped search results
      status: ProductStatus.ACTIVE, // Only show active products in storefront
    };

    // Text search by title, description, or category (Requirement 18.1)
    if (query && query.trim()) {
      where.OR = [
        { title: { contains: query.trim(), mode: 'insensitive' } },
        { description: { contains: query.trim(), mode: 'insensitive' } },
        {
          category: {
            name: { contains: query.trim(), mode: 'insensitive' },
          },
        },
      ];
    }

    // Category filtering (Requirement 18.3)
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Price range filtering (Requirement 18.2)
    // Check if any variant falls within the price range
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceConditions: Prisma.ProductVariantWhereInput = {};
      
      if (minPrice !== undefined && maxPrice !== undefined) {
        priceConditions.price = {
          gte: minPrice,
          lte: maxPrice,
        };
      } else if (minPrice !== undefined) {
        priceConditions.price = {
          gte: minPrice,
        };
      } else if (maxPrice !== undefined) {
        priceConditions.price = {
          lte: maxPrice,
        };
      }

      where.variants = {
        some: priceConditions,
      };
    }

    // Availability filtering (Requirement 18.4)
    // Only show products with at least one variant having inventory > 0
    if (inStock === true) {
      where.variants = {
        some: {
          inventory: {
            gt: 0,
          },
          ...(where.variants?.some as any), // Merge with existing variant conditions
        },
      };
    }

    // Execute search query with pagination
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          variants: {
            orderBy: {
              price: 'asc',
            },
          },
          images: {
            orderBy: {
              position: 'asc',
            },
            take: 1, // Only get first image for search results
          },
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.product.count({ where }),
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get available categories for a store
   */
  async getCategories(storeId: string) {
    return prisma.category.findMany({
      where: {
        storeId,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  /**
   * Get price range for products in a store
   */
  async getPriceRange(storeId: string) {
    const result = await prisma.productVariant.aggregate({
      where: {
        product: {
          storeId,
          status: ProductStatus.ACTIVE,
        },
      },
      _min: {
        price: true,
      },
      _max: {
        price: true,
      },
    });

    return {
      minPrice: result._min.price || 0,
      maxPrice: result._max.price || 0,
    };
  }
}
