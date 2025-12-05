import { useState, useCallback, useEffect } from "react";
import { productsApi } from "@/lib/api";
import type { Product, PaginatedResponse } from "@/types";

interface UseProductsOptions {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  autoFetch?: boolean;
}

export function useProducts(options: UseProductsOptions = {}) {
  const { page = 1, limit = 10, status, category, autoFetch = true } = options;

  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    hasNext: boolean;
  }>({
    page: 1,
    limit: 10,
    total: 0,
    hasNext: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(
    async (fetchOptions?: { page?: number; limit?: number; status?: string; category?: string }) => {
      try {
        setLoading(true);
        setError(null);

        const params = {
          page: fetchOptions?.page ?? page,
          limit: fetchOptions?.limit ?? limit,
          status: fetchOptions?.status ?? status,
          category: fetchOptions?.category ?? category,
        };

        const response = await productsApi.getAll(params);
        const responseData = response.data.data;

        // Handle the response structure: { products: [...], pagination: {...} }
        const productsList = responseData.products || responseData.data || [];
        const paginationData = responseData.pagination || responseData;

        setProducts(productsList);
        setPagination({
          page: paginationData.page || 1,
          limit: paginationData.limit || 10,
          total: paginationData.total || 0,
          hasNext: paginationData.hasNext || false,
        });

        return { success: true, data: data.data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch products";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [page, limit, status, category]
  );

  const getProduct = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await productsApi.getById(id);
      const product = response.data.data;

      return { success: true, product };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch product";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const createProduct = useCallback(async (data: any) => {
    try {
      setLoading(true);
      setError(null);

      const response = await productsApi.create(data);
      const product = response.data.data;

      // Refresh products list
      await fetchProducts();

      return { success: true, product };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to create product";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  const updateProduct = useCallback(
    async (id: string, data: any) => {
      try {
        setLoading(true);
        setError(null);

        const response = await productsApi.update(id, data);
        const product = response.data.data;

        // Update product in local state
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? product : p))
        );

        return { success: true, product };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to update product";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      try {
        setLoading(true);
        setError(null);

        await productsApi.delete(id);

        // Remove product from local state
        setProducts((prev) => prev.filter((p) => p.id !== id));

        return { success: true };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to delete product";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const uploadImage = useCallback(async (productId: string, file: File) => {
    try {
      setLoading(true);
      setError(null);

      const formData = new FormData();
      formData.append("image", file);

      const response = await productsApi.uploadImage(productId, formData);
      const image = response.data.data;

      return { success: true, image };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to upload image";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-fetch on mount if enabled
  useEffect(() => {
    if (autoFetch) {
      fetchProducts();
    }
  }, [autoFetch, fetchProducts]);

  return {
    products,
    pagination,
    loading,
    error,
    fetchProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    uploadImage,
  };
}
