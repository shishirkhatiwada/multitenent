import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from "axios";
import type { ApiResponse, PaginatedResponse } from "@/types";

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage (Zustand persist stores it there)
    if (typeof window !== "undefined") {
      const authStorage = localStorage.getItem("auth-storage");
      if (authStorage) {
        try {
          const { state } = JSON.parse(authStorage);
          const token = state?.tokens?.accessToken;
          
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.error("Error parsing auth storage:", error);
        }
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors and token refresh
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError<ApiResponse>) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // Handle 401 errors (token expired)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Get refresh token
        if (typeof window !== "undefined") {
          const authStorage = localStorage.getItem("auth-storage");
          if (authStorage) {
            const { state } = JSON.parse(authStorage);
            const refreshToken = state?.tokens?.refreshToken;

            if (refreshToken) {
              // Try to refresh token
              const response = await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`,
                { refreshToken }
              );

              const { accessToken, refreshToken: newRefreshToken } = response.data.data;

              // Update tokens in storage
              const updatedState = {
                ...state,
                tokens: {
                  accessToken,
                  refreshToken: newRefreshToken,
                },
              };
              localStorage.setItem(
                "auth-storage",
                JSON.stringify({ state: updatedState, version: 0 })
              );

              // Retry original request with new token
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              }
              return api(originalRequest);
            }
          }
        }
      } catch (refreshError) {
        // Refresh failed, logout user
        if (typeof window !== "undefined") {
          localStorage.removeItem("auth-storage");
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    const errorMessage =
      error.response?.data?.error?.message ||
      error.message ||
      "An unexpected error occurred";

    return Promise.reject({
      message: errorMessage,
      code: error.response?.data?.error?.code,
      status: error.response?.status,
      details: error.response?.data?.error?.details,
    });
  }
);

// API endpoint functions

// Authentication
export const authApi = {
  register: (data: { email: string; password: string; storeName?: string }) =>
    api.post<ApiResponse>("/auth/register", data),
  
  login: (data: { email: string; password: string }) =>
    api.post<ApiResponse>("/auth/login", data),
  
  logout: () =>
    api.post<ApiResponse>("/auth/logout"),
  
  refresh: (refreshToken: string) =>
    api.post<ApiResponse>("/auth/refresh", { refreshToken }),
  
  forgotPassword: (email: string) =>
    api.post<ApiResponse>("/auth/forgot-password", { email }),
  
  resetPassword: (token: string, password: string) =>
    api.post<ApiResponse>("/auth/reset-password", { token, password }),
  
  getMe: () =>
    api.get<ApiResponse>("/auth/me"),
};

// Products
export const productsApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; category?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/products", { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/products/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse>("/products", data),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/products/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse>(`/products/${id}`),
  
  addVariant: (productId: string, data: any) =>
    api.post<ApiResponse>(`/products/${productId}/variants`, data),
  
  updateVariant: (productId: string, variantId: string, data: any) =>
    api.patch<ApiResponse>(`/products/${productId}/variants/${variantId}`, data),
  
  deleteVariant: (productId: string, variantId: string) =>
    api.delete<ApiResponse>(`/products/${productId}/variants/${variantId}`),
  
  uploadImage: (productId: string, formData: FormData) =>
    api.post<ApiResponse>(`/products/${productId}/images`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  
  deleteImage: (productId: string, imageId: string) =>
    api.delete<ApiResponse>(`/products/${productId}/images/${imageId}`),
};

// Orders
export const ordersApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/orders", { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/orders/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse>("/orders", data),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/orders/${id}`, data),
  
  cancel: (id: string, reason?: string) =>
    api.post<ApiResponse>(`/orders/${id}/cancel`, { reason }),
  
  refund: (id: string, amount: number, reason?: string) =>
    api.post<ApiResponse>(`/orders/${id}/refund`, { amount, reason }),
  
  ship: (id: string, trackingNumber?: string) =>
    api.post<ApiResponse>(`/orders/${id}/ship`, { trackingNumber }),
  
  deliver: (id: string) =>
    api.post<ApiResponse>(`/orders/${id}/deliver`),
};

// Customers
export const customersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/customers", { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/customers/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse>("/customers", data),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/customers/${id}`, data),
  
  getOrders: (id: string) =>
    api.get<ApiResponse>(`/customers/${id}/orders`),
  
  addTag: (id: string, tag: string) =>
    api.post<ApiResponse>(`/customers/${id}/tags`, { tag }),
  
  removeTag: (id: string, tag: string) =>
    api.delete<ApiResponse>(`/customers/${id}/tags/${tag}`),
  
  addNote: (id: string, note: string) =>
    api.post<ApiResponse>(`/customers/${id}/notes`, { note }),
};

// Cart
export const cartApi = {
  get: () =>
    api.get<ApiResponse>("/cart"),
  
  addItem: (data: { variantId: string; quantity: number }) =>
    api.post<ApiResponse>("/cart/items", data),
  
  updateItem: (itemId: string, quantity: number) =>
    api.patch<ApiResponse>(`/cart/items/${itemId}`, { quantity }),
  
  removeItem: (itemId: string) =>
    api.delete<ApiResponse>(`/cart/items/${itemId}`),
  
  clear: () =>
    api.delete<ApiResponse>("/cart"),
  
  checkout: (data: any) =>
    api.post<ApiResponse>("/cart/checkout", data),
};

// Discounts
export const discountsApi = {
  getAll: (params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse>>("/discounts", { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/discounts/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse>("/discounts", data),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/discounts/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse>(`/discounts/${id}`),
  
  validate: (code: string, cartTotal: number) =>
    api.post<ApiResponse>("/discounts/validate", { code, cartTotal }),
};

// Analytics
export const analyticsApi = {
  getOverview: (params?: { startDate?: string; endDate?: string }) =>
    api.get<ApiResponse>("/analytics/overview", { params }),
  
  getSales: (params?: { startDate?: string; endDate?: string; groupBy?: string }) =>
    api.get<ApiResponse>("/analytics/sales", { params }),
  
  getOrders: (params?: { startDate?: string; endDate?: string }) =>
    api.get<ApiResponse>("/analytics/orders", { params }),
  
  getTrendingProducts: (params?: { startDate?: string; endDate?: string; limit?: number }) =>
    api.get<ApiResponse>("/analytics/products/trending", { params }),
  
  getRevenue: (params?: { startDate?: string; endDate?: string; groupBy?: string }) =>
    api.get<ApiResponse>("/analytics/revenue", { params }),
  
  trackEvent: (data: { eventType: string; metadata?: any }) =>
    api.post<ApiResponse>("/analytics/events", data),
};

// Themes
export const themesApi = {
  getAll: () =>
    api.get<ApiResponse>("/themes"),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/themes/${id}`),
  
  apply: (id: string) =>
    api.post<ApiResponse>(`/themes/${id}/apply`),
  
  getSettings: () =>
    api.get<ApiResponse>("/themes/settings"),
  
  updateSettings: (data: any) =>
    api.patch<ApiResponse>("/themes/settings", data),
  
  uploadHeroImage: (file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    return api.post<ApiResponse>("/themes/settings/hero-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  
  updateColors: (colors: any) =>
    api.patch<ApiResponse>("/themes/settings/colors", colors),
  
  updateCustomCSS: (css: string) =>
    api.patch<ApiResponse>("/themes/settings/custom-css", { css }),
};

// Wishlist
export const wishlistApi = {
  get: () =>
    api.get<ApiResponse>("/wishlist"),
  
  add: (productId: string) =>
    api.post<ApiResponse>("/wishlist", { productId }),
  
  remove: (productId: string) =>
    api.delete<ApiResponse>(`/wishlist/${productId}`),
  
  moveToCart: (productId: string) =>
    api.post<ApiResponse>(`/wishlist/${productId}/move-to-cart`),
};

// Storefront
export const storefrontApi = {
  getProducts: (params?: { page?: number; limit?: number; category?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/storefront/products", { params }),
  
  getProductBySlug: (slug: string) =>
    api.get<ApiResponse>(`/storefront/products/${slug}`),
  
  getCollections: () =>
    api.get<ApiResponse>("/storefront/collections"),
  
  getCollectionBySlug: (slug: string) =>
    api.get<ApiResponse>(`/storefront/collections/${slug}`),
  
  getCategories: () =>
    api.get<ApiResponse>("/storefront/categories"),
  
  search: (params: { q: string; minPrice?: number; maxPrice?: number; category?: string }) =>
    api.get<ApiResponse>("/storefront/search", { params }),
  
  getTheme: () =>
    api.get<ApiResponse>("/storefront/theme"),
};

// Stores
export const storesApi = {
  create: (data: { name: string; subdomain?: string }) =>
    api.post<ApiResponse>("/stores", data),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/stores/${id}`),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/stores/${id}`, data),
  
  getSettings: (id: string) =>
    api.get<ApiResponse>(`/stores/${id}/settings`),
  
  updateSettings: (id: string, data: any) =>
    api.patch<ApiResponse>(`/stores/${id}/settings`, data),
};

// Subscriptions
export const subscriptionsApi = {
  getPlans: () =>
    api.get<ApiResponse>("/subscriptions/plans"),
  
  subscribe: (tier: string) =>
    api.post<ApiResponse>("/subscriptions/subscribe", { tier }),
  
  upgrade: (tier: string) =>
    api.patch<ApiResponse>("/subscriptions/upgrade", { tier }),
  
  cancel: () =>
    api.post<ApiResponse>("/subscriptions/cancel"),
  
  getCurrent: () =>
    api.get<ApiResponse>("/subscriptions/current"),
  
  getInvoices: () =>
    api.get<ApiResponse>("/subscriptions/invoices"),
};

// Payments
export const paymentsApi = {
  createStripeIntent: (data: { amount: number; orderId: string }) =>
    api.post<ApiResponse>("/payments/stripe/create-intent", data),
  
  initiateKhalti: (data: { amount: number; orderId: string }) =>
    api.post<ApiResponse>("/payments/khalti/initiate", data),
  
  initiateEsewa: (data: { amount: number; orderId: string }) =>
    api.post<ApiResponse>("/payments/esewa/initiate", data),
};

// Categories
export const categoriesApi = {
  getAll: () =>
    api.get<ApiResponse>("/categories"),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/categories/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse>("/categories", data),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/categories/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse>(`/categories/${id}`),
};

// Collections
export const collectionsApi = {
  getAll: () =>
    api.get<ApiResponse>("/collections"),
  
  getById: (id: string) =>
    api.get<ApiResponse>(`/collections/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse>("/collections", data),
  
  update: (id: string, data: any) =>
    api.patch<ApiResponse>(`/collections/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse>(`/collections/${id}`),
  
  addProduct: (id: string, productId: string) =>
    api.post<ApiResponse>(`/collections/${id}/products`, { productId }),
  
  removeProduct: (id: string, productId: string) =>
    api.delete<ApiResponse>(`/collections/${id}/products/${productId}`),
};

// AI
export const aiApi = {
  generateDescription: (data: { title: string; category?: string }) =>
    api.post<ApiResponse>("/ai/generate-description", data),
  
  generateSeoTitle: (data: { title: string; description?: string }) =>
    api.post<ApiResponse>("/ai/generate-seo-title", data),
  
  suggestCategory: (data: { title: string; description?: string }) =>
    api.post<ApiResponse>("/ai/suggest-category", data),
  
  chatbot: (data: { message: string; conversationId?: string }) =>
    api.post<ApiResponse>("/ai/chatbot/message", {
      message: data.message,
      sessionId: data.conversationId || `session-${Date.now()}`,
    }),
};

// Admin (Super Admin only)
export const adminApi = {
  getStores: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/admin/stores", { params }),
  
  getStore: (id: string) =>
    api.get<ApiResponse>(`/admin/stores/${id}`),
  
  suspendStore: (id: string, reason?: string) =>
    api.patch<ApiResponse>(`/admin/stores/${id}/suspend`, { reason }),
  
  activateStore: (id: string) =>
    api.patch<ApiResponse>(`/admin/stores/${id}/activate`),
  
  deleteStore: (id: string) =>
    api.delete<ApiResponse>(`/admin/stores/${id}`),
  
  getAnalytics: (params?: { startDate?: string; endDate?: string }) =>
    api.get<ApiResponse>("/admin/analytics", { params }),
  
  getUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/admin/users", { params }),
  
  getSubscriptions: (params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse>>("/admin/subscriptions", { params }),
  
  approveDomain: (storeId: string, domain: string) =>
    api.post<ApiResponse>(`/admin/stores/${storeId}/approve-domain`, { domain }),
  
  getLogs: (params?: { page?: number; limit?: number; storeId?: string; userId?: string; action?: string }) =>
    api.get<ApiResponse<PaginatedResponse>>("/admin/logs", { params }),
};

export default api;
