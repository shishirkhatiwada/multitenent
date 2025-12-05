import { PrismaClient, Theme, ThemeSettings } from '@prisma/client';
import { prisma } from '../../config/database';
import { StorageService } from '../../services/storage.service';

export interface CreateThemeDto {
  name: string;
  description?: string;
  previewUrl?: string;
  isDefault?: boolean;
  config: any;
}

export interface UpdateThemeSettingsDto {
  heroImage?: string;
  colors?: any;
  customCSS?: string;
  config?: any;
}

export class ThemeService {
  private prisma: PrismaClient;
  private storageService: StorageService;

  constructor() {
    this.prisma = prisma;
    this.storageService = new StorageService();
  }

  /**
   * Get all available themes
   */
  async getAllThemes(): Promise<Theme[]> {
    return this.prisma.theme.findMany({
      orderBy: [
        { isDefault: 'desc' },
        { name: 'asc' }
      ]
    });
  }

  /**
   * Get a specific theme by ID
   */
  async getThemeById(themeId: string): Promise<Theme | null> {
    return this.prisma.theme.findUnique({
      where: { id: themeId }
    });
  }

  /**
   * Apply a theme to a store
   */
  async applyTheme(storeId: string, themeId: string): Promise<void> {
    // Verify theme exists
    const theme = await this.prisma.theme.findUnique({
      where: { id: themeId }
    });

    if (!theme) {
      throw new Error('Theme not found');
    }

    // Update store's theme
    await this.prisma.store.update({
      where: { id: storeId },
      data: { themeId }
    });

    // Initialize or update theme settings with theme's default config
    const existingSettings = await this.prisma.themeSettings.findUnique({
      where: { storeId }
    });

    if (existingSettings) {
      await this.prisma.themeSettings.update({
        where: { storeId },
        data: {
          config: theme.config as any,
          updatedAt: new Date()
        }
      });
    } else {
      await this.prisma.themeSettings.create({
        data: {
          storeId,
          config: theme.config as any,
          colors: {}
        }
      });
    }
  }

  /**
   * Get theme settings for a store
   * Creates default settings if they don't exist
   */
  async getThemeSettings(storeId: string): Promise<ThemeSettings | null> {
    let settings = await this.prisma.themeSettings.findUnique({
      where: { storeId },
      include: {
        store: {
          include: {
            theme: true
          }
        }
      }
    });

    // Create default settings if they don't exist
    if (!settings) {
      settings = await this.prisma.themeSettings.create({
        data: {
          storeId,
          colors: {
            primary: '#FF5872',
            secondary: '#111111',
          },
          config: {
            heroTitle: 'Welcome to Our Store',
            heroSubtitle: 'Discover amazing products curated just for you',
          },
        },
        include: {
          store: {
            include: {
              theme: true
            }
          }
        }
      });
    }

    return settings;
  }

  /**
   * Update theme settings for a store
   */
  async updateThemeSettings(
    storeId: string,
    data: UpdateThemeSettingsDto
  ): Promise<ThemeSettings> {
    // Check if settings exist
    const existingSettings = await this.prisma.themeSettings.findUnique({
      where: { storeId }
    });

    if (!existingSettings) {
      // Create new settings if they don't exist
      return this.prisma.themeSettings.create({
        data: {
          storeId,
          heroImage: data.heroImage,
          colors: data.colors || {},
          customCSS: data.customCSS,
          config: data.config || {}
        }
      });
    }

    // Update existing settings
    return this.prisma.themeSettings.update({
      where: { storeId },
      data: {
        ...(data.heroImage !== undefined && { heroImage: data.heroImage }),
        ...(data.colors !== undefined && { colors: data.colors }),
        ...(data.customCSS !== undefined && { customCSS: data.customCSS }),
        ...(data.config !== undefined && { config: data.config }),
        updatedAt: new Date()
      }
    });
  }

  /**
   * Upload hero image to storage
   */
  async uploadHeroImage(storeId: string, fileBuffer: Buffer): Promise<{ url: string; publicId: string; secureUrl: string }> {
    return this.storageService.uploadImage(
      fileBuffer,
      `stores/${storeId}/hero`,
      `hero-${Date.now()}`
    );
  }

  /**
   * Update hero image for a store
   */
  async updateHeroImage(storeId: string, heroImageUrl: string): Promise<ThemeSettings> {
    return this.updateThemeSettings(storeId, { heroImage: heroImageUrl });
  }

  /**
   * Update theme colors for a store
   */
  async updateColors(storeId: string, colors: any): Promise<ThemeSettings> {
    return this.updateThemeSettings(storeId, { colors });
  }

  /**
   * Update custom CSS for a store
   */
  async updateCustomCSS(storeId: string, customCSS: string): Promise<ThemeSettings> {
    return this.updateThemeSettings(storeId, { customCSS });
  }

  /**
   * Create default themes in the database
   * This should be called during initial setup/seeding
   */
  async createDefaultThemes(): Promise<void> {
    const defaultThemes = [
      {
        name: 'Modern',
        description: 'A clean and modern theme with minimalist design',
        isDefault: true,
        config: {
          layout: 'grid',
          headerStyle: 'centered',
          footerStyle: 'minimal',
          productCardStyle: 'modern',
          typography: {
            headingFont: 'Inter',
            bodyFont: 'Inter'
          }
        }
      },
      {
        name: 'Classic',
        description: 'A traditional eCommerce theme with classic layout',
        isDefault: false,
        config: {
          layout: 'sidebar',
          headerStyle: 'traditional',
          footerStyle: 'detailed',
          productCardStyle: 'classic',
          typography: {
            headingFont: 'Georgia',
            bodyFont: 'Arial'
          }
        }
      },
      {
        name: 'Bold',
        description: 'A vibrant theme with bold colors and large imagery',
        isDefault: false,
        config: {
          layout: 'fullwidth',
          headerStyle: 'overlay',
          footerStyle: 'compact',
          productCardStyle: 'bold',
          typography: {
            headingFont: 'Montserrat',
            bodyFont: 'Open Sans'
          }
        }
      }
    ];

    for (const themeData of defaultThemes) {
      // Check if theme already exists
      const existing = await this.prisma.theme.findFirst({
        where: { name: themeData.name }
      });

      if (!existing) {
        await this.prisma.theme.create({
          data: themeData
        });
      }
    }
  }
}

export const themeService = new ThemeService();
