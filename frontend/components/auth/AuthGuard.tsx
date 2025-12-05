"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/stores";

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * AuthGuard component protects routes that require authentication.
 * Redirects unauthenticated users to the login page.
 * 
 * Usage:
 * <AuthGuard>
 *   <ProtectedContent />
 * </AuthGuard>
 */
export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, tokens } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);
  const [hasHydrated, setHasHydrated] = useState(false);

  // Wait for Zustand to hydrate from localStorage
  useEffect(() => {
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    // Only check auth after hydration is complete
    if (!hasHydrated) return;

    // Check if we have tokens in localStorage as backup
    const checkAuth = () => {
      if (typeof window !== "undefined") {
        const authStorage = localStorage.getItem("auth-storage");
        if (authStorage) {
          try {
            const { state } = JSON.parse(authStorage);
            if (state?.tokens?.accessToken && state?.isAuthenticated) {
              setIsChecking(false);
              return true;
            }
          } catch (error) {
            console.error("Error parsing auth storage:", error);
          }
        }
      }
      return isAuthenticated;
    };

    const isAuth = checkAuth();

    if (!isLoading) {
      if (!isAuth) {
        // Store the intended destination
        const returnUrl = encodeURIComponent(pathname);
        router.push(`/login?returnUrl=${returnUrl}`);
      } else {
        setIsChecking(false);
      }
    }
  }, [isAuthenticated, isLoading, router, pathname, hasHydrated, tokens]);

  // Show loading state while checking authentication or waiting for hydration
  if (!hasHydrated || isLoading || isChecking) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      )
    );
  }

  // Only render children if authenticated
  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
