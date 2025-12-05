import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { HTTP_STATUS } from '../config/constants';

/**
 * Tenant middleware
 * Extracts subdomain, resolves store, and attaches tenant context to request
 */
export const tenantMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 1. Extract subdomain from hostname
    const hostname = req.hostname; // e.g., "shishir.myapp.com" or "localhost"
    
    // For development/testing with localhost, use authenticated user's store
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      // If user is authenticated, use their storeId
      if (req.user?.storeId) {
        const store = await prisma.store.findUnique({
          where: { id: req.user.storeId },
          include: { 
            subscription: true,
            owner: {
              select: {
                id: true,
                email: true,
                role: true,
              }
            }
          },
        });
        
        if (store && store.status === 'ACTIVE') {
          req.tenant = {
            storeId: store.id,
            subdomain: store.subdomain,
            store: store,
          };
        }
      }
      return next();
    }
    
    const parts = hostname.split('.');
    
    // Need at least subdomain.domain.tld (3 parts)
    if (parts.length < 2) {
      return next();
    }
    
    const subdomain = parts[0];
    
    // 2. Skip for main domain, www, or admin routes
    if (
      subdomain === 'www' || 
      subdomain === 'admin' || 
      req.path.startsWith('/api/v1/admin')
    ) {
      return next();
    }
    
    // 3. Lookup store by subdomain
    const store = await prisma.store.findUnique({
      where: { subdomain },
      include: { 
        subscription: true,
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          }
        }
      },
    });
    
    // 4. Handle store not found
    if (!store) {
      res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: {
          code: 'STORE_NOT_FOUND',
          message: 'Store not found',
        },
      });
      return;
    }
    
    // 5. Check store status
    if (store.status === 'SUSPENDED') {
      res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: {
          code: 'STORE_SUSPENDED',
          message: 'This store has been suspended',
        },
      });
      return;
    }
    
    // 6. Attach tenant context to request
    req.tenant = {
      storeId: store.id,
      subdomain: store.subdomain,
      store: store,
    };
    
    next();
  } catch (error) {
    console.error('Tenant middleware error:', error);
    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while processing tenant information',
      },
    });
  }
};

/**
 * Optional tenant middleware
 * Attaches tenant info if subdomain is present, but doesn't require it
 * Useful for routes that can work with or without tenant context
 */
export const optionalTenantMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const hostname = req.hostname;
    
    // Skip for localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return next();
    }
    
    const parts = hostname.split('.');
    if (parts.length < 2) {
      return next();
    }
    
    const subdomain = parts[0];
    
    // Skip for main domain, www, or admin
    if (subdomain === 'www' || subdomain === 'admin') {
      return next();
    }
    
    // Try to lookup store
    const store = await prisma.store.findUnique({
      where: { subdomain },
      include: { 
        subscription: true,
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          }
        }
      },
    });
    
    // If store exists and is active, attach to request
    if (store && store.status === 'ACTIVE') {
      req.tenant = {
        storeId: store.id,
        subdomain: store.subdomain,
        store: store,
      };
    }
    
    next();
  } catch (error) {
    // Silently fail for optional tenant middleware
    next();
  }
};
