import { useState, useCallback } from "react";
import { customersApi } from "@/lib/api";
import type { Customer } from "@/types";

export function useCustomers() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCustomers = useCallback(
    async (params?: { page?: number; limit?: number; search?: string }) => {
      try {
        setLoading(true);
        setError(null);

        const response = await customersApi.getAll(params);

        if (response.data.success && response.data.data) {
          return {
            success: true,
            data: response.data.data.data || [],
            total: response.data.data.total || 0,
            hasNext: response.data.data.hasNext || false,
          };
        }

        return {
          success: false,
          data: [],
          total: 0,
          hasNext: false,
        };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch customers";
        setError(errorMessage);
        return {
          success: false,
          error: errorMessage,
          data: [],
          total: 0,
          hasNext: false,
        };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getCustomerById = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await customersApi.getById(id);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      }

      return {
        success: false,
        data: null,
      };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch customer";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
        data: null,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const createCustomer = useCallback(async (data: Partial<Customer>) => {
    try {
      setLoading(true);
      setError(null);

      const response = await customersApi.create(data);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      }

      return {
        success: false,
        data: null,
      };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to create customer";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
        data: null,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCustomer = useCallback(
    async (id: string, data: Partial<Customer>) => {
      try {
        setLoading(true);
        setError(null);

        const response = await customersApi.update(id, data);

        if (response.data.success) {
          return {
            success: true,
            data: response.data.data,
          };
        }

        return {
          success: false,
          data: null,
        };
      } catch (err: any) {
        const errorMessage = err.message || "Failed to update customer";
        setError(errorMessage);
        return {
          success: false,
          error: errorMessage,
          data: null,
        };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getCustomerOrders = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await customersApi.getOrders(id);

      if (response.data.success && response.data.data) {
        return {
          success: true,
          data: response.data.data.data || [],
          total: response.data.data.total || 0,
        };
      }

      return {
        success: false,
        data: [],
        total: 0,
      };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch customer orders";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
        data: [],
        total: 0,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const addTag = useCallback(async (id: string, tag: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await customersApi.addTag(id, tag);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      }

      return {
        success: false,
        data: null,
      };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to add tag";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
        data: null,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const removeTag = useCallback(async (id: string, tag: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await customersApi.removeTag(id, tag);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      }

      return {
        success: false,
        data: null,
      };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to remove tag";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
        data: null,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const addNote = useCallback(async (id: string, note: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await customersApi.addNote(id, note);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data,
        };
      }

      return {
        success: false,
        data: null,
      };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to add note";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
        data: null,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    getCustomerOrders,
    addTag,
    removeTag,
    addNote,
  };
}
