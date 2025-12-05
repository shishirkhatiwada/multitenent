import { Request } from 'express';

/**
 * Tenant-aware query utilities
 * Provides helper functions for automatic storeId filtering
 */

/**
 * Get storeId from request context
 * Returns null if no tenant context or user is super admin
 */
export const getStoreIdFromRequest = (req: Request): string | null => {
  // Super admin bypass - they can access all stores
  if (req.user?.role === 'SUPER_ADMIN') {
    return null;
  }
  
  // Return storeId from tenant context if available
  return req.tenant?.storeId || null;
};

/**
 * Check if user is super admin
 */
export const isSuperAdmin = (req: Request): boolean => {
  return req.user?.role === 'SUPER_ADMIN';
};

/**
 * Add tenant filter to Prisma where clause
 * Automatically adds storeId filter unless user is super admin
 */
export const addTenantFilter = <T extends Record<string, any>>(
  req: Request,
  where: T = {} as T
): T & { storeId?: string } => {
  const storeId = getStoreIdFromRequest(req);
  
  // If storeId is null (super admin or no tenant), return where clause as-is
  if (!storeId) {
    return where;
  }
  
  // Add storeId filter
  return {
    ...where,
    storeId,
  };
};

/**
 * Ensure tenant context exists
 * Throws error if no tenant context and user is not super admin
 */
export const requireTenantContext = (req: Request): string => {
  if (isSuperAdmin(req)) {
    throw new Error('Super admin must specify storeId explicitly for this operation');
  }
  
  const storeId = req.tenant?.storeId;
  
  if (!storeId) {
    throw new Error('Tenant context is required for this operation');
  }
  
  return storeId;
};

/**
 * Get storeId for create operations
 * Returns storeId from tenant context or throws error
 */
export const getStoreIdForCreate = (req: Request, explicitStoreId?: string): string => {
  // If explicit storeId provided and user is super admin, use it
  if (explicitStoreId && isSuperAdmin(req)) {
    return explicitStoreId;
  }
  
  // Otherwise, require tenant context
  return requireTenantContext(req);
};

/**
 * Create tenant-scoped Prisma query options
 * Automatically adds storeId filter to where clause
 */
export const createTenantQuery = <T extends { where?: any }>(
  req: Request,
  options: T = {} as T
): T => {
  const storeId = getStoreIdFromRequest(req);
  
  // If no storeId (super admin), return options as-is
  if (!storeId) {
    return options;
  }
  
  // Add storeId to where clause
  return {
    ...options,
    where: addTenantFilter(req, options.where),
  };
};

/**
 * Validate that a resource belongs to the current tenant
 * Throws error if resource doesn't belong to tenant (unless super admin)
 */
export const validateTenantOwnership = (
  req: Request,
  resourceStoreId: string
): void => {
  // Super admin can access any resource
  if (isSuperAdmin(req)) {
    return;
  }
  
  const currentStoreId = req.tenant?.storeId;
  
  if (!currentStoreId) {
    throw new Error('Tenant context is required');
  }
  
  if (resourceStoreId !== currentStoreId) {
    throw new Error('Access denied: Resource belongs to a different store');
  }
};

/**
 * Create pagination options with tenant filtering
 */
export interface PaginationOptions {
  page?: number;
  limit?: number;
  orderBy?: any;
}

export const createTenantPaginatedQuery = <T extends { where?: any }>(
  req: Request,
  options: T & PaginationOptions = {} as T & PaginationOptions
) => {
  const { page = 1, limit = 20, orderBy, ...rest } = options;
  
  const skip = (page - 1) * limit;
  
  return {
    ...createTenantQuery(req, rest),
    skip,
    take: limit,
    orderBy: orderBy || { createdAt: 'desc' as const },
  };
};

/**
 * Helper to build tenant-aware findMany query
 */
export const buildTenantFindManyQuery = <T extends Record<string, any>>(
  req: Request,
  where: T = {} as T,
  options: {
    include?: any;
    select?: any;
    orderBy?: any;
    skip?: number;
    take?: number;
  } = {}
) => {
  return {
    where: addTenantFilter(req, where),
    ...options,
  };
};

/**
 * Helper to build tenant-aware findUnique query
 * Note: findUnique requires unique fields, so we validate ownership after fetch
 */
export const buildTenantFindUniqueQuery = <T extends Record<string, any>>(
  where: T,
  options: {
    include?: any;
    select?: any;
  } = {}
) => {
  return {
    where,
    ...options,
  };
};

/**
 * Helper to build tenant-aware create query
 */
export const buildTenantCreateQuery = <T extends Record<string, any>>(
  req: Request,
  data: T,
  explicitStoreId?: string
) => {
  const storeId = getStoreIdForCreate(req, explicitStoreId);
  
  return {
    data: {
      ...data,
      storeId,
    },
  };
};

/**
 * Helper to build tenant-aware update query
 */
export const buildTenantUpdateQuery = <T extends Record<string, any>>(
  req: Request,
  where: T,
  data: any
) => {
  return {
    where: addTenantFilter(req, where),
    data,
  };
};

/**
 * Helper to build tenant-aware delete query
 */
export const buildTenantDeleteQuery = <T extends Record<string, any>>(
  req: Request,
  where: T
) => {
  return {
    where: addTenantFilter(req, where),
  };
};

/**
 * Helper to count tenant-scoped records
 */
export const buildTenantCountQuery = <T extends Record<string, any>>(
  req: Request,
  where: T = {} as T
) => {
  return {
    where: addTenantFilter(req, where),
  };
};

/**
 * Tenant-aware repository base class
 * Can be extended by specific repositories for automatic tenant filtering
 */
export class TenantRepository {
  protected req: Request;
  
  constructor(req: Request) {
    this.req = req;
  }
  
  /**
   * Get storeId for current request
   */
  protected getStoreId(): string | null {
    return getStoreIdFromRequest(this.req);
  }
  
  /**
   * Check if current user is super admin
   */
  protected isSuperAdmin(): boolean {
    return isSuperAdmin(this.req);
  }
  
  /**
   * Add tenant filter to where clause
   */
  protected addTenantFilter<T extends Record<string, any>>(where: T = {} as T): T & { storeId?: string } {
    return addTenantFilter(this.req, where);
  }
  
  /**
   * Validate resource ownership
   */
  protected validateOwnership(resourceStoreId: string): void {
    validateTenantOwnership(this.req, resourceStoreId);
  }
  
  /**
   * Require tenant context
   */
  protected requireTenant(): string {
    return requireTenantContext(this.req);
  }
}

/**
 * Type-safe tenant filter for specific models
 */
export type TenantWhere<T> = T & { storeId?: string };

/**
 * Utility to merge tenant filter with existing where clause
 */
export const mergeTenantWhere = <T extends Record<string, any>>(
  req: Request,
  where: T
): TenantWhere<T> => {
  return addTenantFilter(req, where);
};
