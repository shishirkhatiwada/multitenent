import { Request, Response, NextFunction } from 'express';
import { themeService } from './themes.service';
import { ResponseUtil } from '../../utils/response.util';
import { HTTP_STATUS } from '../../config/constants';

export class ThemeController {
  /**
   * GET /api/v1/themes
   * Get all available themes
   */
  async getAllThemes(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const themes = await themeService.getAllThemes();

      ResponseUtil.success(res, themes, 'Themes retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/themes/:id
   * Get a specific theme by ID
   */
  async getThemeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const theme = await themeService.getThemeById(id);

      if (!theme) {
        ResponseUtil.notFound(res, 'Theme not found');
        return;
      }

      ResponseUtil.success(res, theme, 'Theme retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/themes/:id/apply
   * Apply a theme to the authenticated store
   */
  async applyTheme(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id: themeId } = req.params;
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      await themeService.applyTheme(storeId, themeId);

      ResponseUtil.success(res, { themeId, storeId }, 'Theme applied successfully');
    } catch (error) {
      if (error instanceof Error && error.message === 'Theme not found') {
        ResponseUtil.notFound(res, 'Theme not found');
        return;
      }
      next(error);
    }
  }

  /**
   * GET /api/v1/themes/settings
   * Get theme settings for the authenticated store
   */
  async getThemeSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      const settings = await themeService.getThemeSettings(storeId);

      if (!settings) {
        ResponseUtil.notFound(res, 'Theme settings not found');
        return;
      }

      ResponseUtil.success(res, settings, 'Theme settings retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/themes/settings
   * Update theme settings for the authenticated store
   */
  async updateThemeSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      const { heroImage, colors, customCSS, config } = req.body;

      const updatedSettings = await themeService.updateThemeSettings(storeId, {
        heroImage,
        colors,
        customCSS,
        config
      });

      ResponseUtil.success(res, updatedSettings, 'Theme settings updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/themes/settings/hero-image
   * Update hero image for the authenticated store
   */
  async updateHeroImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      // Check if file was uploaded
      const file = req.file;
      if (!file) {
        ResponseUtil.error(res, 'FILE_REQUIRED', 'Hero image file is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      // Upload image to Cloudinary
      const uploadResult = await themeService.uploadHeroImage(storeId, file.buffer);

      // Update theme settings with new hero image URL
      const updatedSettings = await themeService.updateHeroImage(storeId, uploadResult.secureUrl);

      ResponseUtil.success(res, updatedSettings, 'Hero image updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/themes/settings/colors
   * Update theme colors for the authenticated store
   */
  async updateColors(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      const { colors } = req.body;

      const updatedSettings = await themeService.updateColors(storeId, colors);

      ResponseUtil.success(res, updatedSettings, 'Theme colors updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/themes/settings/custom-css
   * Update custom CSS for the authenticated store
   */
  async updateCustomCSS(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const storeId = req.tenant?.storeId;

      if (!storeId) {
        ResponseUtil.error(res, 'STORE_CONTEXT_MISSING', 'Store context is required', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      const { customCSS } = req.body;

      const updatedSettings = await themeService.updateCustomCSS(storeId, customCSS);

      ResponseUtil.success(res, updatedSettings, 'Custom CSS updated successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const themeController = new ThemeController();
