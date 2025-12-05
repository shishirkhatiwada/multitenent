import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product, ProductVariant } from "@/types";

interface CartState {
  items: CartItem[];
  
  // Computed values
  subtotal: number;
  total: number;
  itemCount: number;
  
  // Actions
  addItem: (product: Product, variant: ProductVariant, quantity?: number) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getItem: (variantId: string) => CartItem | undefined;
}

const calculateTotals = (items: CartItem[]) => {
  const subtotal = items.reduce((sum, item) => {
    return sum + item.variant.price * item.quantity;
  }, 0);
  
  return {
    subtotal,
    total: subtotal, // Can add tax, shipping, discounts later
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  };
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      subtotal: 0,
      total: 0,
      itemCount: 0,

      addItem: (product, variant, quantity = 1) => {
        const items = get().items;
        const existingItem = items.find((item) => item.variantId === variant.id);

        let newItems: CartItem[];
        
        if (existingItem) {
          // Update quantity if item already exists
          newItems = items.map((item) =>
            item.variantId === variant.id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        } else {
          // Add new item
          const newItem: CartItem = {
            id: `${variant.id}-${Date.now()}`,
            productId: product.id,
            variantId: variant.id,
            product,
            variant,
            quantity,
          };
          newItems = [...items, newItem];
        }

        const totals = calculateTotals(newItems);
        set({
          items: newItems,
          ...totals,
        });
      },

      removeItem: (itemId) => {
        const items = get().items;
        const newItems = items.filter((item) => item.id !== itemId);
        const totals = calculateTotals(newItems);
        
        set({
          items: newItems,
          ...totals,
        });
      },

      updateQuantity: (itemId, quantity) => {
        const items = get().items;
        
        if (quantity <= 0) {
          // Remove item if quantity is 0 or negative
          get().removeItem(itemId);
          return;
        }

        const newItems = items.map((item) =>
          item.id === itemId ? { ...item, quantity } : item
        );
        
        const totals = calculateTotals(newItems);
        set({
          items: newItems,
          ...totals,
        });
      },

      clearCart: () => {
        set({
          items: [],
          subtotal: 0,
          total: 0,
          itemCount: 0,
        });
      },

      getItem: (variantId) => {
        return get().items.find((item) => item.variantId === variantId);
      },
    }),
    {
      name: "cart-storage",
    }
  )
);
