import { useState, useCallback, useEffect } from "react";
import { wishlistApi } from "@/lib/api";
import type { WishlistItem } from "@/types";

interface UseWishlistOptions {
  autoFetch?: boolean;
}

export function useWishlist(options: UseWishlistOptions = {}) {
  const { autoFetch = true } = options;

  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await wishlistApi.get();
      const wishlistItems = response.data.data;

      setItems(wishlistItems);

      return { success: true, items: wishlistItems };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch wishlist";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const addToWishlist = useCallback(
    async (productId: string) => {
      try {
        setLoading(true);
        setError(null);

        const response = await wishlistApi.add(productId);
        const newItem = response.data.data;

        setItems((prev) => [...prev, newItem]);

        return { success: true, item: newItem };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to add to wishlist";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      try {
        setLoading(true);
        setError(null);

        await wishlistApi.remove(productId);

        setItems((prev) => prev.filter((item) => item.productId !== productId));

        return { success: true };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to remove from wishlist";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const moveToCart = useCallback(
    async (productId: string) => {
      try {
        setLoading(true);
        setError(null);

        await wishlistApi.moveToCart(productId);

        // Remove from wishlist after moving to cart
        setItems((prev) => prev.filter((item) => item.productId !== productId));

        return { success: true };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to move to cart";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const isInWishlist = useCallback(
    (productId: string) => {
      return items.some((item) => item.productId === productId);
    },
    [items]
  );

  // Auto-fetch on mount if enabled
  useEffect(() => {
    if (autoFetch) {
      fetchWishlist();
    }
  }, [autoFetch, fetchWishlist]);

  return {
    items,
    loading,
    error,
    fetchWishlist,
    addToWishlist,
    removeFromWishlist,
    moveToCart,
    isInWishlist,
  };
}
