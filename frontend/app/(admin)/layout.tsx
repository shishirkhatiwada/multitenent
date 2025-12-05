"use client";

import { useState } from "react";
import { RoleGuard } from "@/components/auth";
import { AdminSidebar, AdminTopbar, AdminMobileSidebar } from "@/components/admin";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="min-h-screen bg-gray-50">
        {/* Desktop Sidebar */}
        <AdminSidebar />

        {/* Mobile Sidebar */}
        <AdminMobileSidebar
          isOpen={isMobileSidebarOpen}
          onClose={() => setIsMobileSidebarOpen(false)}
        />

        {/* Main Content */}
        <div className="lg:pl-64">
          {/* Topbar */}
          <AdminTopbar onMenuClick={() => setIsMobileSidebarOpen(true)} />

          {/* Page Content */}
          <main className="p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
