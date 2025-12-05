import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../config/constants';

type Role = 'SUPER_ADMIN' | 'STORE_OWNER' | 'CUSTOMER';

/**
 * Role-Based Access Control (RBAC) middleware
 * Checks if the authenticated user has one of the required roles
 * 
 * @param allowedRoles - Array of roles that are allowed to access the route
 * @returns Express middleware function
 * 
 * @example
 * // Allow only SUPER_ADMIN
 * router.get('/admin/stores', authenticate, rbac(['SUPER_ADMIN']), controller.getStores);
 * 
 * @example
 * // Allow SUPER_ADMIN or STORE_OWNER
 * router.post('/products', authenticate, rbac(['SUPER_ADMIN', 'STORE_OWNER']), controller.createProduct);
 */
export const rbac = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Check if user is authenticated
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
      return;
    }

    // Check if user has one of the allowed roles
    const userRole = req.user.role;
    
    if (!allowedRoles.includes(userRole)) {
      res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to access this resource',
          details: {
            requiredRoles: allowedRoles,
            userRole: userRole,
          },
        },
      });
      return;
    }

    // User has required role, proceed
    next();
  };
};

/**
 * Middleware to check if user is a Super Admin
 */
export const requireSuperAdmin = rbac(['SUPER_ADMIN']);

/**
 * Middleware to check if user is a Store Owner or Super Admin
 */
export const requireStoreOwner = rbac(['SUPER_ADMIN', 'STORE_OWNER']);

/**
 * Middleware to check if user is authenticated (any role)
 */
export const requireAuth = rbac(['SUPER_ADMIN', 'STORE_OWNER', 'CUSTOMER']);
