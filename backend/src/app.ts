import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import { env } from './config/env';
import { APP_CONSTANTS, HTTP_STATUS } from './config/constants';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { requestLoggingMiddleware } from './middleware/logging.middleware';
import { connectDatabases, setupDatabaseShutdownHandlers } from './config/database';

// Initialize Express app
const app: Application = express();

// Middleware
app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (should be early in the chain)
app.use(requestLoggingMiddleware);

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Server is running',
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      version: APP_CONSTANTS.API_VERSION,
    },
  });
});

// API routes
import authRoutes from './modules/auth/auth.routes';
import storesRoutes from './modules/stores/stores.routes';
import productsRoutes from './modules/products/products.routes';
import orderRoutes from './modules/orders/orders.routes';
import customerRoutes from './modules/customers/customers.routes';
import paymentRoutes from './modules/payments/payments.routes';
import cartRoutes from './modules/cart/cart.routes';
import discountsRoutes from './modules/discounts/discounts.routes';
import categoryRoutes from './modules/categories/categories.routes';
import collectionRoutes from './modules/collections/collections.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import themesRoutes from './modules/themes/themes.routes';
import subscriptionsRoutes from './modules/subscriptions/subscriptions.routes';
import searchRoutes from './modules/search/search.routes';
import wishlistRoutes from './modules/wishlist/wishlist.routes';
import aiRoutes from './modules/ai/ai.routes';
import adminRoutes from './modules/admin/admin.routes';
import storefrontRoutes from './modules/storefront/storefront.routes';

app.use(`${APP_CONSTANTS.API_PREFIX}/auth`, authRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/stores`, storesRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/products`, productsRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/orders`, orderRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/customers`, customerRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/payments`, paymentRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/cart`, cartRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/discounts`, discountsRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/categories`, categoryRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/collections`, collectionRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/analytics`, analyticsRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/themes`, themesRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/subscriptions`, subscriptionsRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/storefront/search`, searchRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/storefront`, storefrontRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/wishlist`, wishlistRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/ai`, aiRoutes);
app.use(`${APP_CONSTANTS.API_PREFIX}/admin`, adminRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = parseInt(env.PORT, 10);

const startServer = async () => {
  try {
    // Connect to databases
    await connectDatabases();
    
    // Setup graceful shutdown handlers
    setupDatabaseShutdownHandlers();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📝 Environment: ${env.NODE_ENV}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: any) => {
  console.error('Unhandled Rejection:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the server if not in test environment
if (env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
