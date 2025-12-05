/**
 * Integration example showing how tenant middleware and utilities work together
 * This demonstrates a complete flow from request to response with tenant isolation
 */

import express, { Request, Response } from 'express';
import { tenantMiddleware } from './tenant.middleware';
import { authenticate } from './auth.middleware';
import { rbac } from './rbac.middleware';
import { addTenantFilter, validateTenantOwnership } from '../utils/tenant.util';
import { prisma } from '../config/database';
import { HTTP_STATUS } from '../config/constants';

const router = express.Router();

/**
 * Example 1: Public storefront endpoint
 * - Requires tenant context (subdomain)
 * - No authentication required
 * - Automatically filters products by storeId
 */
router.get(
  '/storefront/products',
  tenantMiddleware, // Extract tenant from subdomain
  async (req: Request, res: Response) => {
    try {
      // Get products for this store only
      const products = await prisma.product.findMany({
        where: addTenantFilter(req, {
          status: 'ACTIVE' as const, // Only show active products on storefront
        }),
        include: {
          variants: {
            where: {
              inventory: { gt: 0 }, // Only variants with inventory
            },
          },
          images: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error) {
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch products',
        },
      });
    }
  }
);

/**
 * Example 2: Store owner dashboard endpoint
 * - Requires tenant context
 * - Requires authentication
 * - Requires STORE_OWNER role
 * - Automatically filters by storeId
 */
router.get(
  '/products',
  tenantMiddleware, // Extract tenant from subdomain
  authenticate, // Verify JWT token
  rbac(['STORE_OWNER']), // Check role
  async (req: Request, res: Response) => {
    try {
      const { status, search } = req.query;

      // Build where clause with tenant filter
      const where = addTenantFilter(req, {
        ...(status && { status: status as any }),
        ...(search && {
          OR: [
            { title: { contains: search as string, mode: 'insensitive' as const } },
            { description: { contains: search as string, mode: 'insensitive' as const } },
          ],
        }),
      });

      const products = await prisma.product.findMany({
        where,
        include: {
          variants: true,
          images: true,
          category: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error) {
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch products',
        },
      });
    }
  }
);

/**
 * Example 3: Create product endpoint
 * - Requires tenant context
 * - Requires authentication
 * - Automatically adds storeId to new product
 */
router.post(
  '/products',
  tenantMiddleware,
  authenticate,
  rbac(['STORE_OWNER']),
  async (req: Request, res: Response) => {
    try {
      const { title, description, status, categoryId } = req.body;

      // Validate required fields
      if (!title) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Title is required',
          },
        });
      }

      // Create product with automatic storeId from tenant context
      const product = await prisma.product.create({
        data: {
          title,
          description,
          status: (status || 'DRAFT') as any,
          categoryId,
          slug: title.toLowerCase().replace(/\s+/g, '-'),
          storeId: req.tenant!.storeId, // Automatically from tenant context
        },
        include: {
          variants: true,
          images: true,
        },
      });

      return res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: product,
      });
    } catch (error) {
      return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to create product',
        },
      });
    }
  }
);

/**
 * Example 4: Update product endpoint
 * - Requires tenant context
 * - Requires authentication
 * - Validates product belongs to current tenant
 */
router.patch(
  '/products/:id',
  tenantMiddleware,
  authenticate,
  rbac(['STORE_OWNER']),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { title, description, status } = req.body;

      // First, fetch the product
      const existingProduct = await prisma.product.findUnique({
        where: { id },
      });

      if (!existingProduct) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Product not found',
          },
        });
      }

      // Validate ownership - this will throw if product belongs to different store
      try {
        validateTenantOwnership(req, existingProduct.storeId);
      } catch (error) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to update this product',
          },
        });
      }

      // Update the product
      const product = await prisma.product.update({
        where: { id },
        data: {
          ...(title && { title }),
          ...(description && { description }),
          ...(status && { status: status as any }),
        },
        include: {
          variants: true,
          images: true,
        },
      });

      return res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to update product',
        },
      });
    }
  }
);

/**
 * Example 5: Super admin endpoint
 * - No tenant middleware (super admin can access all stores)
 * - Requires authentication
 * - Requires SUPER_ADMIN role
 * - Can query across all stores
 */
router.get(
  '/admin/stores/:storeId/products',
  authenticate,
  rbac(['SUPER_ADMIN']),
  async (req: Request, res: Response) => {
    try {
      const { storeId } = req.params;

      // Super admin can explicitly query any store
      const products = await prisma.product.findMany({
        where: {
          storeId, // Explicitly specified, not from tenant context
        },
        include: {
          variants: true,
          images: true,
          store: {
            select: {
              name: true,
              subdomain: true,
            },
          },
        },
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error) {
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch products',
        },
      });
    }
  }
);

/**
 * Example 6: Cross-store analytics (super admin only)
 * - No tenant middleware
 * - Aggregates data across all stores
 */
router.get(
  '/admin/analytics/platform',
  authenticate,
  rbac(['SUPER_ADMIN']),
  async (_req: Request, res: Response) => {
    try {
      // Get total products across all stores
      const totalProducts = await prisma.product.count();

      // Get products by store
      const productsByStore = await prisma.store.findMany({
        select: {
          id: true,
          name: true,
          subdomain: true,
          _count: {
            select: {
              products: true,
              orders: true,
            },
          },
        },
      });

      // Get total orders
      const totalOrders = await prisma.order.count();

      res.json({
        success: true,
        data: {
          totalProducts,
          totalOrders,
          stores: productsByStore,
        },
      });
    } catch (error) {
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch platform analytics',
        },
      });
    }
  }
);

/**
 * Request Flow Summary:
 * 
 * 1. Store Owner accessing their products:
 *    Request: GET https://mystore.myapp.com/api/v1/products
 *    → tenantMiddleware extracts "mystore" subdomain
 *    → Looks up store in database
 *    → Attaches req.tenant = { storeId: "...", subdomain: "mystore", store: {...} }
 *    → authenticate validates JWT
 *    → rbac checks user is STORE_OWNER
 *    → Controller uses addTenantFilter to automatically filter by storeId
 *    → Returns only products for "mystore"
 * 
 * 2. Customer viewing storefront:
 *    Request: GET https://mystore.myapp.com/api/v1/storefront/products
 *    → tenantMiddleware extracts "mystore" subdomain
 *    → Attaches tenant context
 *    → No authentication required
 *    → Controller filters by storeId and status='ACTIVE'
 *    → Returns only active products for "mystore"
 * 
 * 3. Super Admin viewing all stores:
 *    Request: GET https://admin.myapp.com/api/v1/admin/stores/store123/products
 *    → No tenant middleware (admin subdomain is skipped)
 *    → authenticate validates JWT
 *    → rbac checks user is SUPER_ADMIN
 *    → Controller explicitly queries by storeId parameter
 *    → Returns products for specified store
 * 
 * 4. Tenant Isolation:
 *    - Store A cannot access Store B's data
 *    - All queries automatically filtered by storeId
 *    - Ownership validation prevents cross-tenant access
 *    - Super admin can bypass filters when needed
 */

export default router;
