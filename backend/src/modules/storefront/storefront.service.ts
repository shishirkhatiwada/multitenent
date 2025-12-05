import { ProductStatus } from '@prisma/client';
import { prisma } from '../../config/database';

export interface StorefrontProductFilters {
  categoryId?: string;
  collectionId?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export class StorefrontService {
  /**
   * Get all ACTIVE products for storefront
   * Only returns products with status ACTIVE
   */
  async getProducts(
    storeId: string,
    filters: StorefrontProductFilters = {},
    pagination: PaginationOptions = {}
  ) {
    const page = pagination.page || 1;
    const limit = pagination.limit || 20;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      storeId,
      status: ProductStatus.ACTIVE, // Only ACTIVE products for storefront
    };

    // Apply filters
    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.collectionId) {
      where.collections = {
        some: {
          collectionId: filters.collectionId,
        },
      };
    }

    // Price filtering requires checking variants
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.variants = {
        some: {
          ...(filters.minPrice !== undefined && {
            price: { gte: filters.minPrice },
          }),
          ...(filters.maxPrice !== undefined && {
            price: { lte: filters.maxPrice },
          }),
        },
      };
    }

    // In stock filtering
    if (filters.inStock) {
      where.variants = {
        some: {
          inventory: { gt: 0 },
        },
      };
    }

    // Execute query with pagination
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          variants: {
            orderBy: { price: 'asc' },
          },
          images: {
            orderBy: { position: 'asc' },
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
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get a single ACTIVE product by slug for storefront
   */
  async getProductBySlug(slug: string, storeId: string) {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        storeId,
        status: ProductStatus.ACTIVE, // Only ACTIVE products
      },
      include: {
        variants: {
          orderBy: { price: 'asc' },
        },
        images: {
          orderBy: { position: 'asc' },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        collections: {
          include: {
            collection: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    return product;
  }

  /**
   * Get all collections for storefront
   */
  async getCollections(storeId: string) {
    return prisma.collection.findMany({
      where: { storeId },
      include: {
        products: {
          where: {
            product: {
              status: ProductStatus.ACTIVE, // Only include ACTIVE products
            },
          },
          include: {
            product: {
              include: {
                variants: {
                  orderBy: { price: 'asc' },
                  take: 1, // Just get the cheapest variant for preview
                },
                images: {
                  orderBy: { position: 'asc' },
                  take: 1, // Just get the first image for preview
                },
              },
            },
          },
          orderBy: {
            position: 'asc',
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single collection by slug with its ACTIVE products
   */
  async getCollectionBySlug(slug: string, storeId: string) {
    const collection = await prisma.collection.findFirst({
      where: {
        slug,
        storeId,
      },
      include: {
        products: {
          where: {
            product: {
              status: ProductStatus.ACTIVE, // Only ACTIVE products
            },
          },
          include: {
            product: {
              include: {
                variants: {
                  orderBy: { price: 'asc' },
                },
                images: {
                  orderBy: { position: 'asc' },
                },
                category: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                  },
                },
              },
            },
          },
          orderBy: {
            position: 'asc',
          },
        },
      },
    });

    if (!collection) {
      throw new Error('Collection not found');
    }

    return collection;
  }

  /**
   * Get all categories for storefront
   */
  async getCategories(storeId: string) {
    return prisma.category.findMany({
      where: { storeId },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        children: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            products: {
              where: {
                status: ProductStatus.ACTIVE, // Only count ACTIVE products
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Get theme settings for storefront
   */
  async getThemeSettings(storeId: string) {
    const settings = await prisma.themeSettings.findUnique({
      where: { storeId },
      include: {
        store: {
          include: {
            theme: true,
          },
        },
      },
    });

    if (!settings) {
      // Return default theme if no settings exist
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        include: {
          theme: true,
        },
      });

      if (!store) {
        throw new Error('Store not found');
      }

      return {
        theme: store.theme,
        heroImage: null,
        colors: {},
        customCSS: null,
        config: store.theme?.config || {},
      };
    }

    return {
      theme: settings.store.theme,
      heroImage: settings.heroImage,
      colors: settings.colors,
      customCSS: settings.customCSS,
      config: settings.config,
    };
  }
}
