# Authentication Components

This directory contains reusable authentication components for protecting routes and controlling access based on user roles.

## Components

### AuthGuard

Protects routes that require authentication. Redirects unauthenticated users to the login page.

**Usage:**
```tsx
import { AuthGuard } from "@/components/auth";

export default function ProtectedPage() {
  return (
    <AuthGuard>
      <YourProtectedContent />
    </AuthGuard>
  );
}
```

**Props:**
- `children`: React nodes to render when authenticated
- `fallback` (optional): Custom loading component

**Behavior:**
- Checks authentication status from Zustand store
- Shows loading spinner while checking
- Redirects to `/login` if not authenticated
- Stores intended destination in `returnUrl` query param
- Renders children only when authenticated

### RoleGuard

Restricts access based on user roles. Useful for admin panels or role-specific features.

**Usage:**
```tsx
import { RoleGuard } from "@/components/auth";

export default function AdminPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <AdminContent />
    </RoleGuard>
  );
}
```

**Props:**
- `children`: React nodes to render when user has required role
- `allowedRoles`: Array of roles that can access the content
- `fallback` (optional): Custom component to show when access denied
- `redirectTo` (optional): Path to redirect unauthorized users (default: `/dashboard`)

**Behavior:**
- Checks if user is authenticated first
- Verifies user role against allowed roles
- Shows loading spinner while checking
- Redirects or shows fallback if user lacks required role
- Renders children only when user has appropriate role

## Available Roles

- `SUPER_ADMIN`: Platform administrator with full access
- `STORE_OWNER`: Store owner with access to their store's dashboard
- `CUSTOMER`: Regular customer with access to storefront features

## Examples

### Protecting a Dashboard Route
```tsx
// app/(dashboard)/dashboard/page.tsx
import { AuthGuard } from "@/components/auth";

export default function DashboardPage() {
  return (
    <AuthGuard>
      <div>Dashboard content</div>
    </AuthGuard>
  );
}
```

### Admin-Only Page
```tsx
// app/(dashboard)/admin/page.tsx
import { RoleGuard } from "@/components/auth";

export default function AdminPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div>Admin panel</div>
    </RoleGuard>
  );
}
```

### Store Owner or Admin Access
```tsx
// app/(dashboard)/products/page.tsx
import { RoleGuard } from "@/components/auth";

export default function ProductsPage() {
  return (
    <RoleGuard allowedRoles={["STORE_OWNER", "SUPER_ADMIN"]}>
      <div>Product management</div>
    </RoleGuard>
  );
}
```

### Custom Fallback
```tsx
import { RoleGuard } from "@/components/auth";

export default function PremiumPage() {
  return (
    <RoleGuard 
      allowedRoles={["STORE_OWNER"]}
      fallback={
        <div className="text-center p-8">
          <h2>Upgrade Required</h2>
          <p>This feature is only available to store owners.</p>
        </div>
      }
    >
      <div>Premium content</div>
    </RoleGuard>
  );
}
```

## Requirements Validation

This implementation satisfies:
- **Requirement 1.4**: JWT validation and role-based access control
- **Requirement 1.5**: Super admin universal access with role checking
