import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants';
import { LoggingService } from '../services/logging.service';
import { v4 as uuidv4 } from 'uuid';

/**
 * Custom application error class
 * Used for throwing errors with specific status codes and error codes
 */
export class AppError extends Error {
  public readonly requestId: string;
  public readonly timestamp: string;

  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any,
    public field?: string
  ) {
    super(message);
    this.name = 'AppError';
    this.requestId = uuidv4();
    this.timestamp = new Date().toISOString();
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Validation error class
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: any, field?: string) {
    super(HTTP_STATUS.BAD_REQUEST, ERROR_CODES.VALIDATION_ERROR, message, details, field);
    this.name = 'ValidationError';
  }
}

/**
 * Authentication error class
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.AUTHENTICATION_ERROR, message);
    this.name = 'AuthenticationError';
  }
}

/**
 * Authorization error class
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'Access forbidden') {
    super(HTTP_STATUS.FORBIDDEN, ERROR_CODES.AUTHORIZATION_ERROR, message);
    this.name = 'AuthorizationError';
  }
}

/**
 * Not found error class
 */
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND, message);
    this.name = 'NotFoundError';
  }
}

/**
 * Conflict error class
 */
export class ConflictError extends AppError {
  constructor(message: string, details?: any) {
    super(HTTP_STATUS.CONFLICT, ERROR_CODES.DUPLICATE_ENTRY, message, details);
    this.name = 'ConflictError';
  }
}

/**
 * Business logic error class (422)
 */
export class BusinessLogicError extends AppError {
  constructor(code: string, message: string, details?: any) {
    super(HTTP_STATUS.UNPROCESSABLE_ENTITY, code, message, details);
    this.name = 'BusinessLogicError';
  }
}

/**
 * External service error class (502/503)
 */
export class ExternalServiceError extends AppError {
  constructor(service: string, message: string, details?: any) {
    super(502, 'EXTERNAL_SERVICE_ERROR', `${service} service error: ${message}`, details);
    this.name = 'ExternalServiceError';
  }
}

/**
 * Global error handler middleware
 * Catches all errors and returns consistent error responses
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  // Generate request ID if not present
  const requestId = err instanceof AppError ? err.requestId : uuidv4();
  const timestamp = err instanceof AppError ? err.timestamp : new Date().toISOString();

  // Determine status code
  let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let errorCode: string = ERROR_CODES.INTERNAL_ERROR;
  let errorMessage = 'An unexpected error occurred';
  let errorDetails: any = undefined;
  let errorField: string | undefined = undefined;

  // Handle custom AppError
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.code;
    errorMessage = err.message;
    errorDetails = err.details;
    errorField = err.field;
  }
  // Handle Prisma errors
  else if (err.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as any;
    
    // Unique constraint violation
    if (prismaError.code === 'P2002') {
      statusCode = HTTP_STATUS.CONFLICT;
      errorCode = ERROR_CODES.DUPLICATE_ENTRY;
      errorMessage = 'A record with this value already exists';
      errorDetails = {
        fields: prismaError.meta?.target || [],
      };
    }
    // Record not found
    else if (prismaError.code === 'P2025') {
      statusCode = HTTP_STATUS.NOT_FOUND;
      errorCode = ERROR_CODES.NOT_FOUND;
      errorMessage = 'Record not found';
    }
    // Foreign key constraint violation
    else if (prismaError.code === 'P2003') {
      statusCode = HTTP_STATUS.BAD_REQUEST;
      errorCode = ERROR_CODES.VALIDATION_ERROR;
      errorMessage = 'Invalid reference to related record';
      errorDetails = {
        field: prismaError.meta?.field_name,
      };
    }
    // Record required but not found
    else if (prismaError.code === 'P2018') {
      statusCode = HTTP_STATUS.NOT_FOUND;
      errorCode = ERROR_CODES.NOT_FOUND;
      errorMessage = 'Required record not found';
    }
    // Generic Prisma error
    else {
      statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
      errorCode = 'DATABASE_ERROR';
      errorMessage = 'Database operation failed';
    }
  }
  // Handle Prisma validation errors
  else if (err.name === 'PrismaClientValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    errorCode = ERROR_CODES.VALIDATION_ERROR;
    errorMessage = 'Invalid data provided';
  }
  // Handle MongoDB errors
  else if (err.name === 'MongoError' || err.name === 'MongoServerError') {
    const mongoError = err as any;
    
    // Duplicate key error
    if (mongoError.code === 11000) {
      statusCode = HTTP_STATUS.CONFLICT;
      errorCode = ERROR_CODES.DUPLICATE_ENTRY;
      errorMessage = 'Duplicate entry found';
      errorDetails = {
        fields: Object.keys(mongoError.keyPattern || {}),
      };
    } else {
      statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
      errorCode = 'DATABASE_ERROR';
      errorMessage = 'Database operation failed';
    }
  }
  // Handle Mongoose validation errors
  else if (err.name === 'ValidationError' && (err as any).errors) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    errorCode = ERROR_CODES.VALIDATION_ERROR;
    errorMessage = 'Validation failed';
    const validationErrors = (err as any).errors;
    errorDetails = Object.keys(validationErrors).map((key) => ({
      field: key,
      message: validationErrors[key].message,
    }));
  }
  // Handle JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    errorCode = ERROR_CODES.AUTHENTICATION_ERROR;
    errorMessage = 'Invalid authentication token';
  }
  else if (err.name === 'TokenExpiredError') {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    errorCode = ERROR_CODES.AUTHENTICATION_ERROR;
    errorMessage = 'Authentication token expired';
  }
  // Handle Multer errors (file upload)
  else if (err.name === 'MulterError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    errorCode = 'FILE_UPLOAD_ERROR';
    errorMessage = err.message;
  }
  // Handle Stripe errors
  else if ((err as any).type?.startsWith('Stripe')) {
    statusCode = 502;
    errorCode = 'PAYMENT_SERVICE_ERROR';
    errorMessage = 'Payment processing failed';
    errorDetails = {
      type: (err as any).type,
      code: (err as any).code,
    };
  }

  // Log error to MongoDB asynchronously (don't block response)
  setImmediate(async () => {
    try {
      await LoggingService.logErrorFromRequest(req, err, statusCode);
    } catch (logError) {
      console.error('Failed to log error to MongoDB:', logError);
    }
  });

  // Log error for debugging (only in development)
  if (process.env.NODE_ENV !== 'production') {
    console.error('Error Details:', {
      requestId,
      name: err.name,
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      body: req.body,
      params: req.params,
      query: req.query,
    });
  } else {
    // In production, log minimal info
    console.error('Error:', {
      requestId,
      name: err.name,
      message: err.message,
      url: req.url,
      method: req.method,
    });
  }

  // Build error response
  const errorResponse = {
    success: false,
    error: {
      code: errorCode,
      message: errorMessage,
      ...(errorDetails && { details: errorDetails }),
      ...(errorField && { field: errorField }),
      timestamp,
      requestId,
    },
  };

  // In production, don't expose internal error details
  if (process.env.NODE_ENV === 'production' && statusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    errorResponse.error.message = 'An unexpected error occurred';
    delete errorResponse.error.details;
  }

  return res.status(statusCode).json(errorResponse);
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, res: Response): Response => {
  const requestId = uuidv4();
  const timestamp = new Date().toISOString();

  return res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: `Route ${req.method} ${req.url} not found`,
      timestamp,
      requestId,
    },
  });
};
