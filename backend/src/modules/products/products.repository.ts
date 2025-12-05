import { PrismaClient, ProductStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';

export interface ProductFilters {
  status?: ProductStatus;
  categoryId?: string;
  search?: string;
}

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export class ProductRepository {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = prisma;
  }

  /**
   * Find all products for a store with optional filters and pagination
   */
  async findAll(
    storeId: string,
    filters: ProductFilters = {},
    pagination: PaginationOptions = {}
  ) {
    const { status, categoryId, search } = filters;
    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      storeId,
      ...(status && { status }),
      ...(categoryId && { categoryId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: {
          variants: true,
          images: {
            orderBy: { position: 'asc' },
          },
          category: true,
          collections: {
            include: {
              collection: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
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
   * Find a single product by ID with tenant filtering
   */
  async findById(productId: string, storeId: string) {
    return this.prisma.product.findFirst({
      where: {
        id: productId,
        storeId,
      },
      include: {
        variants: true,
        images: {
          orderBy: { position: 'asc' },
        },
        category: true,
        collections: {
          include: {
            collection: true,
          },
        },
      },
    });
  }

  /**
   * Find a product by slug with tenant filtering
   */
  async findBySlug(slug: string, storeId: string) {
    return this.prisma.product.findFirst({
      where: {
        slug,
        storeId,
      },
      include: {
        variants: true,
        images: {
          orderBy: { position: 'asc' },
        },
        category: true,
        collections: {
          include: {
            collection: true,
          },
        },
      },
    });
  }

  /**
   * Create a new product
   */
  async create(data: Prisma.ProductCreateInput) {
    return this.prisma.product.create({
      data,
      include: {
        variants: true,
        images: true,
        category: true,
      },
    });
  }

  /**
   * Update a product
   */
  async update(productId: string, storeId: string, data: Prisma.ProductUpdateInput) {
    return this.prisma.product.update({
      where: {
        id: productId,
        storeId,
      },
      data,
      include: {
        variants: true,
        images: true,
        category: true,
      },
    });
  }

  /**
   * Delete a product (cascade will handle variants and images)
   */
  async delete(productId: string, storeId: string) {
    return this.prisma.product.delete({
      where: {
        id: productId,
        storeId,
      },
    });
  }

  /**
   * Create a product variant
   */
  async createVariant(productId: string, storeId: string, data: Prisma.ProductVariantCreateInput) {
    // Verify product belongs to store
    const product = await this.findById(productId, storeId);
    if (!product) {
      throw new Error('Product not found');
    }

    return this.prisma.productVariant.create({
      data,
    });
  }

  /**
   * Update a product variant
   */
  async updateVariant(variantId: string, productId: string, storeId: string, data: Prisma.ProductVariantUpdateInput) {
    // Verify product belongs to store
    const product = await this.findById(productId, storeId);
    if (!product) {
      throw new Error('Product not found');
    }

    return this.prisma.productVariant.update({
      where: {
        id: variantId,
      },
      data,
    });
  }

  /**
   * Delete a product variant
   */
  async deleteVariant(variantId: string, productId: string, storeId: string) {
    // Verify product belongs to store
    const product = await this.findById(productId, storeId);
    if (!product) {
      throw new Error('Product not found');
    }

    return this.prisma.productVariant.delete({
      where: {
        id: variantId,
      },
    });
  }

  /**
   * Find a variant by ID
   */
  async findVariantById(variantId: string) {
    return this.prisma.productVariant.findUnique({
      where: {
        id: variantId,
      },
      include: {
        product: true,
      },
    });
  }

  /**
   * Associate an image with a product
   */
  async createImage(productId: string, storeId: string, data: Prisma.ProductImageCreateInput) {
    // Verify product belongs to store
    const product = await this.findById(productId, storeId);
    if (!product) {
      throw new Error('Product not found');
    }

    return this.prisma.productImage.create({
      data,
    });
  }

  /**
   * Delete a product image
   */
  async deleteImage(imageId: string, productId: string, storeId: string) {
    // Verify product belongs to store
    const product = await this.findById(productId, storeId);
    if (!product) {
      throw new Error('Product not found');
    }

    return this.prisma.productImage.delete({
      where: {
        id: imageId,
      },
    });
  }

  /**
   * Check if slug exists for a store
   */
  async slugExists(slug: string, storeId: string, excludeProductId?: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        slug,
        storeId,
        ...(excludeProductId && { id: { not: excludeProductId } }),
      },
    });

    return !!product;
  }

  /**
   * Check if SKU exists
   */
  async skuExists(sku: string, excludeVariantId?: string) {
    const variant = await this.prisma.productVariant.findFirst({
      where: {
        sku,
        ...(excludeVariantId && { id: { not: excludeVariantId } }),
      },
    });

    return !!variant;
  }
}
