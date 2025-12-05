import { Request, Response } from 'express';
import { OrderService } from './orders.service';
import { ResponseUtil } from '../../utils/response.util';
import { APP_CONSTANTS, HTTP_STATUS } from '../../config/constants';

export class OrderController {
  private orderService: OrderService;

  constructor() {
    this.orderService = new OrderService();
  }

  /**
   * GET /api/v1/orders
   * Get all orders with filters and pagination
   */
  getOrders = async (req: Request, res: Response): Promise<Response> => {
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
        status: req.query.status as string,
        paymentStatus: req.query.paymentStatus as string,
        customerId: req.query.customerId as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
        search: req.query.search as string,
      };

      const { orders, total } = await this.orderService.getOrders(storeId, filters, page, limit);

      return ResponseUtil.paginated(res, orders, page, limit, total);
    } catch (error: any) {
      return ResponseUtil.error(res, 'ORDER_FETCH_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * POST /api/v1/orders
   * Create a new order
   */
  createOrder = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const userId = req.user?.userId;

      const order = await this.orderService.createOrder(storeId, req.body, userId);

      return ResponseUtil.created(res, order, 'Order created successfully');
    } catch (error: any) {
      if (error.message.includes('Insufficient inventory')) {
        return ResponseUtil.error(
          res,
          'INSUFFICIENT_INVENTORY',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      if (error.message.includes('Discount')) {
        return ResponseUtil.error(
          res,
          'DISCOUNT_ERROR',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      return ResponseUtil.error(res, 'ORDER_CREATE_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * GET /api/v1/orders/:id
   * Get order by ID
   */
  getOrderById = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const order = await this.orderService.getOrderById(id, storeId);

      return ResponseUtil.success(res, order);
    } catch (error: any) {
      if (error.message === 'Order not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      return ResponseUtil.error(res, 'ORDER_FETCH_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * PATCH /api/v1/orders/:id
   * Update order
   */
  updateOrder = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const order = await this.orderService.updateOrder(id, storeId, req.body);

      return ResponseUtil.success(res, order, 'Order updated successfully');
    } catch (error: any) {
      if (error.message === 'Order not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('Invalid status transition')) {
        return ResponseUtil.error(
          res,
          'INVALID_STATUS_TRANSITION',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      return ResponseUtil.error(res, 'ORDER_UPDATE_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * POST /api/v1/orders/:id/cancel
   * Cancel order
   */
  cancelOrder = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;
      const userId = req.user?.userId;

      const order = await this.orderService.cancelOrder(id, storeId, userId);

      return ResponseUtil.success(res, order, 'Order cancelled successfully');
    } catch (error: any) {
      if (error.message === 'Order not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('Cannot cancel order')) {
        return ResponseUtil.error(
          res,
          'INVALID_CANCELLATION',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      return ResponseUtil.error(res, 'ORDER_CANCEL_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * POST /api/v1/orders/:id/refund
   * Create refund for order
   */
  createRefund = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const refund = await this.orderService.createRefund(id, storeId, req.body);

      return ResponseUtil.created(res, refund, 'Refund created successfully');
    } catch (error: any) {
      if (error.message === 'Order not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (
        error.message.includes('Cannot refund') ||
        error.message.includes('Refund amount')
      ) {
        return ResponseUtil.error(
          res,
          'INVALID_REFUND',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      return ResponseUtil.error(res, 'REFUND_CREATE_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * POST /api/v1/orders/:id/ship
   * Mark order as shipped
   */
  shipOrder = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const order = await this.orderService.shipOrder(id, storeId);

      return ResponseUtil.success(res, order, 'Order marked as shipped');
    } catch (error: any) {
      if (error.message === 'Order not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('Cannot ship order')) {
        return ResponseUtil.error(
          res,
          'INVALID_SHIP_STATUS',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      return ResponseUtil.error(res, 'ORDER_SHIP_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * POST /api/v1/orders/:id/deliver
   * Mark order as delivered
   */
  deliverOrder = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const { id } = req.params;

      const order = await this.orderService.deliverOrder(id, storeId);

      return ResponseUtil.success(res, order, 'Order marked as delivered');
    } catch (error: any) {
      if (error.message === 'Order not found') {
        return ResponseUtil.notFound(res, error.message);
      }
      if (error.message.includes('Cannot mark order as delivered')) {
        return ResponseUtil.error(
          res,
          'INVALID_DELIVER_STATUS',
          error.message,
          HTTP_STATUS.UNPROCESSABLE_ENTITY
        );
      }
      return ResponseUtil.error(res, 'ORDER_DELIVER_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };

  /**
   * GET /api/v1/orders/stats
   * Get order statistics
   */
  getOrderStats = async (req: Request, res: Response): Promise<Response> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return ResponseUtil.error(res, 'TENANT_REQUIRED', 'Store context required', HTTP_STATUS.BAD_REQUEST);
      }

      const stats = await this.orderService.getOrderStats(storeId);

      return ResponseUtil.success(res, stats);
    } catch (error: any) {
      return ResponseUtil.error(res, 'STATS_FETCH_ERROR', error.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  };
}
