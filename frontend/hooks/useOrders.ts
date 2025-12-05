import { useState, useCallback, useEffect } from "react";
import { ordersApi } from "@/lib/api";
import type { Order, PaginatedResponse } from "@/types";

interface UseOrdersOptions {
  page?: number;
  limit?: number;
  status?: string;
  autoFetch?: boolean;
}

export function useOrders(options: UseOrdersOptions = {}) {
  const { page = 1, limit = 10, status, autoFetch = true } = options;

  const [orders, setOrders] = useState<Order[]>([]);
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

  const fetchOrders = useCallback(
    async (fetchOptions?: { page?: number; limit?: number; status?: string }) => {
      try {
        setLoading(true);
        setError(null);

        const params = {
          page: fetchOptions?.page ?? page,
          limit: fetchOptions?.limit ?? limit,
          status: fetchOptions?.status ?? status,
        };

        const response = await ordersApi.getAll(params);
        const data = response.data.data as PaginatedResponse<Order>;

        setOrders(data.data);
        setPagination({
          page: data.page,
          limit: data.limit,
          total: data.total,
          hasNext: data.hasNext,
        });

        return { success: true, data: data.data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch orders";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [page, limit, status]
  );

  const getOrder = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await ordersApi.getById(id);
      const order = response.data.data;

      return { success: true, order };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch order";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const createOrder = useCallback(
    async (data: any) => {
      try {
        setLoading(true);
        setError(null);

        const response = await ordersApi.create(data);
        const order = response.data.data;

        // Refresh orders list
        await fetchOrders();

        return { success: true, order };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to create order";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [fetchOrders]
  );

  const updateOrder = useCallback(
    async (id: string, data: any) => {
      try {
        setLoading(true);
        setError(null);

        const response = await ordersApi.update(id, data);
        const order = response.data.data;

        // Update order in local state
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? order : o))
        );

        return { success: true, order };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to update order";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const cancelOrder = useCallback(
    async (id: string, reason?: string) => {
      try {
        setLoading(true);
        setError(null);

        const response = await ordersApi.cancel(id, reason);
        const order = response.data.data;

        // Update order in local state
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? order : o))
        );

        return { success: true, order };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to cancel order";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const refundOrder = useCallback(
    async (id: string, amount: number, reason?: string) => {
      try {
        setLoading(true);
        setError(null);

        const response = await ordersApi.refund(id, amount, reason);
        const order = response.data.data;

        // Update order in local state
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? order : o))
        );

        return { success: true, order };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to refund order";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const shipOrder = useCallback(
    async (id: string, trackingNumber?: string) => {
      try {
        setLoading(true);
        setError(null);

        const response = await ordersApi.ship(id, trackingNumber);
        const order = response.data.data;

        // Update order in local state
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? order : o))
        );

        return { success: true, order };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to ship order";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const deliverOrder = useCallback(
    async (id: string) => {
      try {
        setLoading(true);
        setError(null);

        const response = await ordersApi.deliver(id);
        const order = response.data.data;

        // Update order in local state
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? order : o))
        );

        return { success: true, order };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to deliver order";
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
      fetchOrders();
    }
  }, [autoFetch, fetchOrders]);

  return {
    orders,
    pagination,
    loading,
    error,
    fetchOrders,
    getOrder,
    createOrder,
    updateOrder,
    cancelOrder,
    refundOrder,
    shipOrder,
    deliverOrder,
  };
}
