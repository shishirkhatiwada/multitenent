import { Prisma, ProductStatus } from '@prisma/client';
import { ProductRepository, ProductFilters, PaginationOptions } from './products.repository';
import { prisma } from '../../config/database';
import { StorageService } from '../../services/storage.service';

export interface CreateProductDto {
  title: string;
  description?: string;
  status?: ProductStatus;
  categoryId?: string;
}

export interface UpdateProductDto {
  title?: string;
  description?: string;
  status?: ProductStatus;
  categoryId?: string;
}

export interface CreateVariantDto {
  title: string;
  price: number;
  compareAtPrice?: number;
  inventory?: number;
  options?: Record<string, string>;
}

export interface UpdateVariantDto {
  title?: string;
  price?: number;
  compareAtPrice?: number;
  inventory?: number;
  options?: Record<string, string>;
}

export class ProductService {
  private repository: ProductRepository;
  private storageService: StorageService;

  constructor() {
    this.repository = new ProductRepository();
    this.storageService = new StorageService();
  }

  /**
   * Generate a URL-friendly slug from a title
   */
  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
  }

  /**
   * Generate a unique slug for a product
   */
  private async generateUniqueSlug(title: string, storeId: string, excludeProductId?: string): Promise<string> {
    let slug = this.generateSlug(title);
    let counter = 1;
    let finalSlug = slug;

    while (await this.repository.slugExists(finalSlug, storeId, excludeProductId)) {
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    return finalSlug;
  }

  /**
   * Generate SKU for a variant
   */
  private async generateSKU(productId: string, options?: Record<string, string>): Promise<string> {
    // Get product to use in SKU
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Create base SKU from product ID (last 8 chars)
    const baseSkuPart = product.id.slice(-8).toUpperCase();
    
    // Add option values to SKU if present
    let optionsPart = '';
    if (options && Object.keys(options).length > 0) {
      optionsPart = Object.values(options)
        .map(v => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3))
        .join('-');
    }

    let sku = optionsPart ? `${baseSkuPart}-${optionsPart}` : baseSkuPart;
    let counter = 1;
    let finalSku = sku;

    // Ensure SKU is unique
    while (await this.repository.skuExists(finalSku)) {
      finalSku = `${sku}-${counter}`;
      counter++;
    }

    return finalSku;
  }

  /**
   * Get all products for a store
   */
  async getProducts(storeId: string, filters: ProductFilters = {}, pagination: PaginationOptions = {}) {
    return this.repository.findAll(storeId, filters, pagination);
  }

  /**
   * Get a single product by ID
   */
  async getProductById(productId: string, storeId: string) {
    const product = await this.repository.findById(productId, storeId);
    
    if (!product) {
      throw new Error('Product not found');
    }

    return product;
  }

  /**
   * Get a product by slug
   */
  async getProductBySlug(slug: string, storeId: string) {
    const product = await this.repository.findBySlug(slug, storeId);
    
    if (!product) {
      throw new Error('Product not found');
    }

    return product;
  }

  /**
   * Create a new product
   */
  async createProduct(storeId: string, data: CreateProductDto) {
    // Generate unique slug
    const slug = await this.generateUniqueSlug(data.title, storeId);

    const productData: Prisma.ProductCreateInput = {
      title: data.title,
      description: data.description,
      slug,
      status: data.status || ProductStatus.DRAFT,
      store: {
        connect: { id: storeId },
      },
      ...(data.categoryId && {
        category: {
          connect: { id: data.categoryId },
        },
      }),
    };

    return this.repository.create(productData);
  }

  /**
   * Update a product
   */
  async updateProduct(productId: string, storeId: string, data: UpdateProductDto) {
    // Check if product exists
    await this.getProductById(productId, storeId);

    const updateData: Prisma.ProductUpdateInput = {};

    if (data.title !== undefined) {
      updateData.title = data.title;
      // Regenerate slug if title changed
      updateData.slug = await this.generateUniqueSlug(data.title, storeId, productId);
    }

    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    if (data.status !== undefined) {
      updateData.status = data.status;
    }

    if (data.categoryId !== undefined) {
      if (data.categoryId) {
        updateData.category = {
          connect: { id: data.categoryId },
        };
      } else {
        updateData.category = {
          disconnect: true,
        };
      }
    }

    return this.repository.update(productId, storeId, updateData);
  }

  /**
   * Delete a product (cascade will handle variants and images)
   */
  async deleteProduct(productId: string, storeId: string) {
    // Check if product exists
    await this.getProductById(productId, storeId);

    // Delete product (cascade will handle variants, images, and wishlists)
    return this.repository.delete(productId, storeId);
  }

  /**
   * Create a variant for a product
   */
  async createVariant(productId: string, storeId: string, data: CreateVariantDto) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    // Generate SKU
    const sku = await this.generateSKU(productId, data.options);

    const variantData: Prisma.ProductVariantCreateInput = {
      title: data.title,
      sku,
      price: data.price,
      compareAtPrice: data.compareAtPrice,
      inventory: data.inventory || 0,
      options: data.options || {},
      product: {
        connect: { id: productId },
      },
    };

    return this.repository.createVariant(productId, storeId, variantData);
  }

  /**
   * Update a variant
   */
  async updateVariant(variantId: string, productId: string, storeId: string, data: UpdateVariantDto) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    const updateData: Prisma.ProductVariantUpdateInput = {};

    if (data.title !== undefined) {
      updateData.title = data.title;
    }

    if (data.price !== undefined) {
      updateData.price = data.price;
    }

    if (data.compareAtPrice !== undefined) {
      updateData.compareAtPrice = data.compareAtPrice;
    }

    if (data.inventory !== undefined) {
      updateData.inventory = data.inventory;
    }

    if (data.options !== undefined) {
      updateData.options = data.options;
    }

    return this.repository.updateVariant(variantId, productId, storeId, updateData);
  }

  /**
   * Delete a variant
   */
  async deleteVariant(variantId: string, productId: string, storeId: string) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    return this.repository.deleteVariant(variantId, productId, storeId);
  }

  /**
   * Add product to collection
   */
  async addToCollection(productId: string, collectionId: string, storeId: string, position: number = 0) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    // Verify collection exists and belongs to store
    const collection = await prisma.collection.findFirst({
      where: {
        id: collectionId,
        storeId,
      },
    });

    if (!collection) {
      throw new Error('Collection not found');
    }

    // Check if already in collection
    const existing = await prisma.productCollection.findUnique({
      where: {
        productId_collectionId: {
          productId,
          collectionId,
        },
      },
    });

    if (existing) {
      throw new Error('Product already in collection');
    }

    return prisma.productCollection.create({
      data: {
        productId,
        collectionId,
        position,
      },
    });
  }

  /**
   * Remove product from collection
   */
  async removeFromCollection(productId: string, collectionId: string, storeId: string) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    return prisma.productCollection.delete({
      where: {
        productId_collectionId: {
          productId,
          collectionId,
        },
      },
    });
  }

  /**
   * Upload product image
   */
  async uploadProductImage(
    productId: string,
    storeId: string,
    file: Buffer,
    altText?: string
  ) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    // Upload image to Cloudinary
    const uploadResult = await this.storageService.uploadImage(
      file,
      `products/${storeId}/${productId}`
    );

    // Get current image count for position
    const imageCount = await prisma.productImage.count({
      where: { productId },
    });

    // Create image record in database
    const image = await prisma.productImage.create({
      data: {
        productId,
        url: uploadResult.secureUrl,
        altText: altText || '',
        position: imageCount,
      },
    });

    return {
      ...image,
      publicId: uploadResult.publicId,
    };
  }

  /**
   * Delete product image
   */
  async deleteProductImage(imageId: string, productId: string, storeId: string) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    // Get image record
    const image = await prisma.productImage.findFirst({
      where: {
        id: imageId,
        productId,
      },
    });

    if (!image) {
      throw new Error('Image not found');
    }

    // Extract public ID from URL
    // Cloudinary URL format: https://res.cloudinary.com/{cloud_name}/image/upload/{public_id}.{format}
    const urlParts = image.url.split('/');
    const uploadIndex = urlParts.indexOf('upload');
    if (uploadIndex !== -1 && uploadIndex < urlParts.length - 1) {
      const publicIdWithFormat = urlParts.slice(uploadIndex + 1).join('/');
      const publicId = publicIdWithFormat.split('.')[0]; // Remove file extension

      // Delete from Cloudinary
      try {
        await this.storageService.deleteImage(publicId);
      } catch (error) {
        console.error('Failed to delete image from Cloudinary:', error);
        // Continue with database deletion even if Cloudinary deletion fails
      }
    }

    // Delete from database
    await prisma.productImage.delete({
      where: { id: imageId },
    });

    return { success: true };
  }

  /**
   * Get all images for a product
   */
  async getProductImages(productId: string, storeId: string) {
    // Verify product exists and belongs to store
    await this.getProductById(productId, storeId);

    return prisma.productImage.findMany({
      where: { productId },
      orderBy: { position: 'asc' },
    });
  }
}
