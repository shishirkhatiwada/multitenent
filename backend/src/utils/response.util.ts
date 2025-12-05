import { Response } from 'express';
import { ApiResponse, PaginatedResponse } from '../types';
import { HTTP_STATUS } from '../config/constants';
import { randomUUID } from 'crypto';

export class ResponseUtil {
  /**
   * Generate ISO 8601 timestamp
   */
  private static getTimestamp(): string {
    return new Date().toISOString();
  }

  /**
   * Generate unique request ID
   */
  private static generateRequestId(): string {
    return randomUUID();
  }

  /**
   * Send success response
   * Ensures consistent JSON structure with data, status, and message fields
   * All timestamps are in ISO 8601 format
   */
  static success<T>(res: Response, data: T, message?: string, statusCode: number = HTTP_STATUS.OK): Response {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
    };
    return res.status(statusCode).json(response);
  }

  /**
   * Send created response
   */
  static created<T>(res: Response, data: T, message = 'Resource created successfully'): Response {
    return this.success(res, data, message, HTTP_STATUS.CREATED);
  }

  /**
   * Send error response
   * Includes status code, error message, error code, ISO 8601 timestamp, and unique requestId
   */
  static error(
    res: Response,
    code: string,
    message: string,
    statusCode: number = HTTP_STATUS.BAD_REQUEST,
    details?: any,
    field?: string
  ): Response {
    const response: ApiResponse = {
      success: false,
      error: {
        code,
        message,
        details,
        field,
        timestamp: this.getTimestamp(),
        requestId: this.generateRequestId(),
      },
    };
    return res.status(statusCode).json(response);
  }

  /**
   * Send paginated response
   * Includes page, limit, total, and hasNext fields in pagination metadata
   */
  static paginated<T>(
    res: Response,
    data: T[],
    page: number,
    limit: number,
    total: number
  ): Response {
    const totalPages = Math.ceil(total / limit);
    const response: PaginatedResponse<T> = {
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
    return res.status(HTTP_STATUS.OK).json(response);
  }

  /**
   * Send not found response
   */
  static notFound(res: Response, message = 'Resource not found'): Response {
    return this.error(res, 'NOT_FOUND', message, HTTP_STATUS.NOT_FOUND);
  }

  /**
   * Send unauthorized response
   */
  static unauthorized(res: Response, message = 'Unauthorized access'): Response {
    return this.error(res, 'AUTHENTICATION_ERROR', message, HTTP_STATUS.UNAUTHORIZED);
  }

  /**
   * Send forbidden response
   */
  static forbidden(res: Response, message = 'Access forbidden'): Response {
    return this.error(res, 'AUTHORIZATION_ERROR', message, HTTP_STATUS.FORBIDDEN);
  }

  /**
   * Send validation error response
   */
  static validationError(res: Response, details: any): Response {
    return this.error(
      res,
      'VALIDATION_ERROR',
      'Validation failed',
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      details
    );
  }

  /**
   * Send internal server error response
   */
  static internalError(res: Response, message = 'Internal server error'): Response {
    return this.error(res, 'INTERNAL_ERROR', message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
}
