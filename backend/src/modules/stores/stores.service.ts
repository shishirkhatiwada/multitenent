import { PrismaClient } from '@prisma/client';
import { AppError } from '../../middleware/error.middleware';
import { HTTP_STATUS } from '../../config/constants';

const prisma = new PrismaClient();

interface CreateStoreDto {
  name: string;
  ownerId: string;
  subdomain?: string;
}

interface UpdateStoreDto {
  name?: string;
  status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  themeId?: string;
  customDomain?: string;
}

interface StoreSettingsDto {
  [key: string]: any;
}

export class StoresService {
  /**
   * Generate a unique subdomain from store name
   */
  private async generateSubdomain(name: string): Promise<string> {
    // Convert name to lowercase, replace spaces with hyphens, remove special chars
    let baseSubdomain = name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .substring(0, 50);

    // Check uniqueness
    let subdomain = baseSubdomain;
    let counter = 1;

    while (await this.isSubdomainTaken(subdomain)) {
      subdomain = `${baseSubdomain}-${counter}`;
      counter++;
    }

    return subdomain;
  }

  /**
   * Check if subdomain is already taken
   */
  private async isSubdomainTaken(subdomain: string): Promise<boolean> {
    const existing = await prisma.store.findUnique({
      where: { subdomain },
    });
    return !!existing;
  }

  /**
   * Get default theme
   */
  private async getDefaultTheme() {
    let defaultTheme = await prisma.theme.findFirst({
      where: { isDefault: true },
    });

    // If no default theme exists, create one
    if (!defaultTheme) {
      defaultTheme = await prisma.theme.create({
        data: {
          name: 'Default Theme',
          description: 'A clean and modern default theme',
          isDefault: true,
          config: {
            layout: 'modern',
            colors: {
              primary: '#000000',
              secondary: '#ffffff',
              accent: '#3b82f6',
            },
          },
        },
      });
    }

    return defaultTheme;
  }

  /**
   * Create sample products for new store
   */
  private async createSampleProducts(storeId: string): Promise<void> {
    // Create a sample category
    const category = await prisma.category.create({
      data: {
        storeId,
        name: 'Sample Category',
        slug: 'sample-category',
        description: 'This is a sample category to get you started',
      },
    });

    // Create sample products
    const sampleProducts = [
      {
        title: 'Sample Product 1',
        description: 'This is a sample product. You can edit or delete it.',
        slug: 'sample-product-1',
        status: 'ACTIVE' as const,
        categoryId: category.id,
      },
      {
        title: 'Sample Product 2',
        description: 'Another sample product to help you get started.',
        slug: 'sample-product-2',
        status: 'ACTIVE' as const,
        categoryId: category.id,
      },
    ];

    for (const productData of sampleProducts) {
      const product = await prisma.product.create({
        data: {
          ...productData,
          storeId,
        },
      });

      // Create a default variant for each product
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: `${product.slug.toUpperCase()}-DEFAULT`,
          title: 'Default',
          price: 29.99,
          inventory: 100,
          options: {},
        },
      });
    }
  }

  /**
   * Create a new store
   */
  async createStore(data: CreateStoreDto) {
    // Validate subdomain uniqueness if provided
    if (data.subdomain) {
      const isTaken = await this.isSubdomainTaken(data.subdomain);
      if (isTaken) {
        throw new AppError(
          HTTP_STATUS.CONFLICT,
          'SUBDOMAIN_TAKEN',
          'Subdomain is already taken'
        );
      }
    }

    // Generate subdomain if not provided
    const subdomain = data.subdomain || (await this.generateSubdomain(data.name));

    // Get default theme
    const defaultTheme = await this.getDefaultTheme();

    // Create store with default theme
    const store = await prisma.store.create({
      data: {
        name: data.name,
        subdomain,
        ownerId: data.ownerId,
        themeId: defaultTheme.id,
        status: 'ACTIVE',
      },
      include: {
        theme: true,
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    // Create default theme settings
    await prisma.themeSettings.create({
      data: {
        storeId: store.id,
        colors: defaultTheme.config as any,
        config: {},
      },
    });

    // Create sample products
    await this.createSampleProducts(store.id);

    // Create default subscription (FREE tier)
    await prisma.subscription.create({
      data: {
        storeId: store.id,
        tier: 'FREE',
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      },
    });

    return store;
  }

  /**
   * Get store by ID
   */
  async getStoreById(storeId: string) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        theme: true,
        subscription: true,
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return store;
  }

  /**
   * Get store by subdomain
   */
  async getStoreBySubdomain(subdomain: string) {
    const store = await prisma.store.findUnique({
      where: { subdomain },
      include: {
        theme: true,
        subscription: true,
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return store;
  }

  /**
   * Update store
   */
  async updateStore(storeId: string, data: UpdateStoreDto) {
    // Check if store exists
    const existingStore = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!existingStore) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'STORE_NOT_FOUND', 'Store not found');
    }

    // Update store
    const updatedStore = await prisma.store.update({
      where: { id: storeId },
      data,
      include: {
        theme: true,
        subscription: true,
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return updatedStore;
  }

  /**
   * Get store settings
   */
  async getStoreSettings(storeId: string) {
    const settings = await prisma.themeSettings.findUnique({
      where: { storeId },
    });

    if (!settings) {
      throw new AppError(
        HTTP_STATUS.NOT_FOUND,
        'SETTINGS_NOT_FOUND',
        'Store settings not found'
      );
    }

    return settings;
  }

  /**
   * Update store settings
   */
  async updateStoreSettings(storeId: string, data: StoreSettingsDto) {
    // Check if settings exist
    const existingSettings = await prisma.themeSettings.findUnique({
      where: { storeId },
    });

    if (!existingSettings) {
      throw new AppError(
        HTTP_STATUS.NOT_FOUND,
        'SETTINGS_NOT_FOUND',
        'Store settings not found'
      );
    }

    // Update settings
    const updatedSettings = await prisma.themeSettings.update({
      where: { storeId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

    return updatedSettings;
  }

  /**
   * Delete store (soft delete by setting status to SUSPENDED)
   */
  async deleteStore(storeId: string): Promise<void> {
    await this.updateStore(storeId, { status: 'SUSPENDED' });
  }

  /**
   * Validate subdomain format
   */
  validateSubdomain(subdomain: string): boolean {
    // Subdomain must be 3-50 characters, lowercase alphanumeric and hyphens only
    const subdomainRegex = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;
    return subdomainRegex.test(subdomain);
  }
}

export const storesService = new StoresService();
