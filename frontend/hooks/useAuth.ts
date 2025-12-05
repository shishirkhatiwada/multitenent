import { useState, useCallback } from "react";
import { useAuthStore } from "@/stores";
import { authApi } from "@/lib/api";
import type { LoginCredentials, RegisterData } from "@/types";

export function useAuth() {
  const { user, isAuthenticated, login: setLogin, logout: setLogout, setLoading } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (credentials: LoginCredentials) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await authApi.login(credentials);
      const { user, tokens } = response.data.data;
      
      setLogin(user, tokens);
      return { success: true };
    } catch (err: any) {
      const errorMessage = err.message || "Login failed";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLogin, setLoading]);

  const register = useCallback(async (data: RegisterData) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await authApi.register(data);
      const { user, tokens } = response.data.data;
      
      setLogin(user, tokens);
      return { success: true };
    } catch (err: any) {
      const errorMessage = err.message || "Registration failed";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLogin, setLoading]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setLogout();
    }
  }, [setLogout]);

  const forgotPassword = useCallback(async (email: string) => {
    try {
      setLoading(true);
      setError(null);
      
      await authApi.forgotPassword(email);
      return { success: true };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to send reset email";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const resetPassword = useCallback(async (token: string, password: string) => {
    try {
      setLoading(true);
      setError(null);
      
      await authApi.resetPassword(token, password);
      return { success: true };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to reset password";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const refreshUser = useCallback(async () => {
    try {
      const response = await authApi.getMe();
      const user = response.data.data;
      
      useAuthStore.getState().setUser(user);
      return { success: true, user };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  return {
    user,
    isAuthenticated,
    error,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    refreshUser,
  };
}
