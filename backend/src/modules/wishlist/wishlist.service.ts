import { prisma } from '../../config/database';

export interface AddToWishlistInput {
  customerId: string;
  productId: string;
  storeId: string;
}

export interface MoveToCartInput {
  customerId: string;
  productId: string;
  storeId: string;
  variantId?: string; // Optional: specific variant to add to cart
}

export class WishlistService {
  /**
   * Add product to wishlist
   */
  async addToWishlist(input: AddToWishlistInput) {
    const { customerId, productId, storeId } = input;

    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        storeId,
      },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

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

    // Check if product is already in wishlist
    const existingWishlistItem = await prisma.wishlist.findUnique({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
    });

    if (existingWishlistItem) {
      throw new Error('Product is already in wishlist');
    }

    // Add to wishlist
    const wishlistItem = await prisma.wishlist.create({
      data: {
        customerId,
        productId,
      },
      include: {
        product: {
          include: {
            images: true,
            variants: {
              take: 1,
              orderBy: {
                price: 'asc',
              },
            },
          },
        },
      },
    });

    return wishlistItem;
  }

  /**
   * Get wishlist with product details
   */
  async getWishlist(customerId: string, storeId: string) {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        storeId,
      },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    // Get wishlist items with product details
    const wishlistItems = await prisma.wishlist.findMany({
      where: {
        customerId,
        product: {
          storeId, // Ensure products belong to the correct store
        },
      },
      include: {
        product: {
          include: {
            images: {
              orderBy: {
                position: 'asc',
              },
            },
            variants: {
              orderBy: {
                price: 'asc',
              },
            },
            category: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Enrich with availability information
    const enrichedItems = wishlistItems.map((item) => {
      const inStock = item.product.variants.some((v) => v.inventory > 0);
      const lowestPrice = item.product.variants.length > 0 
        ? item.product.variants[0].price 
        : null;

      return {
        ...item,
        availability: {
          inStock,
          lowestPrice,
        },
      };
    });

    return enrichedItems;
  }

  /**
   * Remove product from wishlist
   */
  async removeFromWishlist(customerId: string, productId: string, storeId: string) {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        storeId,
      },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    // Check if wishlist item exists
    const wishlistItem = await prisma.wishlist.findUnique({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
      include: {
        product: true,
      },
    });

    if (!wishlistItem) {
      throw new Error('Product not found in wishlist');
    }

    // Verify product belongs to the store
    if (wishlistItem.product.storeId !== storeId) {
      throw new Error('Product does not belong to this store');
    }

    // Remove from wishlist
    await prisma.wishlist.delete({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
    });

    return { success: true, message: 'Product removed from wishlist' };
  }

  /**
   * Move wishlist item to cart
   */
  async moveToCart(input: MoveToCartInput) {
    const { customerId, productId, storeId, variantId } = input;

    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        storeId,
      },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    // Check if wishlist item exists
    const wishlistItem = await prisma.wishlist.findUnique({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
      include: {
        product: {
          include: {
            variants: true,
          },
        },
      },
    });

    if (!wishlistItem) {
      throw new Error('Product not found in wishlist');
    }

    // Verify product belongs to the store
    if (wishlistItem.product.storeId !== storeId) {
      throw new Error('Product does not belong to this store');
    }

    // Determine which variant to add to cart
    let selectedVariant;
    if (variantId) {
      selectedVariant = wishlistItem.product.variants.find((v) => v.id === variantId);
      if (!selectedVariant) {
        throw new Error('Variant not found');
      }
    } else {
      // Select first available variant with inventory
      selectedVariant = wishlistItem.product.variants.find((v) => v.inventory > 0);
      if (!selectedVariant) {
        throw new Error('Product is out of stock');
      }
    }

    // Check inventory
    if (selectedVariant.inventory < 1) {
      throw new Error('Selected variant is out of stock');
    }

    // Get or create cart
    const cart = await prisma.cart.upsert({
      where: {
        customerId_storeId: {
          customerId,
          storeId,
        },
      },
      create: {
        customerId,
        storeId,
      },
      update: {},
    });

    // Check if variant already exists in cart
    const existingCartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId: selectedVariant.id,
        },
      },
    });

    if (existingCartItem) {
      // Update quantity
      const newQuantity = existingCartItem.quantity + 1;
      
      if (selectedVariant.inventory < newQuantity) {
        throw new Error('Insufficient inventory');
      }

      await prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      // Create new cart item
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: selectedVariant.id,
          quantity: 1,
        },
      });
    }

    // Remove from wishlist
    await prisma.wishlist.delete({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
    });

    return {
      success: true,
      message: 'Product moved to cart',
      cartItemAdded: {
        variantId: selectedVariant.id,
        quantity: 1,
      },
    };
  }

  /**
   * Handle product deletion cleanup
   * This is called when a product is deleted to remove it from all wishlists
   */
  async cleanupDeletedProduct(productId: string) {
    const deletedCount = await prisma.wishlist.deleteMany({
      where: {
        productId,
      },
    });

    return {
      success: true,
      message: `Product removed from ${deletedCount.count} wishlist(s)`,
      count: deletedCount.count,
    };
  }

  /**
   * Check if product is in customer's wishlist
   */
  async isInWishlist(customerId: string, productId: string): Promise<boolean> {
    const wishlistItem = await prisma.wishlist.findUnique({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
    });

    return !!wishlistItem;
  }

  /**
   * Get wishlist count for a customer
   */
  async getWishlistCount(customerId: string, storeId: string): Promise<number> {
    // Verify customer exists and belongs to store
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        storeId,
      },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const count = await prisma.wishlist.count({
      where: {
        customerId,
        product: {
          storeId,
        },
      },
    });

    return count;
  }
}

export const wishlistService = new WishlistService();
