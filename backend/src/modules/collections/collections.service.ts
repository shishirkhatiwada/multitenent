import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';

export interface CreateCollectionDto {
  name: string;
  description?: string;
}

export interface UpdateCollectionDto {
  name?: string;
  description?: string;
}

export interface AddProductToCollectionDto {
  productId: string;
  position?: number;
}

export class CollectionService {
  /**
   * Generate a URL-friendly slug from a name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
  }

  /**
   * Generate a unique slug for a collection
   */
  private async generateUniqueSlug(
    name: string,
    storeId: string,
    excludeCollectionId?: string
  ): Promise<string> {
    let slug = this.generateSlug(name);
    let counter = 1;
    let finalSlug = slug;

    while (true) {
      const existing = await prisma.collection.findFirst({
        where: {
          storeId,
          slug: finalSlug,
          ...(excludeCollectionId && { id: { not: excludeCollectionId } }),
        },
      });

      if (!existing) {
        break;
      }

      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    return finalSlug;
  }

  /**
   * Get all collections for a store
   */
  async getCollections(storeId: string) {
    return prisma.collection.findMany({
      where: { storeId },
      include: {
        products: {
          include: {
            product: {
              include: {
                variants: true,
                images: true,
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
   * Get a single collection by ID
   */
  async getCollectionById(collectionId: string, storeId: string) {
    const collection = await prisma.collection.findFirst({
      where: {
        id: collectionId,
        storeId,
      },
      include: {
        products: {
          include: {
            product: {
              include: {
                variants: true,
                images: true,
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
    });

    if (!collection) {
      throw new Error('Collection not found');
    }

    return collection;
  }

  /**
   * Get a collection by slug
   */
  async getCollectionBySlug(slug: string, storeId: string) {
    const collection = await prisma.collection.findFirst({
      where: {
        slug,
        storeId,
      },
      include: {
        products: {
          include: {
            product: {
              include: {
                variants: true,
                images: true,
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
   * Create a new collection
   */
  async createCollection(storeId: string, data: CreateCollectionDto) {
    // Generate unique slug
    const slug = await this.generateUniqueSlug(data.name, storeId);

    const collectionData: Prisma.CollectionCreateInput = {
      name: data.name,
      slug,
      description: data.description,
      store: {
        connect: { id: storeId },
      },
    };

    return prisma.collection.create({
      data: collectionData,
      include: {
        products: true,
      },
    });
  }

  /**
   * Update a collection
   */
  async updateCollection(collectionId: string, storeId: string, data: UpdateCollectionDto) {
    // Check if collection exists
    await this.getCollectionById(collectionId, storeId);

    const updateData: Prisma.CollectionUpdateInput = {};

    if (data.name !== undefined) {
      updateData.name = data.name;
      // Regenerate slug if name changed
      updateData.slug = await this.generateUniqueSlug(data.name, storeId, collectionId);
    }

    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    return prisma.collection.update({
      where: { id: collectionId },
      data: updateData,
      include: {
        products: {
          include: {
            product: true,
          },
        },
      },
    });
  }

  /**
   * Delete a collection
   */
  async deleteCollection(collectionId: string, storeId: string) {
    // Check if collection exists
    await this.getCollectionById(collectionId, storeId);

    // Delete will cascade to ProductCollection entries
    return prisma.collection.delete({
      where: { id: collectionId },
    });
  }

  /**
   * Add a product to a collection
   */
  async addProductToCollection(
    collectionId: string,
    storeId: string,
    data: AddProductToCollectionDto
  ) {
    // Verify collection exists and belongs to store
    await this.getCollectionById(collectionId, storeId);

    // Verify product exists and belongs to store
    const product = await prisma.product.findFirst({
      where: {
        id: data.productId,
        storeId,
      },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Check if product is already in collection
    const existing = await prisma.productCollection.findUnique({
      where: {
        productId_collectionId: {
          productId: data.productId,
          collectionId,
        },
      },
    });

    if (existing) {
      throw new Error('Product already in collection');
    }

    // If no position specified, add to end
    let position = data.position;
    if (position === undefined) {
      const maxPosition = await prisma.productCollection.findFirst({
        where: { collectionId },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      position = maxPosition ? maxPosition.position + 1 : 0;
    }

    return prisma.productCollection.create({
      data: {
        productId: data.productId,
        collectionId,
        position,
      },
      include: {
        product: {
          include: {
            variants: true,
            images: true,
          },
        },
        collection: true,
      },
    });
  }

  /**
   * Remove a product from a collection
   */
  async removeProductFromCollection(
    collectionId: string,
    productId: string,
    storeId: string
  ) {
    // Verify collection exists and belongs to store
    await this.getCollectionById(collectionId, storeId);

    // Verify product exists and belongs to store
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        storeId,
      },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Check if product is in collection
    const existing = await prisma.productCollection.findUnique({
      where: {
        productId_collectionId: {
          productId,
          collectionId,
        },
      },
    });

    if (!existing) {
      throw new Error('Product not in collection');
    }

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
   * Update product position in collection
   */
  async updateProductPosition(
    collectionId: string,
    productId: string,
    storeId: string,
    position: number
  ) {
    // Verify collection exists and belongs to store
    await this.getCollectionById(collectionId, storeId);

    // Verify product is in collection
    const existing = await prisma.productCollection.findUnique({
      where: {
        productId_collectionId: {
          productId,
          collectionId,
        },
      },
    });

    if (!existing) {
      throw new Error('Product not in collection');
    }

    return prisma.productCollection.update({
      where: {
        productId_collectionId: {
          productId,
          collectionId,
        },
      },
      data: {
        position,
      },
    });
  }
}
