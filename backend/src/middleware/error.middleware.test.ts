import { Request, Response, NextFunction } from 'express';
import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  BusinessLogicError,
  ExternalServiceError,
  errorHandler,
} from './error.middleware';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants';

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-uuid-1234'),
}));

// Mock LoggingService
jest.mock('../services/logging.service', () => ({
  LoggingService: {
    logErrorFromRequest: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('Error Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      url: '/api/v1/test',
      method: 'GET',
      body: {},
      params: {},
      query: {},
    };

    mockResponse = {
      status: statusMock,
    };

    mockNext = jest.fn();

    // Suppress console.error during tests
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Custom Error Classes', () => {
    it('should create ValidationError with correct properties', () => {
      const error = new ValidationError('Email is required', { field: 'email' }, 'email');

      expect(error.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect(error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
      expect(error.message).toBe('Email is required');
      expect(error.details).toEqual({ field: 'email' });
      expect(error.field).toBe('email');
      expect(error.name).toBe('ValidationError');
    });

    it('should create AuthenticationError with correct properties', () => {
      const error = new AuthenticationError('Invalid token');

      expect(error.statusCode).toBe(HTTP_STATUS.UNAUTHORIZED);
      expect(error.code).toBe(ERROR_CODES.AUTHENTICATION_ERROR);
      expect(error.message).toBe('Invalid token');
      expect(error.name).toBe('AuthenticationError');
    });

    it('should create AuthorizationError with correct properties', () => {
      const error = new AuthorizationError('Access denied');

      expect(error.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
      expect(error.code).toBe(ERROR_CODES.AUTHORIZATION_ERROR);
      expect(error.message).toBe('Access denied');
      expect(error.name).toBe('AuthorizationError');
    });

    it('should create NotFoundError with correct properties', () => {
      const error = new NotFoundError('Product not found');

      expect(error.statusCode).toBe(HTTP_STATUS.NOT_FOUND);
      expect(error.code).toBe(ERROR_CODES.NOT_FOUND);
      expect(error.message).toBe('Product not found');
      expect(error.name).toBe('NotFoundError');
    });

    it('should create ConflictError with correct properties', () => {
      const error = new ConflictError('Subdomain exists', { subdomain: 'test' });

      expect(error.statusCode).toBe(HTTP_STATUS.CONFLICT);
      expect(error.code).toBe(ERROR_CODES.DUPLICATE_ENTRY);
      expect(error.message).toBe('Subdomain exists');
      expect(error.details).toEqual({ subdomain: 'test' });
      expect(error.name).toBe('ConflictError');
    });

    it('should create BusinessLogicError with correct properties', () => {
      const error = new BusinessLogicError(
        'INSUFFICIENT_INVENTORY',
        'Not enough stock',
        { available: 5 }
      );

      expect(error.statusCode).toBe(HTTP_STATUS.UNPROCESSABLE_ENTITY);
      expect(error.code).toBe('INSUFFICIENT_INVENTORY');
      expect(error.message).toBe('Not enough stock');
      expect(error.details).toEqual({ available: 5 });
      expect(error.name).toBe('BusinessLogicError');
    });

    it('should create ExternalServiceError with correct properties', () => {
      const error = new ExternalServiceError('Stripe', 'Payment failed', { error: 'timeout' });

      expect(error.statusCode).toBe(502);
      expect(error.code).toBe('EXTERNAL_SERVICE_ERROR');
      expect(error.message).toBe('Stripe service error: Payment failed');
      expect(error.details).toEqual({ error: 'timeout' });
      expect(error.name).toBe('ExternalServiceError');
    });
  });

  describe('Error Handler', () => {
    it('should handle AppError correctly', () => {
      const error = new AppError(
        HTTP_STATUS.BAD_REQUEST,
        'CUSTOM_ERROR',
        'Custom error message',
        { detail: 'test' },
        'fieldName'
      );

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'CUSTOM_ERROR',
            message: 'Custom error message',
            details: { detail: 'test' },
            field: 'fieldName',
            timestamp: expect.any(String),
            requestId: expect.any(String),
          }),
        })
      );
    });

    it('should handle ValidationError correctly', () => {
      const error = new ValidationError('Validation failed', [{ field: 'email' }], 'email');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.VALIDATION_ERROR,
            message: 'Validation failed',
          }),
        })
      );
    });

    it('should handle NotFoundError correctly', () => {
      const error = new NotFoundError('Resource not found');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.NOT_FOUND);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.NOT_FOUND,
            message: 'Resource not found',
          }),
        })
      );
    });

    it('should handle Prisma P2002 error (unique constraint)', () => {
      const error: any = new Error('Unique constraint failed');
      error.name = 'PrismaClientKnownRequestError';
      error.code = 'P2002';
      error.meta = { target: ['email'] };

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.CONFLICT);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.DUPLICATE_ENTRY,
            message: 'A record with this value already exists',
            details: { fields: ['email'] },
          }),
        })
      );
    });

    it('should handle Prisma P2025 error (record not found)', () => {
      const error: any = new Error('Record not found');
      error.name = 'PrismaClientKnownRequestError';
      error.code = 'P2025';

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.NOT_FOUND);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.NOT_FOUND,
            message: 'Record not found',
          }),
        })
      );
    });

    it('should handle JWT errors', () => {
      const error = new Error('Invalid token');
      error.name = 'JsonWebTokenError';

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.UNAUTHORIZED);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.AUTHENTICATION_ERROR,
            message: 'Invalid authentication token',
          }),
        })
      );
    });

    it('should handle TokenExpiredError', () => {
      const error = new Error('Token expired');
      error.name = 'TokenExpiredError';

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.UNAUTHORIZED);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.AUTHENTICATION_ERROR,
            message: 'Authentication token expired',
          }),
        })
      );
    });

    it('should handle generic errors with 500 status', () => {
      const error = new Error('Something went wrong');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.INTERNAL_SERVER_ERROR);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.INTERNAL_ERROR,
            message: 'An unexpected error occurred',
          }),
        })
      );
    });

    it('should include timestamp and requestId in error response', () => {
      const error = new NotFoundError('Not found');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            timestamp: expect.any(String),
            requestId: expect.any(String),
          }),
        })
      );
    });
  });
});
