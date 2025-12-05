import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';

export interface CreateCategoryDto {
  name: string;
  description?: string;
  parentId?: string;
}

export interface UpdateCategoryDto {
  name?: string;
  description?: string;
  parentId?: string | null;
}

export class CategoryService {
  /**
   * Generate a URL-friendly slug from a name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
  }

  /**
   * Generate a unique slug for a category
   */
  private async generateUniqueSlug(
    name: string,
    storeId: string,
    excludeCategoryId?: string
  ): Promise<string> {
    let slug = this.generateSlug(name);
    let counter = 1;
    let finalSlug = slug;

    while (true) {
      const existing = await prisma.category.findFirst({
        where: {
          storeId,
          slug: finalSlug,
          ...(excludeCategoryId && { id: { not: excludeCategoryId } }),
        },
      });

      if (!existing) {
        break;
      }

      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    return finalSlug;
  }

  /**
   * Get all categories for a store
   */
  async getCategories(storeId: string) {
    return prisma.category.findMany({
      where: { storeId },
      include: {
        parent: true,
        children: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single category by ID
   */
  async getCategoryById(categoryId: string, storeId: string) {
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        storeId,
      },
      include: {
        parent: true,
        children: true,
        products: {
          include: {
            variants: true,
            images: true,
          },
        },
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    return category;
  }

  /**
   * Get a category by slug
   */
  async getCategoryBySlug(slug: string, storeId: string) {
    const category = await prisma.category.findFirst({
      where: {
        slug,
        storeId,
      },
      include: {
        parent: true,
        children: true,
        products: {
          include: {
            variants: true,
            images: true,
          },
        },
      },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    return category;
  }

  /**
   * Create a new category
   */
  async createCategory(storeId: string, data: CreateCategoryDto) {
    // Generate unique slug
    const slug = await this.generateUniqueSlug(data.name, storeId);

    // Validate parent category if provided
    if (data.parentId) {
      const parent = await prisma.category.findFirst({
        where: {
          id: data.parentId,
          storeId,
        },
      });

      if (!parent) {
        throw new Error('Parent category not found');
      }
    }

    const categoryData: Prisma.CategoryCreateInput = {
      name: data.name,
      slug,
      description: data.description,
      store: {
        connect: { id: storeId },
      },
      ...(data.parentId && {
        parent: {
          connect: { id: data.parentId },
        },
      }),
    };

    return prisma.category.create({
      data: categoryData,
      include: {
        parent: true,
        children: true,
      },
    });
  }

  /**
   * Update a category
   */
  async updateCategory(categoryId: string, storeId: string, data: UpdateCategoryDto) {
    // Check if category exists
    await this.getCategoryById(categoryId, storeId);

    const updateData: Prisma.CategoryUpdateInput = {};

    if (data.name !== undefined) {
      updateData.name = data.name;
      // Regenerate slug if name changed
      updateData.slug = await this.generateUniqueSlug(data.name, storeId, categoryId);
    }

    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    if (data.parentId !== undefined) {
      if (data.parentId === null) {
        // Remove parent
        updateData.parent = {
          disconnect: true,
        };
      } else {
        // Validate parent category
        const parent = await prisma.category.findFirst({
          where: {
            id: data.parentId,
            storeId,
          },
        });

        if (!parent) {
          throw new Error('Parent category not found');
        }

        // Prevent circular reference
        if (data.parentId === categoryId) {
          throw new Error('Category cannot be its own parent');
        }

        // Check if the new parent is a descendant of this category
        const isDescendant = await this.isDescendant(categoryId, data.parentId, storeId);
        if (isDescendant) {
          throw new Error('Cannot set a descendant as parent');
        }

        updateData.parent = {
          connect: { id: data.parentId },
        };
      }
    }

    return prisma.category.update({
      where: { id: categoryId },
      data: updateData,
      include: {
        parent: true,
        children: true,
      },
    });
  }

  /**
   * Delete a category
   */
  async deleteCategory(categoryId: string, storeId: string) {
    // Check if category exists
    const category = await this.getCategoryById(categoryId, storeId);

    // Check if category has children
    if (category.children && category.children.length > 0) {
      throw new Error('Cannot delete category with subcategories');
    }

    // Check if category has products
    if (category._count.products > 0) {
      throw new Error('Cannot delete category with products');
    }

    return prisma.category.delete({
      where: { id: categoryId },
    });
  }

  /**
   * Check if a category is a descendant of another category
   */
  private async isDescendant(
    ancestorId: string,
    categoryId: string,
    storeId: string
  ): Promise<boolean> {
    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        storeId,
      },
      include: {
        parent: true,
      },
    });

    if (!category) {
      return false;
    }

    if (!category.parentId) {
      return false;
    }

    if (category.parentId === ancestorId) {
      return true;
    }

    return this.isDescendant(ancestorId, category.parentId, storeId);
  }
}
