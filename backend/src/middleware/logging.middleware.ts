import { Request, Response, NextFunction } from 'express';
import { LoggingService } from '../services/logging.service';

/**
 * Request logging middleware
 * Logs all incoming requests with user and tenant context
 * Validates: Requirements 16.1
 */
export const requestLoggingMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Skip logging for health check and static assets
  if (req.path === '/health' || req.path.startsWith('/static')) {
    return next();
  }

  const startTime = Date.now();

  // Capture the original end function
  const originalEnd = res.end;

  // Override res.end to log after response is sent
  res.end = function (this: Response, ...args: any[]): Response {
    // Restore original end function
    res.end = originalEnd;

    // Call original end with proper arguments
    const result = (originalEnd as any).apply(this, args);

    // Log the request asynchronously (don't block response)
    setImmediate(async () => {
      try {
        const user = (req as any).user;
        const tenant = (req as any).tenant;
        const duration = Date.now() - startTime;

        // Only log authenticated requests
        if (user) {
          const requestMetadata = LoggingService.extractRequestMetadata(req);

          await LoggingService.logActivity({
            userId: user.userId,
            storeId: tenant?.storeId,
            action: `${req.method}_REQUEST`,
            resource: req.path,
            metadata: {
              method: req.method,
              statusCode: res.statusCode,
              duration,
              query: req.query,
            },
            ip: requestMetadata.ip,
            userAgent: requestMetadata.userAgent,
          });
        }
      } catch (error) {
        // Fail silently - don't disrupt application
        console.error('Request logging failed:', error);
      }
    });

    return result;
  };

  next();
};

/**
 * Error logging middleware
 * Logs all errors with full context including stack traces
 * Validates: Requirements 16.2
 * 
 * This should be used in conjunction with the error handler
 */
export const errorLoggingMiddleware = async (
  err: Error,
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  // Log error asynchronously
  setImmediate(async () => {
    try {
      const user = (req as any).user;
      const tenant = (req as any).tenant;

      // Determine status code
      const statusCode = (err as any).statusCode || 500;

      await LoggingService.logError({
        storeId: tenant?.storeId,
        userId: user?.userId,
        errorType: err.name,
        message: err.message,
        stack: err.stack,
        requestUrl: req.url,
        requestMethod: req.method,
        requestBody: req.body,
        statusCode,
      });
    } catch (error) {
      // Fail silently - don't disrupt error handling
      console.error('Error logging failed:', error);
    }
  });

  // Pass error to next error handler
  next(err);
};

/**
 * Activity logging helper for critical operations
 * Use this to explicitly log important actions in controllers/services
 */
export const logCriticalAction = async (
  req: Request,
  action: string,
  resource: string,
  resourceId?: string,
  metadata?: Record<string, any>
): Promise<void> => {
  try {
    await LoggingService.logActivityFromRequest(
      req,
      action,
      resource,
      resourceId,
      metadata
    );
  } catch (error) {
    console.error('Critical action logging failed:', error);
  }
};
