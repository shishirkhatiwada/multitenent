import { ThemeService } from './themes.service';
import { prisma } from '../../config/database';

// Mock the database
jest.mock('../../config/database', () => ({
  prisma: {
    theme: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    store: {
      update: jest.fn(),
    },
    themeSettings: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('ThemeService', () => {
  let themeService: ThemeService;
  const mockStoreId = 'store-123';
  const mockThemeId = 'theme-456';

  beforeEach(() => {
    themeService = new ThemeService();
    jest.clearAllMocks();
  });

  describe('getAllThemes', () => {
    it('should return all themes ordered by default status and name', async () => {
      const mockThemes = [
        {
          id: 'theme-1',
          name: 'Modern',
          description: 'A modern theme',
          previewUrl: null,
          isDefault: true,
          config: { layout: 'grid' },
          createdAt: new Date(),
        },
        {
          id: 'theme-2',
          name: 'Classic',
          description: 'A classic theme',
          previewUrl: null,
          isDefault: false,
          config: { layout: 'sidebar' },
          createdAt: new Date(),
        },
      ];

      (prisma.theme.findMany as jest.Mock).mockResolvedValue(mockThemes);

      const result = await themeService.getAllThemes();

      expect(result).toEqual(mockThemes);
      expect(prisma.theme.findMany).toHaveBeenCalledWith({
        orderBy: [
          { isDefault: 'desc' },
          { name: 'asc' }
        ]
      });
    });
  });

  describe('getThemeById', () => {
    it('should return a theme by ID', async () => {
      const mockTheme = {
        id: mockThemeId,
        name: 'Modern',
        description: 'A modern theme',
        previewUrl: null,
        isDefault: true,
        config: { layout: 'grid' },
        createdAt: new Date(),
      };

      (prisma.theme.findUnique as jest.Mock).mockResolvedValue(mockTheme);

      const result = await themeService.getThemeById(mockThemeId);

      expect(result).toEqual(mockTheme);
      expect(prisma.theme.findUnique).toHaveBeenCalledWith({
        where: { id: mockThemeId }
      });
    });

    it('should return null if theme not found', async () => {
      (prisma.theme.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await themeService.getThemeById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('applyTheme', () => {
    it('should apply a theme to a store and create theme settings', async () => {
      const mockTheme = {
        id: mockThemeId,
        name: 'Modern',
        config: { layout: 'grid' },
      };

      (prisma.theme.findUnique as jest.Mock).mockResolvedValue(mockTheme);
      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.store.update as jest.Mock).mockResolvedValue({});
      (prisma.themeSettings.create as jest.Mock).mockResolvedValue({});

      await themeService.applyTheme(mockStoreId, mockThemeId);

      expect(prisma.theme.findUnique).toHaveBeenCalledWith({
        where: { id: mockThemeId }
      });
      expect(prisma.store.update).toHaveBeenCalledWith({
        where: { id: mockStoreId },
        data: { themeId: mockThemeId }
      });
      expect(prisma.themeSettings.create).toHaveBeenCalledWith({
        data: {
          storeId: mockStoreId,
          config: mockTheme.config,
          colors: {}
        }
      });
    });

    it('should update existing theme settings when applying a theme', async () => {
      const mockTheme = {
        id: mockThemeId,
        name: 'Modern',
        config: { layout: 'grid' },
      };

      const existingSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
        config: { layout: 'sidebar' },
      };

      (prisma.theme.findUnique as jest.Mock).mockResolvedValue(mockTheme);
      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue(existingSettings);
      (prisma.store.update as jest.Mock).mockResolvedValue({});
      (prisma.themeSettings.update as jest.Mock).mockResolvedValue({});

      await themeService.applyTheme(mockStoreId, mockThemeId);

      expect(prisma.themeSettings.update).toHaveBeenCalledWith({
        where: { storeId: mockStoreId },
        data: {
          config: mockTheme.config,
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should throw error if theme not found', async () => {
      (prisma.theme.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        themeService.applyTheme(mockStoreId, 'non-existent')
      ).rejects.toThrow('Theme not found');
    });
  });

  describe('getThemeSettings', () => {
    it('should return theme settings for a store', async () => {
      const mockSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
        heroImage: 'https://example.com/hero.jpg',
        colors: { primary: '#000' },
        customCSS: '.custom { color: red; }',
        config: { layout: 'grid' },
        updatedAt: new Date(),
        store: {
          id: mockStoreId,
          name: 'My Store',
          theme: {
            id: mockThemeId,
            name: 'Modern'
          }
        }
      };

      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue(mockSettings);

      const result = await themeService.getThemeSettings(mockStoreId);

      expect(result).toEqual(mockSettings);
      expect(prisma.themeSettings.findUnique).toHaveBeenCalledWith({
        where: { storeId: mockStoreId },
        include: {
          store: {
            include: {
              theme: true
            }
          }
        }
      });
    });
  });

  describe('updateThemeSettings', () => {
    it('should update existing theme settings', async () => {
      const existingSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
      };

      const updateData = {
        heroImage: 'https://example.com/new-hero.jpg',
        colors: { primary: '#ff0000' },
      };

      const updatedSettings = {
        ...existingSettings,
        ...updateData,
        updatedAt: new Date(),
      };

      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue(existingSettings);
      (prisma.themeSettings.update as jest.Mock).mockResolvedValue(updatedSettings);

      const result = await themeService.updateThemeSettings(mockStoreId, updateData);

      expect(result).toEqual(updatedSettings);
      expect(prisma.themeSettings.update).toHaveBeenCalledWith({
        where: { storeId: mockStoreId },
        data: expect.objectContaining({
          heroImage: updateData.heroImage,
          colors: updateData.colors,
          updatedAt: expect.any(Date)
        })
      });
    });

    it('should create theme settings if they do not exist', async () => {
      const createData = {
        heroImage: 'https://example.com/hero.jpg',
        colors: { primary: '#000' },
      };

      const createdSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
        ...createData,
        customCSS: undefined,
        config: {},
      };

      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.themeSettings.create as jest.Mock).mockResolvedValue(createdSettings);

      const result = await themeService.updateThemeSettings(mockStoreId, createData);

      expect(result).toEqual(createdSettings);
      expect(prisma.themeSettings.create).toHaveBeenCalledWith({
        data: {
          storeId: mockStoreId,
          heroImage: createData.heroImage,
          colors: createData.colors,
          customCSS: undefined,
          config: {}
        }
      });
    });
  });

  describe('updateHeroImage', () => {
    it('should update hero image', async () => {
      const heroImageUrl = 'https://example.com/hero.jpg';
      const updatedSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
        heroImage: heroImageUrl,
      };

      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue({ id: 'settings-1' });
      (prisma.themeSettings.update as jest.Mock).mockResolvedValue(updatedSettings);

      const result = await themeService.updateHeroImage(mockStoreId, heroImageUrl);

      expect(result.heroImage).toBe(heroImageUrl);
    });
  });

  describe('updateColors', () => {
    it('should update theme colors', async () => {
      const colors = { primary: '#ff0000', secondary: '#00ff00' };
      const updatedSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
        colors,
      };

      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue({ id: 'settings-1' });
      (prisma.themeSettings.update as jest.Mock).mockResolvedValue(updatedSettings);

      const result = await themeService.updateColors(mockStoreId, colors);

      expect(result.colors).toEqual(colors);
    });
  });

  describe('updateCustomCSS', () => {
    it('should update custom CSS', async () => {
      const customCSS = '.custom { color: red; }';
      const updatedSettings = {
        id: 'settings-1',
        storeId: mockStoreId,
        customCSS,
      };

      (prisma.themeSettings.findUnique as jest.Mock).mockResolvedValue({ id: 'settings-1' });
      (prisma.themeSettings.update as jest.Mock).mockResolvedValue(updatedSettings);

      const result = await themeService.updateCustomCSS(mockStoreId, customCSS);

      expect(result.customCSS).toBe(customCSS);
    });
  });
});
