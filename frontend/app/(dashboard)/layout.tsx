"use client";

import { useState } from "react";
import { AuthGuard } from "@/components/auth";
import { Sidebar, Topbar, MobileSidebar, DashboardChatbot } from "@/components/dashboard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">
        {/* Desktop Sidebar */}
        <Sidebar />

        {/* Mobile Sidebar */}
        <MobileSidebar
          isOpen={isMobileSidebarOpen}
          onClose={() => setIsMobileSidebarOpen(false)}
        />

        {/* Main Content */}
        <div className="lg:pl-64">
          {/* Topbar */}
          <Topbar onMenuClick={() => setIsMobileSidebarOpen(true)} />

          {/* Page Content */}
          <main className="p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>

        {/* Dashboard Chatbot */}
        <DashboardChatbot />
      </div>
    </AuthGuard>
  );
}
