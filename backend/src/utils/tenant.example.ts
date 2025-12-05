/**
 * Example usage of tenant-aware utilities
 * This file demonstrates how to use the tenant middleware and query helpers
 */

import { Request, Response } from 'express';
import { prisma } from '../config/database';
import {
  addTenantFilter,
  buildTenantFindManyQuery,
  buildTenantCreateQuery,
  validateTenantOwnership,
  TenantRepository,
} from './tenant.util';

/**
 * Example 1: Using addTenantFilter for simple queries
 */
export const getProductsExample = async (req: Request, res: Response) => {
  // Automatically adds storeId filter (unless user is super admin)
  const products = await prisma.product.findMany({
    where: addTenantFilter(req, {
      status: 'ACTIVE' as const,
    }),
  });
  
  res.json({ success: true, data: products });
};

/**
 * Example 2: Using buildTenantFindManyQuery helper
 */
export const getOrdersExample = async (req: Request, res: Response) => {
  const { status } = req.query;
  
  const orders = await prisma.order.findMany(
    buildTenantFindManyQuery(
      req,
      { ...(status && { status: status as any }) },
      {
        include: {
          items: true,
          customer: true,
        },
        orderBy: { createdAt: 'desc' },
      }
    )
  );
  
  res.json({ success: true, data: orders });
};

/**
 * Example 3: Using buildTenantCreateQuery for creating resources
 */
export const createProductExample = async (req: Request, res: Response) => {
  const { title, description, status } = req.body;
  
  // Automatically adds storeId from tenant context
  const product = await prisma.product.create(
    buildTenantCreateQuery(req, {
      title,
      description,
      status: status as any,
      slug: title.toLowerCase().replace(/\s+/g, '-'),
    })
  );
  
  res.json({ success: true, data: product });
};

/**
 * Example 4: Validating resource ownership
 */
export const updateProductExample = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, description } = req.body;
  
  // First, fetch the product
  const product = await prisma.product.findUnique({
    where: { id },
  });
  
  if (!product) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Product not found' },
    });
  }
  
  // Validate that the product belongs to the current tenant
  // This will throw an error if user is not super admin and product belongs to different store
  try {
    validateTenantOwnership(req, product.storeId);
  } catch (error) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Access denied' },
    });
  }
  
  // Update the product
  const updatedProduct = await prisma.product.update({
    where: { id },
    data: { title, description },
  });
  
  return res.json({ success: true, data: updatedProduct });
};

/**
 * Example 5: Using TenantRepository base class
 */
export class ProductRepository extends TenantRepository {
  async findAll(filters: { status?: any; categoryId?: string } = {}) {
    return prisma.product.findMany({
      where: this.addTenantFilter(filters),
      include: {
        variants: true,
        images: true,
        category: true,
      },
    });
  }
  
  async findById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        variants: true,
        images: true,
      },
    });
    
    if (!product) {
      return null;
    }
    
    // Validate ownership
    this.validateOwnership(product.storeId);
    
    return product;
  }
  
  async create(data: {
    title: string;
    description?: string;
    status: any;
    categoryId?: string;
  }) {
    const storeId = this.requireTenant();
    
    return prisma.product.create({
      data: {
        ...data,
        storeId,
        slug: data.title.toLowerCase().replace(/\s+/g, '-'),
      },
    });
  }
  
  async update(id: string, data: { title?: string; description?: string }) {
    // First validate ownership
    const product = await this.findById(id);
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    return prisma.product.update({
      where: { id },
      data,
    });
  }
  
  async delete(id: string) {
    // First validate ownership
    const product = await this.findById(id);
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    return prisma.product.delete({
      where: { id },
    });
  }
}

/**
 * Example 6: Using ProductRepository in a controller
 */
export const productControllerExample = {
  async list(req: Request, res: Response) {
    const repository = new ProductRepository(req);
    const products = await repository.findAll({
      status: req.query.status as string,
    });
    
    res.json({ success: true, data: products });
  },
  
  async get(req: Request, res: Response) {
    const repository = new ProductRepository(req);
    
    try {
      const product = await repository.findById(req.params.id);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Product not found' },
        });
      }
      
      return res.json({ success: true, data: product });
    } catch (error) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied' },
      });
    }
  },
  
  async create(req: Request, res: Response) {
    const repository = new ProductRepository(req);
    
    try {
      const product = await repository.create(req.body);
      res.status(201).json({ success: true, data: product });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Failed to create product' },
      });
    }
  },
};
