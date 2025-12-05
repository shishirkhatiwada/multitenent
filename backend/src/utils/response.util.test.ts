import { Response } from 'express';
import { ResponseUtil } from './response.util';
import { HTTP_STATUS } from '../config/constants';

describe('ResponseUtil', () => {
  let mockResponse: Partial<Response>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    mockResponse = {
      status: statusMock,
      json: jsonMock,
    };
  });

  describe('success', () => {
    it('should return success response with data and message', () => {
      const data = { id: '1', name: 'Test' };
      const message = 'Success';

      ResponseUtil.success(mockResponse as Response, data, message);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.OK);
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        data,
        message,
      });
    });

    it('should return success response with custom status code', () => {
      const data = { id: '1' };

      ResponseUtil.success(mockResponse as Response, data, undefined, HTTP_STATUS.CREATED);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.CREATED);
    });
  });

  describe('created', () => {
    it('should return created response with 201 status', () => {
      const data = { id: '1', name: 'New Resource' };

      ResponseUtil.created(mockResponse as Response, data);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.CREATED);
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        data,
        message: 'Resource created successfully',
      });
    });
  });

  describe('error', () => {
    it('should return error response with all required fields', () => {
      const code = 'TEST_ERROR';
      const message = 'Test error message';

      ResponseUtil.error(mockResponse as Response, code, message);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.BAD_REQUEST);
      const errorResponse = jsonMock.mock.calls[0][0];
      
      expect(errorResponse.success).toBe(false);
      expect(errorResponse.error.code).toBe(code);
      expect(errorResponse.error.message).toBe(message);
      expect(errorResponse.error.timestamp).toBeDefined();
      expect(errorResponse.error.requestId).toBeDefined();
      
      // Verify ISO 8601 timestamp format
      expect(errorResponse.error.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      
      // Verify requestId is a UUID
      expect(errorResponse.error.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    });

    it('should include optional details and field', () => {
      const code = 'VALIDATION_ERROR';
      const message = 'Validation failed';
      const details = { email: 'Invalid email format' };
      const field = 'email';

      ResponseUtil.error(mockResponse as Response, code, message, HTTP_STATUS.BAD_REQUEST, details, field);

      const errorResponse = jsonMock.mock.calls[0][0];
      expect(errorResponse.error.details).toEqual(details);
      expect(errorResponse.error.field).toBe(field);
    });
  });

  describe('paginated', () => {
    it('should return paginated response with complete metadata', () => {
      const data = [{ id: '1' }, { id: '2' }];
      const page = 1;
      const limit = 10;
      const total = 25;

      ResponseUtil.paginated(mockResponse as Response, data, page, limit, total);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.OK);
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        data,
        pagination: {
          page: 1,
          limit: 10,
          total: 25,
          totalPages: 3,
          hasNext: true,
          hasPrev: false,
        },
      });
    });

    it('should calculate hasNext correctly for last page', () => {
      const data = [{ id: '1' }];
      const page = 3;
      const limit = 10;
      const total = 25;

      ResponseUtil.paginated(mockResponse as Response, data, page, limit, total);

      const response = jsonMock.mock.calls[0][0];
      expect(response.pagination.hasNext).toBe(false);
      expect(response.pagination.hasPrev).toBe(true);
    });
  });

  describe('notFound', () => {
    it('should return 404 error response', () => {
      ResponseUtil.notFound(mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.NOT_FOUND);
      const errorResponse = jsonMock.mock.calls[0][0];
      expect(errorResponse.error.code).toBe('NOT_FOUND');
    });
  });

  describe('unauthorized', () => {
    it('should return 401 error response', () => {
      ResponseUtil.unauthorized(mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.UNAUTHORIZED);
      const errorResponse = jsonMock.mock.calls[0][0];
      expect(errorResponse.error.code).toBe('AUTHENTICATION_ERROR');
    });
  });

  describe('forbidden', () => {
    it('should return 403 error response', () => {
      ResponseUtil.forbidden(mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.FORBIDDEN);
      const errorResponse = jsonMock.mock.calls[0][0];
      expect(errorResponse.error.code).toBe('AUTHORIZATION_ERROR');
    });
  });

  describe('validationError', () => {
    it('should return 422 validation error response', () => {
      const details = { email: 'Invalid email', password: 'Too short' };

      ResponseUtil.validationError(mockResponse as Response, details);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.UNPROCESSABLE_ENTITY);
      const errorResponse = jsonMock.mock.calls[0][0];
      expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
      expect(errorResponse.error.details).toEqual(details);
    });
  });

  describe('internalError', () => {
    it('should return 500 error response', () => {
      ResponseUtil.internalError(mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(HTTP_STATUS.INTERNAL_SERVER_ERROR);
      const errorResponse = jsonMock.mock.calls[0][0];
      expect(errorResponse.error.code).toBe('INTERNAL_ERROR');
    });
  });
});
