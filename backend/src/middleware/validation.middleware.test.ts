import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  validate,
  validateFields,
  validatePagination,
  validateObjectId,
  validateUUID,
} from './validation.middleware';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants';

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-uuid-1234'),
}));

describe('Validation Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      body: {},
      query: {},
      params: {},
    };

    mockResponse = {
      status: statusMock,
    };

    mockNext = jest.fn();
  });

  describe('validate', () => {
    const testSchema = z.object({
      body: z.object({
        email: z.string().email('Invalid email'),
        age: z.number().positive('Age must be positive'),
      }),
    });

    it('should pass validation with valid data', async () => {
      mockRequest.body = {
        email: 'test@example.com',
        age: 25,
      };

      const middleware = validate(testSchema);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should fail validation with invalid email', async () => {
      mockRequest.body = {
        email: 'invalid-email',
        age: 25,
      };

      const middleware = validate(testSchema);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.VALIDATION_ERROR,
            message: 'Validation failed',
            details: expect.arrayContaining([
              expect.objectContaining({
                field: 'email',
                message: 'Invalid email',
              }),
            ]),
          }),
        })
      );
    });

    it('should fail validation with missing required field', async () => {
      mockRequest.body = {
        age: 25,
      };

      const middleware = validate(testSchema);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
    });

    it('should validate query parameters', async () => {
      const querySchema = z.object({
        query: z.object({
          page: z.string().transform((val) => parseInt(val, 10)),
        }),
      });

      mockRequest.query = { page: '5' };

      const middleware = validate(querySchema);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.query).toEqual({ page: 5 });
    });

    it('should validate params', async () => {
      const paramsSchema = z.object({
        params: z.object({
          id: z.string().min(1),
        }),
      });

      mockRequest.params = { id: 'test-id' };

      const middleware = validate(paramsSchema);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('validateFields', () => {
    it('should pass validation when all fields are valid', () => {
      mockRequest.body = {
        title: 'Test Product',
        price: 100,
      };

      const middleware = validateFields({
        title: (value) => typeof value === 'string' && value.length > 0,
        price: (value) => typeof value === 'number' && value > 0,
      });

      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should fail validation when field is invalid', () => {
      mockRequest.body = {
        title: '',
        price: -10,
      };

      const middleware = validateFields({
        title: (value) => typeof value === 'string' && value.length > 0,
        price: (value) => typeof value === 'number' && value > 0,
      });

      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: ERROR_CODES.VALIDATION_ERROR,
            details: expect.arrayContaining([
              expect.objectContaining({ field: 'title' }),
              expect.objectContaining({ field: 'price' }),
            ]),
          }),
        })
      );
    });

    it('should support custom error messages', () => {
      mockRequest.body = {
        email: 'invalid',
      };

      const middleware = validateFields({
        email: (value) => {
          if (!value || !value.includes('@')) {
            return 'Email must contain @';
          }
          return true;
        },
      });

      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            details: expect.arrayContaining([
              expect.objectContaining({
                field: 'email',
                message: 'Email must contain @',
              }),
            ]),
          }),
        })
      );
    });
  });

  describe('validatePagination', () => {
    it('should pass validation with valid pagination params', () => {
      mockRequest.query = {
        page: '1',
        limit: '20',
      };

      validatePagination(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should pass validation with no pagination params', () => {
      mockRequest.query = {};

      validatePagination(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation with invalid page', () => {
      mockRequest.query = {
        page: '0',
      };

      validatePagination(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            details: expect.arrayContaining([
              expect.objectContaining({
                field: 'page',
                message: 'Page must be a positive integer',
              }),
            ]),
          }),
        })
      );
    });

    it('should fail validation with limit > 100', () => {
      mockRequest.query = {
        limit: '150',
      };

      validatePagination(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            details: expect.arrayContaining([
              expect.objectContaining({
                field: 'limit',
                message: 'Limit must be between 1 and 100',
              }),
            ]),
          }),
        })
      );
    });

    it('should fail validation with non-numeric page', () => {
      mockRequest.query = {
        page: 'abc',
      };

      validatePagination(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
    });
  });

  describe('validateObjectId', () => {
    it('should pass validation with valid ObjectId', () => {
      mockRequest.params = {
        id: '507f1f77bcf86cd799439011',
      };

      const middleware = validateObjectId('id');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should fail validation with invalid ObjectId', () => {
      mockRequest.params = {
        id: 'invalid-id',
      };

      const middleware = validateObjectId('id');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: ERROR_CODES.VALIDATION_ERROR,
            message: 'Invalid ID format',
            field: 'id',
          }),
        })
      );
    });
  });

  describe('validateUUID', () => {
    it('should pass validation with valid UUID', () => {
      mockRequest.params = {
        id: '550e8400-e29b-41d4-a716-446655440000',
      };

      const middleware = validateUUID('id');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should fail validation with invalid UUID', () => {
      mockRequest.params = {
        id: 'not-a-uuid',
      };

      const middleware = validateUUID('id');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: ERROR_CODES.VALIDATION_ERROR,
            message: 'Invalid ID format',
            field: 'id',
          }),
        })
      );
    });

    it('should validate custom param name', () => {
      mockRequest.params = {
        userId: 'invalid',
      };

      const middleware = validateUUID('userId');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            field: 'userId',
          }),
        })
      );
    });
  });
});
