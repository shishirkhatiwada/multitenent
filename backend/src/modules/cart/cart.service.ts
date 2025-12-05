import { prisma } from '../../config/database';
import { OrderService } from '../orders/orders.service';

const orderService = new OrderService();

interface AddToCartInput {
  variantId: string;
  quantity: number;
  customerId?: string;
  sessionId?: string;
  storeId: string;
}

interface UpdateCartItemInput {
  quantity: number;
}

interface CheckoutInput {
  customerId?: string;
  sessionId?: string;
  storeId: string;
  shippingAddress: any;
  billingAddress: any;
  paymentMethod: 'STRIPE' | 'KHALTI' | 'ESEWA' | 'COD';
  discountCode?: string;
}

class CartService {
  /**
   * Get or create cart for a customer or session
   */
  async getOrCreateCart(customerId: string | undefined, sessionId: string | undefined, storeId: string) {
    if (!customerId && !sessionId) {
      throw new Error('Either customerId or sessionId is required');
    }

    // Try to find existing cart
    let cart = await prisma.cart.findFirst({
      where: customerId 
        ? { customerId, storeId }
        : { sessionId, storeId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // Create cart if it doesn't exist
    if (!cart) {
      // If customerId is provided, ensure customer exists
      if (customerId) {
        const customerExists = await prisma.customer.findUnique({
          where: { id: customerId }
        });
        
        // If customer doesn't exist, use sessionId instead
        if (!customerExists) {
          cart = await prisma.cart.create({
            data: {
              sessionId: sessionId || `session-${Date.now()}`,
              storeId
            },
            include: {
              items: {
                include: {
                  variant: {
                    include: {
                      product: {
                        include: {
                          images: true
                        }
                      }
                    }
                  }
                }
              }
            }
          });
        } else {
          cart = await prisma.cart.create({
            data: {
              customerId,
              storeId
            },
            include: {
              items: {
                include: {
                  variant: {
                    include: {
                      product: {
                        include: {
                          images: true
                        }
                      }
                    }
                  }
                }
              }
            }
          });
        }
      } else {
        cart = await prisma.cart.create({
          data: {
            sessionId,
            storeId
          },
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: {
                      include: {
                        images: true
                      }
                    }
                  }
                }
              }
            }
          }
        });
      }
    }

    return cart;
  }

  /**
   * Add item to cart with inventory check
   */
  async addToCart(input: AddToCartInput) {
    const { variantId, quantity, customerId, sessionId, storeId } = input;

    // Validate inventory availability
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: true
      }
    });

    if (!variant) {
      throw new Error('Product variant not found');
    }

    // Check if product belongs to the store
    if (variant.product.storeId !== storeId) {
      throw new Error('Product does not belong to this store');
    }

    if (variant.inventory < quantity) {
      throw new Error(`Insufficient inventory. Only ${variant.inventory} items available`);
    }

    // Get or create cart
    const cart = await this.getOrCreateCart(customerId, sessionId, storeId);

    // Check if item already exists in cart
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId
        }
      }
    });

    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantity + quantity;
      
      if (variant.inventory < newQuantity) {
        throw new Error(`Insufficient inventory. Only ${variant.inventory} items available`);
      }

      const updatedItem = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
        include: {
          variant: {
            include: {
              product: {
                include: {
                  images: true
                }
              }
            }
          }
        }
      });

      return updatedItem;
    }

    // Create new cart item
    const cartItem = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        variantId,
        quantity
      },
      include: {
        variant: {
          include: {
            product: {
              include: {
                images: true
              }
            }
          }
        }
      }
    });

    return cartItem;
  }

  /**
   * Get cart with all items
   */
  async getCart(customerId: string | undefined, sessionId: string | undefined, storeId: string) {
    const cart = await this.getOrCreateCart(customerId, sessionId, storeId);
    
    // Calculate totals
    let subtotal = 0;
    for (const item of cart.items) {
      subtotal += Number(item.variant.price) * item.quantity;
    }

    return {
      ...cart,
      subtotal,
      itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0)
    };
  }

  /**
   * Update cart item quantity
   */
  async updateCartItem(itemId: string, input: UpdateCartItemInput, storeId: string) {
    const { quantity } = input;

    if (quantity < 1) {
      throw new Error('Quantity must be at least 1');
    }

    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: true,
        variant: true
      }
    });

    if (!cartItem) {
      throw new Error('Cart item not found');
    }

    // Verify cart belongs to the store
    if (cartItem.cart.storeId !== storeId) {
      throw new Error('Cart item does not belong to this store');
    }

    // Check inventory
    if (cartItem.variant.inventory < quantity) {
      throw new Error(`Insufficient inventory. Only ${cartItem.variant.inventory} items available`);
    }

    const updatedItem = await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
      include: {
        variant: {
          include: {
            product: {
              include: {
                images: true
              }
            }
          }
        }
      }
    });

    return updatedItem;
  }

  /**
   * Remove item from cart
   */
  async removeCartItem(itemId: string, storeId: string) {
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: true
      }
    });

    if (!cartItem) {
      throw new Error('Cart item not found');
    }

    // Verify cart belongs to the store
    if (cartItem.cart.storeId !== storeId) {
      throw new Error('Cart item does not belong to this store');
    }

    await prisma.cartItem.delete({
      where: { id: itemId }
    });

    return { success: true, message: 'Item removed from cart' };
  }

  /**
   * Clear entire cart
   */
  async clearCart(customerId: string | undefined, sessionId: string | undefined, storeId: string) {
    const cart = await prisma.cart.findFirst({
      where: customerId 
        ? { customerId, storeId }
        : { sessionId, storeId }
    });

    if (!cart) {
      return { success: true, message: 'Cart is already empty' };
    }

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id }
    });

    return { success: true, message: 'Cart cleared' };
  }

  /**
   * Validate checkout - check inventory for all items
   */
  async validateCheckout(customerId: string | undefined, sessionId: string | undefined, storeId: string) {
    const cart = await this.getCart(customerId, sessionId, storeId);

    if (cart.items.length === 0) {
      throw new Error('Cart is empty');
    }

    const errors: string[] = [];

    for (const item of cart.items) {
      if (item.variant.inventory < item.quantity) {
        errors.push(
          `${item.variant.product.title} (${item.variant.title}): Only ${item.variant.inventory} available, but ${item.quantity} requested`
        );
      }

      // Check if product is active
      if (item.variant.product.status !== 'ACTIVE') {
        errors.push(
          `${item.variant.product.title} is no longer available`
        );
      }
    }

    if (errors.length > 0) {
      throw new Error(`Checkout validation failed:\n${errors.join('\n')}`);
    }

    return { valid: true, cart };
  }

  /**
   * Checkout - create order from cart
   */
  async checkout(input: CheckoutInput) {
    const { customerId, sessionId, storeId, shippingAddress, billingAddress, paymentMethod, discountCode } = input;

    // Validate checkout
    const { cart } = await this.validateCheckout(customerId, sessionId, storeId);

    // Calculate totals
    let subtotal = 0;
    const orderItems: Array<{ variantId: string; quantity: number; price: number }> = [];

    for (const item of cart.items) {
      const itemTotal = Number(item.variant.price) * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        variantId: item.variant.id,
        quantity: item.quantity,
        price: Number(item.variant.price)
      });
    }

    // Note: Discount validation and calculation will be handled by the order service
    const shipping = 0; // TODO: Calculate shipping
    const tax = 0; // TODO: Calculate tax

    // Create order
    const order = await orderService.createOrder(storeId, {
      customerId,
      paymentMethod,
      shippingAddress,
      billingAddress,
      items: orderItems,
      shipping,
      tax,
      discountCode
    });

    // Clear cart after successful order
    await this.clearCart(customerId, sessionId, storeId);

    return order;
  }

  /**
   * Sync guest cart to customer cart when user logs in
   */
  async syncCart(sessionId: string, customerId: string, storeId: string) {
    // Find guest cart
    const guestCart = await prisma.cart.findFirst({
      where: { sessionId, storeId },
      include: {
        items: true
      }
    });

    if (!guestCart || guestCart.items.length === 0) {
      return { success: true, message: 'No guest cart to sync' };
    }

    // Get or create customer cart
    const customerCart = await this.getOrCreateCart(customerId, undefined, storeId);

    // Merge items
    for (const guestItem of guestCart.items) {
      const existingItem = await prisma.cartItem.findUnique({
        where: {
          cartId_variantId: {
            cartId: customerCart.id,
            variantId: guestItem.variantId
          }
        }
      });

      if (existingItem) {
        // Update quantity
        await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: existingItem.quantity + guestItem.quantity }
        });
      } else {
        // Create new item
        await prisma.cartItem.create({
          data: {
            cartId: customerCart.id,
            variantId: guestItem.variantId,
            quantity: guestItem.quantity
          }
        });
      }
    }

    // Delete guest cart
    await prisma.cart.delete({
      where: { id: guestCart.id }
    });

    return { success: true, message: 'Cart synced successfully' };
  }
}

export const cartService = new CartService();
