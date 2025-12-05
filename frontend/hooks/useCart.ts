import { useCallback } from "react";
import { useCartStore } from "@/stores";
import { cartApi } from "@/lib/api";
import type { Product, ProductVariant } from "@/types";

export function useCart() {
  const {
    items,
    subtotal,
    total,
    itemCount,
    addItem: addItemToStore,
    removeItem: removeItemFromStore,
    updateQuantity: updateQuantityInStore,
    clearCart: clearCartInStore,
    getItem,
  } = useCartStore();

  const addItem = useCallback(
    async (product: Product, variant: ProductVariant, quantity: number = 1) => {
      try {
        // Add to local store immediately for optimistic update
        addItemToStore(product, variant, quantity);

        // Sync with backend if user is authenticated
        try {
          await cartApi.addItem({
            variantId: variant.id,
            quantity,
          });
        } catch (err) {
          console.error("Failed to sync cart with backend:", err);
          // Don't revert local change - cart will sync on next page load
        }

        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [addItemToStore]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      try {
        // Remove from local store immediately
        removeItemFromStore(itemId);

        // Sync with backend
        try {
          await cartApi.removeItem(itemId);
        } catch (err) {
          console.error("Failed to sync cart removal with backend:", err);
        }

        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [removeItemFromStore]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      try {
        // Update local store immediately
        updateQuantityInStore(itemId, quantity);

        // Sync with backend
        try {
          await cartApi.updateItem(itemId, quantity);
        } catch (err) {
          console.error("Failed to sync cart update with backend:", err);
        }

        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [updateQuantityInStore]
  );

  const clearCart = useCallback(async () => {
    try {
      // Clear local store immediately
      clearCartInStore();

      // Sync with backend
      try {
        await cartApi.clear();
      } catch (err) {
        console.error("Failed to sync cart clear with backend:", err);
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [clearCartInStore]);

  const syncCart = useCallback(async () => {
    try {
      const response = await cartApi.get();
      const serverCart = response.data.data;

      // Update local store with server cart
      // This would require implementing a setCart method in the store
      // For now, we'll just return the server cart
      return { success: true, cart: serverCart };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const checkout = useCallback(
    async (data: {
      shippingAddress: any;
      billingAddress: any;
      paymentMethod: string;
      discountCode?: string;
    }) => {
      try {
        const response = await cartApi.checkout(data);
        const order = response.data.data;

        // Clear cart after successful checkout
        clearCartInStore();

        return { success: true, order };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [clearCartInStore]
  );

  return {
    items,
    subtotal,
    total,
    itemCount,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    syncCart,
    checkout,
    getItem,
  };
}
