# Admin Components

This directory contains components for the Super Admin panel.

## Components

### AdminSidebar
Desktop sidebar navigation for the admin panel with links to:
- Dashboard
- Stores
- Analytics
- Users
- Subscriptions
- Logs

### AdminTopbar
Top navigation bar with:
- Mobile menu toggle
- Page title with admin badge
- Notifications
- User menu with logout

### AdminMobileSidebar
Mobile-responsive sidebar that slides in from the left with the same navigation as the desktop sidebar.

## Usage

These components are used in the admin layout at `app/(admin)/layout.tsx`:

```tsx
import { AdminSidebar, AdminTopbar, AdminMobileSidebar } from "@/components/admin";

export default function AdminLayout({ children }) {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <AdminSidebar />
      <AdminMobileSidebar />
      <AdminTopbar />
      <main>{children}</main>
    </RoleGuard>
  );
}
```

## Access Control

All admin pages are protected by the `RoleGuard` component that only allows users with the `SUPER_ADMIN` role to access them.

## Styling

The admin panel uses a red/gray color scheme to distinguish it from the regular dashboard (which uses blue).
