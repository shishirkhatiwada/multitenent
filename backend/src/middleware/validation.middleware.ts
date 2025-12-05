import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError, ZodIssue } from 'zod';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants';
import { v4 as uuidv4 } from 'uuid';

/**
 * Format Zod validation errors into a user-friendly structure
 */
const formatZodError = (error: ZodError) => {
  const errors = error.errors.map((err: ZodIssue) => {
    // Remove the first element if it's 'body', 'query', or 'params'
    const path = err.path.filter((p) => p !== 'body' && p !== 'query' && p !== 'params');
    
    return {
      field: path.join('.'),
      message: err.message,
      code: err.code,
    };
  });

  return errors;
};

/**
 * Validation middleware factory
 * Validates request data against a Zod schema
 * 
 * @param schema - Zod schema to validate against
 * @returns Express middleware function
 * 
 * @example
 * router.post('/products', validate(createProductSchema), productController.create);
 */
export const validate = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Parse and validate request data
      const validated = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      // Attach validated data to request (optional, for type safety)
      req.body = validated.body || req.body;
      req.query = validated.query || req.query;
      req.params = validated.params || req.params;

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = formatZodError(error);
        const requestId = uuidv4();
        const timestamp = new Date().toISOString();

        res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: 'Validation failed',
            details: errors,
            timestamp,
            requestId,
          },
        });
        return;
      }

      // Unexpected error during validation
      const requestId = uuidv4();
      const timestamp = new Date().toISOString();

      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: 'An error occurred during validation',
          timestamp,
          requestId,
        },
      });
    }
  };
};

/**
 * Validate specific fields from request body
 * Useful for partial validation or custom validation logic
 * 
 * @param fields - Object with field names and validation functions
 * @returns Express middleware function
 * 
 * @example
 * router.patch('/products/:id', validateFields({
 *   title: (value) => typeof value === 'string' && value.length > 0,
 *   price: (value) => typeof value === 'number' && value > 0,
 * }), productController.update);
 */
export const validateFields = (fields: Record<string, (value: any) => boolean | string>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: Array<{ field: string; message: string }> = [];

    for (const [field, validator] of Object.entries(fields)) {
      const value = req.body[field];
      const result = validator(value);

      if (result === false) {
        errors.push({
          field,
          message: `Invalid value for ${field}`,
        });
      } else if (typeof result === 'string') {
        errors.push({
          field,
          message: result,
        });
      }
    }

    if (errors.length > 0) {
      const requestId = uuidv4();
      const timestamp = new Date().toISOString();

      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Validation failed',
          details: errors,
          timestamp,
          requestId,
        },
      });
      return;
    }

    next();
  };
};

/**
 * Validate query parameters for pagination
 * Ensures page and limit are valid integers
 * 
 * @returns Express middleware function
 */
export const validatePagination = (req: Request, res: Response, next: NextFunction): void => {
  const { page, limit } = req.query;

  const errors: Array<{ field: string; message: string }> = [];

  if (page !== undefined) {
    const pageNum = parseInt(page as string, 10);
    if (isNaN(pageNum) || pageNum < 1) {
      errors.push({
        field: 'page',
        message: 'Page must be a positive integer',
      });
    }
  }

  if (limit !== undefined) {
    const limitNum = parseInt(limit as string, 10);
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      errors.push({
        field: 'limit',
        message: 'Limit must be between 1 and 100',
      });
    }
  }

  if (errors.length > 0) {
    const requestId = uuidv4();
    const timestamp = new Date().toISOString();

    res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid pagination parameters',
        details: errors,
        timestamp,
        requestId,
      },
    });
    return;
  }

  next();
};

/**
 * Validate MongoDB ObjectId format
 * 
 * @param paramName - Name of the parameter to validate
 * @returns Express middleware function
 */
export const validateObjectId = (paramName: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const id = req.params[paramName];
    const objectIdRegex = /^[0-9a-fA-F]{24}$/;

    if (!objectIdRegex.test(id)) {
      const requestId = uuidv4();
      const timestamp = new Date().toISOString();

      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Invalid ID format',
          field: paramName,
          timestamp,
          requestId,
        },
      });
      return;
    }

    next();
  };
};

/**
 * Validate UUID format
 * 
 * @param paramName - Name of the parameter to validate
 * @returns Express middleware function
 */
export const validateUUID = (paramName: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const id = req.params[paramName];
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id)) {
      const requestId = uuidv4();
      const timestamp = new Date().toISOString();

      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Invalid ID format',
          field: paramName,
          timestamp,
          requestId,
        },
      });
      return;
    }

    next();
  };
};
