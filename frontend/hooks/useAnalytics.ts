import { useState, useCallback, useEffect } from "react";
import { analyticsApi } from "@/lib/api";
import type { AnalyticsOverview, SalesData, TrendingProduct } from "@/types";

interface UseAnalyticsOptions {
  startDate?: string;
  endDate?: string;
  autoFetch?: boolean;
}

export function useAnalytics(options: UseAnalyticsOptions = {}) {
  const { startDate, endDate, autoFetch = true } = options;

  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<TrendingProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(
    async (params?: { startDate?: string; endDate?: string }) => {
      try {
        setLoading(true);
        setError(null);

        const response = await analyticsApi.getOverview({
          startDate: params?.startDate ?? startDate,
          endDate: params?.endDate ?? endDate,
        });
        const data = response.data.data;

        setOverview(data);
        return { success: true, data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch analytics overview";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate]
  );

  const fetchSales = useCallback(
    async (params?: { startDate?: string; endDate?: string; groupBy?: string }) => {
      try {
        setLoading(true);
        setError(null);

        const response = await analyticsApi.getSales({
          startDate: params?.startDate ?? startDate,
          endDate: params?.endDate ?? endDate,
          groupBy: params?.groupBy ?? "day",
        });
        const data = response.data.data;

        setSalesData(data);
        return { success: true, data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch sales data";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate]
  );

  const fetchTrendingProducts = useCallback(
    async (params?: { startDate?: string; endDate?: string; limit?: number }) => {
      try {
        setLoading(true);
        setError(null);

        const response = await analyticsApi.getTrendingProducts({
          startDate: params?.startDate ?? startDate,
          endDate: params?.endDate ?? endDate,
          limit: params?.limit ?? 10,
        });
        const data = response.data.data;

        setTrendingProducts(data);
        return { success: true, data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch trending products";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate]
  );

  const fetchRevenue = useCallback(
    async (params?: { startDate?: string; endDate?: string; groupBy?: string }) => {
      try {
        setLoading(true);
        setError(null);

        const response = await analyticsApi.getRevenue({
          startDate: params?.startDate ?? startDate,
          endDate: params?.endDate ?? endDate,
          groupBy: params?.groupBy ?? "day",
        });
        const data = response.data.data;

        return { success: true, data };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch revenue data";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate]
  );

  const trackEvent = useCallback(
    async (eventType: string, metadata?: any) => {
      try {
        await analyticsApi.trackEvent({ eventType, metadata });
        return { success: true };
      } catch (err: any) {
        console.error("Failed to track event:", err);
        return { success: false, error: err.message };
      }
    },
    []
  );

  const fetchAll = useCallback(async () => {
    await Promise.all([
      fetchOverview(),
      fetchSales(),
      fetchTrendingProducts(),
    ]);
  }, [fetchOverview, fetchSales, fetchTrendingProducts]);

  // Auto-fetch on mount if enabled
  useEffect(() => {
    if (autoFetch) {
      fetchAll();
    }
  }, [autoFetch, fetchAll]);

  return {
    overview,
    salesData,
    trendingProducts,
    loading,
    error,
    fetchOverview,
    fetchSales,
    fetchTrendingProducts,
    fetchRevenue,
    trackEvent,
    fetchAll,
  };
}
