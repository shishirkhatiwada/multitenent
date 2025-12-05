import { Request, Response, NextFunction } from 'express';
import { JWTUtil } from '../utils/jwt.util';
import { HTTP_STATUS } from '../config/constants';

/**
 * Authentication middleware
 * Validates JWT token and attaches user info to request
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    const token = JWTUtil.extractTokenFromHeader(authHeader);

    if (!token) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No authentication token provided',
        },
      });
      return;
    }

    // Verify token
    try {
      const decoded = JWTUtil.verifyAccessToken(token);

      // Attach user info to request
      req.user = {
        userId: decoded.userId,
        role: decoded.role,
        storeId: decoded.storeId,
      };

      next();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Invalid token';
      
      // Handle token expiration specifically
      if (errorMessage === 'Token expired') {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          error: {
            code: 'TOKEN_EXPIRED',
            message: 'Access token has expired. Please refresh your token.',
          },
        });
        return;
      }

      // Handle other token errors
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: errorMessage,
        },
      });
      return;
    }
  } catch (error) {
    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred during authentication',
      },
    });
  }
};

/**
 * Optional authentication middleware
 * Attaches user info if token is present, but doesn't require it
 */
export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = JWTUtil.extractTokenFromHeader(authHeader);

    if (token) {
      try {
        const decoded = JWTUtil.verifyAccessToken(token);
        req.user = {
          userId: decoded.userId,
          role: decoded.role,
          storeId: decoded.storeId,
        };
      } catch (error) {
        // Silently fail for optional auth
        // User will be undefined
      }
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};
