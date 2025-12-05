import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { HTTP_STATUS } from '../../config/constants';
import {
  RegisterInput,
  LoginInput,
  RefreshTokenInput,
  LogoutInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from './auth.validation';

export class AuthController {
  /**
   * Register a new user
   * POST /api/v1/auth/register
   */
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const data: RegisterInput = req.body;
      
      // Get device info from request
      const deviceInfo = {
        userAgent: req.headers['user-agent'] || 'unknown',
        ip: req.ip || req.socket.remoteAddress || '0.0.0.0',
      };

      const result = await AuthService.register(data, deviceInfo);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user: result.user,
          tokens: result.tokens,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'REGISTRATION_FAILED',
          message: errorMessage,
        },
      });
    }
  }

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const data: LoginInput = req.body;
      
      // Get device info from request
      const deviceInfo = {
        userAgent: req.headers['user-agent'] || 'unknown',
        ip: req.ip || req.socket.remoteAddress || '0.0.0.0',
      };

      const result = await AuthService.login(data, deviceInfo);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Login successful',
        data: {
          user: result.user,
          tokens: result.tokens,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: 'LOGIN_FAILED',
          message: errorMessage,
        },
      });
    }
  }

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   */
  static async refresh(req: Request, res: Response): Promise<void> {
    try {
      const data: RefreshTokenInput = req.body;

      const tokens = await AuthService.refreshToken(data);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Token refreshed successfully',
        data: { tokens },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
      
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: 'TOKEN_REFRESH_FAILED',
          message: errorMessage,
        },
      });
    }
  }

  /**
   * Logout user
   * POST /api/v1/auth/logout
   */
  static async logout(req: Request, res: Response): Promise<void> {
    try {
      const data: LogoutInput = req.body;

      await AuthService.logout(data.refreshToken);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Logout failed';
      
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'LOGOUT_FAILED',
          message: errorMessage,
        },
      });
    }
  }

  /**
   * Request password reset
   * POST /api/v1/auth/forgot-password
   */
  static async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const data: ForgotPasswordInput = req.body;

      const result = await AuthService.requestPasswordReset(data);

      // In production, don't return the token - send it via email
      // For development/testing, we return it
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Password reset instructions sent to your email',
        data: {
          resetToken: result.resetToken, // Remove this in production
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password reset request failed';
      
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'PASSWORD_RESET_REQUEST_FAILED',
          message: errorMessage,
        },
      });
    }
  }

  /**
   * Reset password with token
   * POST /api/v1/auth/reset-password
   */
  static async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const data: ResetPasswordInput = req.body;

      await AuthService.confirmPasswordReset(data);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Password reset successful',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password reset failed';
      
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'PASSWORD_RESET_FAILED',
          message: errorMessage,
        },
      });
    }
  }

  /**
   * Get current user
   * GET /api/v1/auth/me
   */
  static async me(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Not authenticated',
          },
        });
        return;
      }

      const user = await AuthService.getUserById(req.user.userId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: { user },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get user';
      
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: 'GET_USER_FAILED',
          message: errorMessage,
        },
      });
    }
  }
}
