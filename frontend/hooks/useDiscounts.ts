import { useState, useCallback, useEffect } from "react";
import { discountsApi } from "@/lib/api";
import type { Discount, PaginatedResponse } from "@/types";

interface UseDiscountsOptions {
  page?: number;
  limit?: number;
  autoFetch?: boolean;
}

export function useDiscounts(options: UseDiscountsOptions = {}) {
  const { page = 1, limit = 10, autoFetch = true } = options;

  const [discounts, setDiscounts] = useState<Discount[]>([]);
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

  const fetchDiscounts = useCallback(
    async (fetchOptions?: { page?: number; limit?: number }) => {
      try {
        setLoading(true);
        setError(null);

        const params = {
          page: fetchOptions?.page ?? page,
          limit: fetchOptions?.limit ?? limit,
        };

        const response = await discountsApi.getAll(params);
        const data = response.data.data as PaginatedResponse<Discount>;

        setDiscounts(data.data);
        setPagination({
          page: data.page,
          limit: data.limit,
          total: data.total,
          hasNext: data.hasNext,
        });

        return { success: true, data: data.data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch discounts";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [page, limit]
  );

  const getDiscount = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await discountsApi.getById(id);
      const discount = response.data.data;

      return { success: true, discount };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch discount";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const createDiscount = useCallback(
    async (data: any) => {
      try {
        setLoading(true);
        setError(null);

        const response = await discountsApi.create(data);
        const discount = response.data.data;

        // Refresh discounts list
        await fetchDiscounts();

        return { success: true, discount };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to create discount";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [fetchDiscounts]
  );

  const updateDiscount = useCallback(
    async (id: string, data: any) => {
      try {
        setLoading(true);
        setError(null);

        const response = await discountsApi.update(id, data);
        const discount = response.data.data;

        // Update discount in local state
        setDiscounts((prev) =>
          prev.map((d) => (d.id === id ? discount : d))
        );

        return { success: true, discount };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to update discount";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const deleteDiscount = useCallback(
    async (id: string) => {
      try {
        setLoading(true);
        setError(null);

        await discountsApi.delete(id);

        // Remove discount from local state
        setDiscounts((prev) => prev.filter((d) => d.id !== id));

        return { success: true };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to delete discount";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Auto-fetch on mount if enabled
  useEffect(() => {
    if (autoFetch) {
      fetchDiscounts();
    }
  }, [autoFetch, fetchDiscounts]);

  return {
    discounts,
    pagination,
    loading,
    error,
    fetchDiscounts,
    getDiscount,
    createDiscount,
    updateDiscount,
    deleteDiscount,
  };
}
