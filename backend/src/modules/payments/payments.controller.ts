import { Request, Response } from 'express';
import { PaymentService } from './payments.service';

export class PaymentController {
  private paymentService: PaymentService;

  constructor() {
    this.paymentService = new PaymentService();
  }

  /**
   * Create Stripe payment intent
   */
  createStripeIntent = async (req: Request, res: Response): Promise<void> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
        return;
      }

      const { orderId, amount, currency, metadata } = req.body;

      if (!orderId || !amount) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_REQUIRED_FIELDS',
            message: 'Order ID and amount are required',
          },
        });
        return;
      }

      const result = await this.paymentService.createStripePaymentIntent(storeId, {
        orderId,
        amount,
        currency,
        metadata,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'PAYMENT_INTENT_CREATION_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Handle Stripe webhook
   */
  handleStripeWebhook = async (req: Request, res: Response): Promise<void> => {
    try {
      const signature = req.headers['stripe-signature'] as string;

      if (!signature) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_SIGNATURE',
            message: 'Stripe signature is required',
          },
        });
        return;
      }

      const result = await this.paymentService.handleStripeWebhook(
        req.body,
        signature
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'WEBHOOK_PROCESSING_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Initiate Khalti payment
   */
  initiateKhalti = async (req: Request, res: Response): Promise<void> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
        return;
      }

      const { orderId, amount, productIdentity, productName, productUrl, customerInfo } = req.body;

      if (!orderId || !amount || !productIdentity || !productName) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_REQUIRED_FIELDS',
            message: 'Order ID, amount, product identity, and product name are required',
          },
        });
        return;
      }

      const result = await this.paymentService.initiateKhaltiPayment(storeId, {
        orderId,
        amount,
        productIdentity,
        productName,
        productUrl,
        customerInfo,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'KHALTI_INITIATION_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Handle Khalti webhook
   */
  handleKhaltiWebhook = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.paymentService.handleKhaltiWebhook(req.body);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'KHALTI_WEBHOOK_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Initiate eSewa payment
   */
  initiateEsewa = async (req: Request, res: Response): Promise<void> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
        return;
      }

      const {
        orderId,
        amount,
        taxAmount,
        serviceCharge,
        deliveryCharge,
        productCode,
        successUrl,
        failureUrl,
      } = req.body;

      if (!orderId || !amount || !successUrl || !failureUrl) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_REQUIRED_FIELDS',
            message: 'Order ID, amount, success URL, and failure URL are required',
          },
        });
        return;
      }

      const result = await this.paymentService.initiateEsewaPayment(storeId, {
        orderId,
        amount,
        taxAmount,
        serviceCharge,
        deliveryCharge,
        productCode,
        successUrl,
        failureUrl,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'ESEWA_INITIATION_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Handle eSewa webhook
   */
  handleEsewaWebhook = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.paymentService.handleEsewaWebhook(req.body);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'ESEWA_WEBHOOK_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Get payment by order ID
   */
  getPaymentByOrderId = async (req: Request, res: Response): Promise<void> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
        return;
      }

      const { orderId } = req.params;

      const payment = await this.paymentService.getPaymentByOrderId(orderId, storeId);

      if (!payment) {
        res.status(404).json({
          success: false,
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Payment not found',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: payment,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'GET_PAYMENT_FAILED',
          message: error.message,
        },
      });
    }
  };

  /**
   * Get all payments for a store
   */
  getPayments = async (req: Request, res: Response): Promise<void> => {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
        return;
      }

      const { status, method, startDate, endDate, page = '1', limit = '20' } = req.query;

      const filters: any = {};
      if (status) filters.status = status;
      if (method) filters.method = method;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);

      const result = await this.paymentService.getPayments(
        storeId,
        filters,
        parseInt(page as string),
        parseInt(limit as string)
      );

      res.status(200).json({
        success: true,
        data: result.payments,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total: result.total,
          hasNext: result.total > parseInt(page as string) * parseInt(limit as string),
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'GET_PAYMENTS_FAILED',
          message: error.message,
        },
      });
    }
  };
}
