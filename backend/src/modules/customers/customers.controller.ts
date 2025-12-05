import { Request, Response } from 'express';
import { CustomerService } from './customers.service';
import { ResponseUtil } from '../../utils/response.util';
import { APP_CONSTANTS, HTTP_STATUS } from '../../config/constants';

export class CustomerController {
  private customerService: CustomerService;

  constructor() {
    this.customerService = new CustomerService();
  }

  /**
   * GET /api/v1/customers
   * Get all customers with filters and pagination
   */
  getCustomers = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const page = parseInt(req.query.page as string) || APP_CONSTANTS.DEFAULT_PAGE;
      const limit = Math.min(
        parseInt(req.query.limit as string) || APP_CONSTANTS.DEFAULT_LIMIT,
        APP_CONSTANTS.MAX_LIMIT
      );

      const filters = {
        search: req.query.search as string,
        tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
      };

      const { customers, total } = await this.customerService.getCustomers(
        storeId,
        filters,
        page,
        limit
      );

      return ResponseUtil.paginated(res, customers, page, limit, total);
    } catch (error: any) {
      return ResponseUtil.error(
        res,
        'CUSTOMER_FETCH_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * POST /api/v1/customers
   * Create a new customer
   */
  createCustomer = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const customer = await this.customerService.createCustomer(storeId, req.body);

      return ResponseUtil.created(res, customer, 'Customer created successfully');
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return ResponseUtil.error(
          res,
          'CUSTOMER_EXISTS',
          error.message,
          HTTP_STATUS.CONFLICT
        );
      }
      return ResponseUtil.error(
        res,
        'CUSTOMER_CREATE_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/customers/:id
   * Get customer by ID
   */
  getCustomerById = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const customer = await this.customerService.getCustomerById(id, storeId);

      return ResponseUtil.success(res, customer);
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(
        res,
        'CUSTOMER_FETCH_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * PATCH /api/v1/customers/:id
   * Update customer
   */
  updateCustomer = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const customer = await this.customerService.updateCustomer(id, storeId, req.body);

      return ResponseUtil.success(res, customer, 'Customer updated successfully');
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('already exists')) {
        return ResponseUtil.error(
          res,
          'CUSTOMER_EXISTS',
          error.message,
          HTTP_STATUS.CONFLICT
        );
      }
      return ResponseUtil.error(
        res,
        'CUSTOMER_UPDATE_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * DELETE /api/v1/customers/:id
   * Delete customer
   */
  deleteCustomer = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      await this.customerService.deleteCustomer(id, storeId);

      return ResponseUtil.success(res, null, 'Customer deleted successfully');
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(
        res,
        'CUSTOMER_DELETE_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/customers/:id/orders
   * Get customer order history
   */
  getCustomerOrders = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;
      const page = parseInt(req.query.page as string) || APP_CONSTANTS.DEFAULT_PAGE;
      const limit = Math.min(
        parseInt(req.query.limit as string) || APP_CONSTANTS.DEFAULT_LIMIT,
        APP_CONSTANTS.MAX_LIMIT
      );

      const { orders, total } = await this.customerService.getCustomerOrders(
        id,
        storeId,
        page,
        limit
      );

      return ResponseUtil.paginated(res, orders, page, limit, total);
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(
        res,
        'ORDERS_FETCH_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * POST /api/v1/customers/:id/tags
   * Add tag to customer
   */
  addCustomerTag = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;
      const { tag } = req.body;

      if (!tag) {
        return ResponseUtil.error(
          res,
          'TAG_REQUIRED',
          'Tag is required',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const customer = await this.customerService.addCustomerTag(id, storeId, tag);

      return ResponseUtil.success(res, customer, 'Tag added successfully');
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('already exists')) {
        return ResponseUtil.error(
          res,
          'TAG_EXISTS',
          error.message,
          HTTP_STATUS.CONFLICT
        );
      }
      return ResponseUtil.error(
        res,
        'TAG_ADD_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * DELETE /api/v1/customers/:id/tags/:tag
   * Remove tag from customer
   */
  removeCustomerTag = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id, tag } = req.params;

      const customer = await this.customerService.removeCustomerTag(id, storeId, tag);

      return ResponseUtil.success(res, customer, 'Tag removed successfully');
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('not found')) {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(
        res,
        'TAG_REMOVE_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * POST /api/v1/customers/:id/notes
   * Add note to customer
   */
  addCustomerNote = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;
      const userId = req.user?.userId;

      if (!userId) {
        return ResponseUtil.error(
          res,
          'USER_REQUIRED',
          'User authentication required',
          HTTP_STATUS.UNAUTHORIZED
        );
      }

      const { note } = req.body;

      if (!note) {
        return ResponseUtil.error(
          res,
          'NOTE_REQUIRED',
          'Note is required',
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const customer = await this.customerService.addCustomerNote(id, storeId, {
        note,
        authorId: userId,
      });

      return ResponseUtil.success(res, customer, 'Note added successfully');
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(
        res,
        'NOTE_ADD_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };

  /**
   * GET /api/v1/customers/:id/stats
   * Get customer statistics
   */
  getCustomerStats = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const stats = await this.customerService.getCustomerStats(id, storeId);

      return ResponseUtil.success(res, stats);
    } catch (error: any) {
      if (error.message === 'Customer not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(
        res,
        'STATS_FETCH_ERROR',
        error.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  };
}
