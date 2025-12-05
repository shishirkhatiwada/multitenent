"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores";
import type { User } from "@/types";

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: User["role"][];
  fallback?: React.ReactNode;
  redirectTo?: string;
}

/**
 * RoleGuard component restricts access based on user roles.
 * Redirects or shows fallback for users without required roles.
 * 
 * Usage:
 * <RoleGuard allowedRoles={["STORE_OWNER", "SUPER_ADMIN"]}>
 *   <AdminContent />
 * </RoleGuard>
 */
export function RoleGuard({
  children,
  allowedRoles,
  fallback,
  redirectTo = "/dashboard",
}: RoleGuardProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      // Check if user is authenticated
      if (!isAuthenticated || !user) {
        router.push("/login");
        return;
      }

      // Check if user has required role
      const userHasAccess = allowedRoles.includes(user.role);
      setHasAccess(userHasAccess);

      if (!userHasAccess && redirectTo) {
        router.push(redirectTo);
      } else {
        setIsChecking(false);
      }
    }
  }, [user, isAuthenticated, isLoading, allowedRoles, redirectTo, router]);

  // Show loading state while checking
  if (isLoading || isChecking) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      )
    );
  }

  // Show fallback or nothing if user doesn't have access
  if (!hasAccess) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Access Denied
            </h1>
            <p className="text-gray-600">
              You don't have permission to access this page.
            </p>
          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
}
