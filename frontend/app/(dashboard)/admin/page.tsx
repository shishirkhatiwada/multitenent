"use client";

import { RoleGuard } from "@/components/auth";
import { useAuthStore } from "@/stores";

export default function AdminPage() {
  const { user } = useAuthStore();

  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Super Admin Panel
          </h1>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600">
              Welcome to the admin panel, {user?.email}!
            </p>
            <p className="text-sm text-gray-500 mt-2">
              This page is only accessible to Super Admins.
            </p>
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
