# Implementation Plan

- [x] 1. Project Setup and Infrastructure





  - Initialize monorepo with backend and frontend folders
  - Set up TypeScript configuration for both projects
  - Configure ESLint and Prettier
  - Create .env.example files with all required environment variables
  - Set up Git repository with .gitignore
  - _Requirements: All_

- [x] 2. Backend Core Setup





- [x] 2.1 Initialize Express.js backend


  - Create Express app with TypeScript
  - Set up folder structure (config, middleware, modules, models, services, utils, types)
  - Configure environment variable loading
  - Create basic server with health check endpoint
  - _Requirements: 20.1, 20.2_


- [x] 2.2 Set up database connections

  - Initialize Prisma with PostgreSQL connection
  - Initialize Mongoose with MongoDB connection
  - Create database configuration module
  - Implement connection error handling
  - _Requirements: 3.1, 16.1_

- [x] 2.3 Create Prisma schema


  - Define all PostgreSQL models (User, Store, Product, Order, Customer, etc.)
  - Set up enums (Role, StoreStatus, ProductStatus, OrderStatus, etc.)
  - Configure indexes and relationships
  - Create initial migration
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 6.1, 7.1_



- [x] 2.4 Create MongoDB schemas

  - Define Session schema with Mongoose
  - Define ActivityLog schema
  - Define AnalyticsEvent schema
  - Define ErrorLog schema
  - Define AICache schema
  - Define AdminLog schema

  - _Requirements: 16.1, 16.2, 16.3, 15.4_

- [x] 2.5 Create utility modules

  - Implement JWT utility (generate, verify, decode tokens)
  - Implement encryption utility (bcrypt for passwords)
  - Implement response utility (standardized API responses)
  - Implement validation utility helpers
  - _Requirements: 1.1, 1.2, 20.1, 20.2_

- [x] 3. Authentication System




- [x] 3.1 Implement authentication service


  - Create register function with password hashing
  - Create login function with JWT generation
  - Create token refresh function
  - Create password reset request function
  - Create password reset confirmation function
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 3.2 Create authentication middleware


  - Implement JWT validation middleware
  - Extract and verify access tokens from headers
  - Attach user info to request context
  - Handle token expiration errors
  - _Requirements: 1.4_

- [x] 3.3 Implement RBAC middleware


  - Create role checking middleware
  - Support multiple role requirements
  - Return 403 for unauthorized access
  - _Requirements: 1.4, 1.5_

- [x] 3.4 Create authentication routes and controller


  - POST /api/v1/auth/register endpoint
  - POST /api/v1/auth/login endpoint
  - POST /api/v1/auth/refresh endpoint
  - POST /api/v1/auth/logout endpoint
  - POST /api/v1/auth/forgot-password endpoint
  - POST /api/v1/auth/reset-password endpoint
  - GET /api/v1/auth/me endpoint
  - _Requirements: 1.1, 1.2, 1.3_

- [ ]* 3.5 Write property test for authentication
  - **Property 1: Token generation for valid credentials**
  - **Validates: Requirements 1.1**

- [ ]* 3.6 Write property test for token refresh
  - **Property 2: Token refresh round-trip**
  - **Validates: Requirements 1.2**

- [-] 4. Multi-Tenancy System


- [x] 4.1 Implement tenant middleware


  - Extract subdomain from request hostname
  - Lookup store by subdomain in database
  - Attach storeId and store to request context
  - Handle store not found errors
  - Check store status (suspended/active)
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 4.2 Create tenant-aware query helpers



  - Implement automatic storeId filtering for Prisma queries
  - Create helper functions for tenant-scoped queries
  - Implement super admin bypass logic
  - _Requirements: 3.5, 3.4_

- [ ]* 4.3 Write property test for subdomain extraction
  - **Property 8: Subdomain extraction**
  - **Validates: Requirements 3.1**

- [ ]* 4.4 Write property test for tenant data isolation
  - **Property 9: Tenant data isolation**
  - **Validates: Requirements 3.2, 3.3**

- [x] 5. Store Management Module




- [x] 5.1 Implement store service


  - Create store creation function with subdomain generation
  - Implement subdomain uniqueness validation
  - Create default theme assignment logic
  - Create sample product initialization
  - Implement store update function
  - Implement store settings management
  - _Requirements: 2.1, 2.2, 2.4, 2.5_



- [x] 5.2 Create store routes and controller

  - POST /api/v1/stores endpoint
  - GET /api/v1/stores/:id endpoint
  - PATCH /api/v1/stores/:id endpoint
  - GET /api/v1/stores/:id/settings endpoint
  - PATCH /api/v1/stores/:id/settings endpoint
  - _Requirements: 2.1_

- [ ]* 5.3 Write property test for subdomain uniqueness
  - **Property 5: Subdomain uniqueness**
  - **Validates: Requirements 2.1, 2.4**

- [ ]* 5.4 Write property test for store initialization
  - **Property 6: Store initialization completeness**
  - **Validates: Requirements 2.2**

- [-] 6. Product Management Module


- [x] 6.1 Implement product repository


  - Create product CRUD operations with tenant filtering
  - Implement product query with filters (status, category)
  - Create variant management functions
  - Implement image association functions
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 6.2 Implement product service


  - Create product with validation
  - Generate product slug from title
  - Handle variant creation and SKU generation
  - Implement product update with status changes
  - Handle product deletion with cascade
  - Manage product-collection relationships
  - _Requirements: 4.1, 4.2, 4.4, 4.5_

- [x] 6.3 Create product routes and controller



  - GET /api/v1/products endpoint with pagination
  - POST /api/v1/products endpoint
  - GET /api/v1/products/:id endpoint
  - PATCH /api/v1/products/:id endpoint
  - DELETE /api/v1/products/:id endpoint
  - POST /api/v1/products/:id/variants endpoint
  - PATCH /api/v1/products/:id/variants/:variantId endpoint
  - DELETE /api/v1/products/:id/variants/:variantId endpoint
  - _Requirements: 4.1, 4.2_

- [ ]* 6.4 Write property test for product data persistence
  - **Property 12: Product data persistence**
  - **Validates: Requirements 4.1**

- [ ]* 6.5 Write property test for draft product visibility
  - **Property 14: Draft product visibility**
  - **Validates: Requirements 4.4**

- [x] 7. Storage Service Integration






- [x] 7.1 Implement storage service

  - Integrate Cloudinary SDK
  - Create image upload function
  - Create image delete function
  - Generate optimized image URLs
  - Handle upload errors
  - _Requirements: 4.3_

- [x] 7.2 Create image upload routes


  - POST /api/v1/products/:id/images endpoint
  - DELETE /api/v1/products/:id/images/:imageId endpoint
  - _Requirements: 4.3_

- [x] 8. Inventory Management Module





- [x] 8.1 Implement inventory service


  - Create inventory deduction function with transaction
  - Implement inventory restoration function
  - Create inventory update with logging
  - Implement low stock check function
  - Create out-of-stock marking logic
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 8.2 Implement inventory logging


  - Create inventory log entry on every change
  - Store timestamp, reason, and user info
  - _Requirements: 5.3_

- [ ]* 8.3 Write property test for inventory deduction
  - **Property 16: Inventory deduction on order**
  - **Validates: Requirements 5.1**

- [ ]* 8.4 Write property test for order cancellation restoration
  - **Property 18: Order cancellation inventory restoration**
  - **Validates: Requirements 5.4**

- [x] 9. Order Management Module




- [x] 9.1 Implement order service


  - Create order from cart with inventory validation
  - Generate unique order number
  - Implement order status transitions
  - Create order cancellation with inventory restoration
  - Implement refund creation logic
  - Calculate order totals (subtotal, tax, shipping, discount)
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 9.2 Create order routes and controller


  - GET /api/v1/orders endpoint with filters
  - POST /api/v1/orders endpoint
  - GET /api/v1/orders/:id endpoint
  - PATCH /api/v1/orders/:id endpoint
  - POST /api/v1/orders/:id/cancel endpoint
  - POST /api/v1/orders/:id/refund endpoint
  - POST /api/v1/orders/:id/ship endpoint
  - POST /api/v1/orders/:id/deliver endpoint
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ]* 9.3 Write property test for order creation
  - **Property 19: Order creation with pending status**
  - **Validates: Requirements 6.1**

- [ ]* 9.4 Write property test for payment confirmation
  - **Property 20: Payment confirmation status transition**
  - **Validates: Requirements 6.2**

- [ ]* 9.5 Write property test for order cancellation
  - **Property 22: Order cancellation with refund**
  - **Validates: Requirements 6.4**

- [x] 10. Customer Management Module




- [x] 10.1 Implement customer service


  - Create customer with store association
  - Implement customer update function
  - Create customer tag management
  - Implement customer notes with metadata
  - Get customer order history
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 10.2 Create customer routes and controller


  - GET /api/v1/customers endpoint
  - POST /api/v1/customers endpoint
  - GET /api/v1/customers/:id endpoint
  - PATCH /api/v1/customers/:id endpoint
  - GET /api/v1/customers/:id/orders endpoint
  - POST /api/v1/customers/:id/tags endpoint
  - DELETE /api/v1/customers/:id/tags/:tag endpoint
  - POST /api/v1/customers/:id/notes endpoint
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [ ]* 10.3 Write property test for customer store association
  - **Property 24: Customer store association**
  - **Validates: Requirements 7.1**

- [ ]* 10.4 Write property test for customer tenant isolation
  - **Property 28: Customer tenant isolation**
  - **Validates: Requirements 7.5**

- [x] 11. Payment Processing Module





- [x] 11.1 Implement payment service


  - Create Stripe payment intent function
  - Implement Stripe webhook handler with signature verification
  - Create Khalti payment initiation
  - Create eSewa payment initiation
  - Implement COD order creation
  - Handle payment status updates
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [x] 11.2 Create payment routes and controller


  - POST /api/v1/payments/stripe/create-intent endpoint
  - POST /api/v1/payments/khalti/initiate endpoint
  - POST /api/v1/payments/esewa/initiate endpoint
  - POST /api/v1/payments/webhooks/stripe endpoint
  - POST /api/v1/payments/webhooks/khalti endpoint
  - POST /api/v1/payments/webhooks/esewa endpoint
  - _Requirements: 14.1, 14.2, 14.3, 14.4_

- [ ]* 11.3 Write property test for webhook signature verification
  - **Property 52: Webhook signature verification**
  - **Validates: Requirements 14.2**

- [ ]* 11.4 Write property test for COD payment bypass
  - **Property 53: COD payment bypass**
  - **Validates: Requirements 14.3**

- [x] 12. Cart and Checkout Module





- [x] 12.1 Implement cart service


  - Create add to cart function with inventory check
  - Implement cart update and remove functions
  - Create cart sync for authenticated users
  - Implement checkout validation
  - Create order creation from cart
  - Clear cart after successful order
  - _Requirements: 8.1, 8.2, 8.4, 8.5_


- [x] 12.2 Create cart routes and controller

  - GET /api/v1/cart endpoint
  - POST /api/v1/cart/items endpoint
  - PATCH /api/v1/cart/items/:itemId endpoint
  - DELETE /api/v1/cart/items/:itemId endpoint
  - DELETE /api/v1/cart endpoint
  - POST /api/v1/cart/checkout endpoint
  - _Requirements: 8.1, 8.2, 8.4_

- [ ]* 12.3 Write property test for checkout inventory validation
  - **Property 30: Checkout inventory validation**
  - **Validates: Requirements 8.2**

- [ ]* 12.4 Write property test for payment completion
  - **Property 31: Payment completion order creation**
  - **Validates: Requirements 8.4**

- [-] 13. Discount Management Module


- [x] 13.1 Implement discount service


  - Create discount with validation
  - Implement discount code validation
  - Create discount application logic
  - Track discount usage count
  - Check expiration dates
  - Implement auto-apply discount logic
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_



- [x] 13.2 Create discount routes and controller

  - GET /api/v1/discounts endpoint
  - POST /api/v1/discounts endpoint
  - GET /api/v1/discounts/:id endpoint
  - PATCH /api/v1/discounts/:id endpoint
  - DELETE /api/v1/discounts/:id endpoint
  - POST /api/v1/discounts/validate endpoint
  - _Requirements: 9.1, 9.2_

- [ ]* 13.3 Write property test for discount validation
  - **Property 33: Discount code validation and application**
  - **Validates: Requirements 9.2**

- [ ]* 13.4 Write property test for usage limit enforcement
  - **Property 34: Discount usage limit enforcement**
  - **Validates: Requirements 9.3**

- [x] 14. Category and Collection Module




- [x] 14.1 Implement category service


  - Create category with slug generation
  - Implement category hierarchy support
  - Create category update and delete functions
  - _Requirements: 4.1_

- [x] 14.2 Implement collection service


  - Create collection with slug generation
  - Implement product-collection association
  - Create collection update and delete functions
  - _Requirements: 4.5_

- [x] 14.3 Create category and collection routes


  - GET /api/v1/categories endpoint
  - POST /api/v1/categories endpoint
  - GET /api/v1/categories/:id endpoint
  - PATCH /api/v1/categories/:id endpoint
  - DELETE /api/v1/categories/:id endpoint
  - GET /api/v1/collections endpoint
  - POST /api/v1/collections endpoint
  - GET /api/v1/collections/:id endpoint
  - PATCH /api/v1/collections/:id endpoint
  - DELETE /api/v1/collections/:id endpoint
  - POST /api/v1/collections/:id/products endpoint
  - DELETE /api/v1/collections/:id/products/:productId endpoint
  - _Requirements: 4.1, 4.5_

- [x] 15. Analytics Module





- [x] 15.1 Implement analytics service


  - Create sales metrics calculation (total sales, order count)
  - Implement conversion rate calculation
  - Create trending products query
  - Implement revenue time-series aggregation
  - Create visitor tracking event storage
  - Ensure tenant-scoped analytics
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 15.2 Create analytics routes and controller

  - GET /api/v1/analytics/overview endpoint
  - GET /api/v1/analytics/sales endpoint
  - GET /api/v1/analytics/orders endpoint
  - GET /api/v1/analytics/products/trending endpoint
  - GET /api/v1/analytics/revenue endpoint
  - POST /api/v1/analytics/events endpoint
  - _Requirements: 10.1, 10.3, 10.4_

- [ ]* 15.3 Write property test for analytics tenant scoping
  - **Property 37: Analytics tenant scoping**
  - **Validates: Requirements 10.2**

- [ ]* 15.4 Write property test for trending products ranking
  - **Property 38: Trending products ranking**
  - **Validates: Requirements 10.3**

- [-] 16. Theme Management Module


- [x] 16.1 Implement theme service


  - Create default themes in database
  - Implement theme application function
  - Create theme settings update (hero image, colors, custom CSS)
  - Implement theme configuration persistence
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 16.2 Create theme routes and controller



  - GET /api/v1/themes endpoint
  - GET /api/v1/themes/:id endpoint
  - POST /api/v1/themes/:id/apply endpoint
  - GET /api/v1/themes/settings endpoint
  - PATCH /api/v1/themes/settings endpoint
  - POST /api/v1/themes/settings/hero-image endpoint
  - PATCH /api/v1/themes/settings/colors endpoint
  - PATCH /api/v1/themes/settings/custom-css endpoint
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [ ]* 16.3 Write property test for theme application
  - **Property 41: Theme application immediacy**
  - **Validates: Requirements 11.1**

- [x] 17. Subscription and Billing Module




- [x] 17.1 Implement subscription service


  - Integrate Stripe Billing API
  - Create subscription creation with tier selection
  - Implement subscription upgrade with proration
  - Create subscription cancellation
  - Implement feature limit checking
  - Handle subscription webhook events
  - _Requirements: 13.1, 13.2, 13.4, 13.5_

- [x] 17.2 Create subscription routes and controller


  - GET /api/v1/subscriptions/plans endpoint
  - POST /api/v1/subscriptions/subscribe endpoint
  - PATCH /api/v1/subscriptions/upgrade endpoint
  - POST /api/v1/subscriptions/cancel endpoint
  - GET /api/v1/subscriptions/current endpoint
  - GET /api/v1/subscriptions/invoices endpoint
  - _Requirements: 13.1, 13.4_

- [ ]* 17.3 Write property test for subscription tier limits
  - **Property 49: Subscription tier product limits**
  - **Validates: Requirements 13.2**

- [ ]* 17.4 Write property test for subscription upgrade
  - **Property 50: Subscription upgrade immediate effect**
  - **Validates: Requirements 13.4**

- [x] 18. Search and Filtering Module




- [x] 18.1 Implement search service


  - Create product search by title, description, category
  - Implement price range filtering
  - Create category filtering
  - Implement availability filtering
  - Ensure tenant-scoped search results
  - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_

- [x] 18.2 Create storefront search endpoint


  - GET /api/v1/storefront/search endpoint with query params
  - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [ ]* 18.3 Write property test for search tenant scoping
  - **Property 65: Search tenant scoping**
  - **Validates: Requirements 18.5**

- [ ]* 18.4 Write property test for price range filtering
  - **Property 62: Price range filtering**
  - **Validates: Requirements 18.2**

- [-] 19. Wishlist Module


- [x] 19.1 Implement wishlist service


  - Create add to wishlist function
  - Implement wishlist retrieval with product details
  - Create remove from wishlist function
  - Implement move to cart function
  - Handle product deletion cleanup
  - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5_

- [x] 19.2 Create wishlist routes and controller



  - GET /api/v1/wishlist endpoint
  - POST /api/v1/wishlist endpoint
  - DELETE /api/v1/wishlist/:productId endpoint
  - POST /api/v1/wishlist/:productId/move-to-cart endpoint
  - _Requirements: 19.1, 19.2, 19.3, 19.4_

- [ ]* 19.3 Write property test for wishlist persistence
  - **Property 66: Wishlist item persistence**
  - **Validates: Requirements 19.1**

- [-] 20. AI Features Module


- [x] 20.1 Implement AI service


  - Integrate openrouter (allenai/olmo-3-32b-think:free) 
  i have this and an api in .env 

  - Create product description generation function
  - Create SEO title generation function
  - Implement category suggestion function
  - Create AI response caching in MongoDB
  - _Requirements: 15.1, 15.2, 15.3, 15.4_

- [x] 20.2 Create AI routes and controller



  - POST /api/v1/ai/generate-description endpoint
  - POST /api/v1/ai/generate-seo-title endpoint
  - POST /api/v1/ai/suggest-category endpoint
  - _Requirements: 15.1, 15.2, 15.3_

- [ ] 20.4 AI Search (Natural Language Search)



  - Implement semantic search using AI embeddings
  - Generate embeddings for all products
  - Save embeddings in DB
  - Create natural language search endpoint
  - _Requirements: 8.1, 8.2, 15.3_

- [x] 20.5 AI Chatbot Per Store





  - Create chatbot context per store
  - Train on store products, policies, FAQs
  - Implement chatbot API endpoint
  - Add memory + caching
  

- [ ] 20.6 AI Auto-Categorization
  - Predict product category using AI
  - Suggest multiple categories if low confidence
  - Create auto-category endpoint

- [ ] 20.7 AI Price Recommendation
  - Analyze product attributes + competition
  - Suggest optimal pricing
  - Create price recommendation endpoint

- [ ] 20.8 AI Blog Writer & Email Writer
  - Generate SEO blogs for stores
  - Generate marketing email content
  - Create blog + email writer endpoints

- [ ] 20.9 AI Review Summarizer
  - Summarize customer reviews using AI
  - Extract pros, cons, sentiment
  - Create review summarizer endpoint

- [ ] 20.10 AI Brand Kit Generator
  - Generate color palette, brand tone, tagline
  - Suggest logo prompts
  - Export brand kit JSON



- [ ]* 20.3 Write property test for AI caching
  - **Property 55: AI content caching**
  - **Validates: Requirements 15.4**

- [x] 21. Activity Logging Module




- [x] 21.1 Implement logging service


  - Create activity log function for user actions
  - Implement error logging with stack traces
  - Create analytics event logging
  - Implement admin audit logging
  - Create log query with filtering
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

- [x] 21.2 Integrate logging middleware


  - Create request logging middleware
  - Implement error logging middleware
  - Add logging to critical operations
  - _Requirements: 16.1, 16.2_

- [ ]* 21.3 Write property test for action logging
  - **Property 56: Action logging completeness**
  - **Validates: Requirements 16.1**

- [x] 22. Email Notification Service




- [x] 22.1 Implement email service


  - Integrate SMTP service (Nodemailer)
  - Create email templates (order confirmation, welcome, low stock, etc.)
  - Implement order confirmation email function
  - Create welcome email function
  - Implement low stock alert email function
  - Create order status update email function
  - Implement subscription notification email function
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_



- [x] 22.2 Integrate email notifications into services




  - Add email sending to order creation
  - Add email sending to customer registration
  - Add email sending to inventory service
  - Add email sending to subscription service 
  - _Requirements: 17.1, 17.2, 17.3, 17.5_

- [x] 23. Super Admin Module






- [x] 23.1 Implement admin service



  - Create store listing with metrics
  - Implement store suspension function
  - Create platform-wide analytics aggregation
  - Implement store search function
  - Create domain approval function
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_


- [x] 23.2 Create admin routes and controller

  - GET /api/v1/admin/stores endpoint
  - GET /api/v1/admin/stores/:id endpoint
  - PATCH /api/v1/admin/stores/:id/suspend endpoint
  - PATCH /api/v1/admin/stores/:id/activate endpoint
  - DELETE /api/v1/admin/stores/:id endpoint
  - GET /api/v1/admin/analytics endpoint
  - GET /api/v1/admin/users endpoint
  - GET /api/v1/admin/subscriptions endpoint
  - POST /api/v1/admin/stores/:id/approve-domain endpoint
  - GET /api/v1/admin/logs endpoint
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [ ]* 23.3 Write property test for store suspension
  - **Property 45: Store suspension access blocking**
  - **Validates: Requirements 12.2**

- [x] 24. Storefront API Endpoints






- [x] 24.1 Create storefront routes and controller



  - GET /api/v1/storefront/products endpoint (only ACTIVE products)
  - GET /api/v1/storefront/products/:slug endpoint
  - GET /api/v1/storefront/collections endpoint
  - GET /api/v1/storefront/collections/:slug endpoint
  - GET /api/v1/storefront/categories endpoint
  - GET /api/v1/storefront/theme endpoint
  - _Requirements: 4.4, 11.1_

- [-] 25. Error Handling and Validation


- [x] 25.1 Implement global error handler


  - Create error handler middleware
  - Map errors to HTTP status codes
  - Return consistent error responses
  - Log errors to MongoDB
  - _Requirements: 20.2, 16.2_

- [x] 25.2 Create validation middleware


  - Integrate Zod for request validation
  - Create validation schemas for all endpoints
  - Return field-level validation errors
  - _Requirements: 20.2_

- [ ]* 25.3 Write property test for error response format
  - **Property 72: Error response completeness**
  - **Validates: Requirements 20.2**

- [-] 26. API Response Standardization


- [x] 26.1 Implement response utilities



  - Create success response formatter
  - Create error response formatter
  - Implement pagination response formatter
  - Ensure ISO 8601 timestamp formatting
  - _Requirements: 20.1, 20.2, 20.3, 20.5_

- [ ]* 26.2 Write property test for response format consistency
  - **Property 71: Response format consistency**
  - **Validates: Requirements 20.1**

- [ ]* 26.3 Write property test for pagination metadata
  - **Property 74: Pagination metadata completeness**
  - **Validates: Requirements 20.5**

- [x] 27. Backend Testing Setup




- [x] 27.1 Configure testing framework


  - Install Jest and Supertest
  - Install fast-check for property-based testing
  - Configure test environment
  - Set up test database
  - Create test utilities and factories
  - _Requirements: All_

- [ ] 28. Checkpoint - Backend Core Complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 29. Frontend Core Setup






- [x] 29.1 Initialize Next.js 15 frontend


  - Create Next.js app with App Router
  - Set up TypeScript configuration
  - Configure Tailwind CSS
  - Install and configure ShadCN UI
  - Set up folder structure (app, components, hooks, stores, lib, types)
  - Setup shadcn
  - _Requirements: All_


- [x] 29.2 Set up Zustand stores

  - Create auth store (user, login, logout)
  - Create cart store (items, add, remove, update, clear)
  - Create theme store (current theme, settings)
  - _Requirements: 1.1, 8.1, 11.1_

- [x] 29.3 Create API client


  - Implement axios-based API client
  - Add request interceptors for auth tokens
  - Add response interceptors for error handling
  - Create API endpoint functions
  - _Requirements: 1.1, 20.1_

- [x] 29.4 Create custom hooks


  - Implement useAuth hook
  - Implement useCart hook
  - Implement useProducts hook
  - Implement useOrders hook
  - Implement useAnalytics hook
  - _Requirements: 1.1, 8.1, 4.1, 6.1, 10.1_

- [x] 30. Authentication UI





- [x] 30.1 Create authentication pages


  - Create login page with form
  - Create register page with form
  - Create forgot password page
  - Create reset password page
  - Implement form validation with Zod
  - _Requirements: 1.1, 1.3_

- [x] 30.2 Create authentication components


  - Create AuthGuard component for protected routes
  - Create RoleGuard component for role-based access
  - _Requirements: 1.4, 1.5_

- [x] 31. Dashboard Layout




- [x] 31.1 Create dashboard layout components


  - Create Sidebar component with navigation
  - Create Topbar component with user menu
  - Create dashboard layout wrapper
  - Implement responsive design
  - _Requirements: All dashboard features_

- [x] 31.2 Create dashboard home page


  - Display key metrics (sales, orders, customers)
  - Create quick action buttons
  - Show recent orders
  - _Requirements: 10.1_

- [ ] 32. Product Management UI









- [x] 32.1 Create product list page



  - Display products in table/grid
  - Implement pagination
  - Add filters (status, category)
  - Add search functionality
  - Create action buttons (edit, delete)
  - _Requirements: 4.1, 18.1_

- [x] 32.2 Create product form component


  - Create form for product details (title, description, price, SKU)
  - Implement variant management UI
  - Create image upload component
  - Add category and collection selection
  - Implement status selection
  - Add form validation
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 32.3 Create product pages


  - Create new product page
  - Create edit product page
  - _Requirements: 4.1, 4.2_

- [x] 33. Order Management UI





- [x] 33.1 Create order list page


  - Display orders in table
  - Implement filters (status, date range)
  - Add search by order number
  - Show order summary (total, status, customer)
  - _Requirements: 6.1, 6.2_

- [x] 33.2 Create order detail page


  - Display complete order information
  - Show order items with product details
  - Display customer and shipping information
  - Create action buttons (ship, cancel, refund)
  - Show order timeline/history
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [-] 34. Customer Management UI


- [x] 34.1 Create customer list page


  - Display customers in table
  - Implement search and filters
  - Show customer summary (name, email, orders)
  - _Requirements: 7.1, 7.2_

- [x] 34.2 Create customer detail page



  - Display customer profile information
  - Show order history
  - Create tag management UI
  - Implement notes section
  - _Requirements: 7.2, 7.3, 7.4_

- [x] 35. Analytics Dashboard UI










- [x] 35.1 Create analytics page


  - Display sales metrics cards
  - Create revenue chart component
  - Show trending products table
  - Implement date range selector
  - Display conversion rate
  - _Requirements: 10.1, 10.3, 10.4_

- [x] 36. Discount Management UI





- [x] 36.1 Create discount list page


  - Display discounts in table
  - Show discount details (code, type, value, usage)
  - Create action buttons (edit, delete)
  - _Requirements: 9.1_

- [x] 36.2 Create discount form page


  - Create form for discount details
  - Implement type selection (percentage, fixed, free shipping)
  - Add usage limit and expiration fields
  - Implement auto-apply toggle
  - _Requirements: 9.1, 9.5_

- [-] 37. Theme Customization UI


- [x] 37.1 Create theme settings page



  - Display available themes with previews
  - Create theme selector
  - Implement hero image upload
  - Create color picker for theme colors
  - Add custom CSS editor
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [-] 38. Store Settings UI


- [x] 38.1 Create store settings page



  - Display store information form
  - Implement subdomain display
  - Create subscription management section
  - Add payment method configuration
  - _Requirements: 2.1, 13.1_

- [x] 39. Storefront Layout




- [x] 39.1 Create storefront layout components


  - Create Header component with navigation and cart icon
  - Create Footer component
  - Implement theme-aware styling
  - Create responsive layout
  - _Requirements: 11.1_

- [x] 40. Storefront Home Page




- [x] 40.1 Create home page


  - Display hero section with theme image
  - Show featured products
  - Display collections
  - Implement theme customization rendering
  - _Requirements: 11.1, 11.2_

- [x] 41. Storefront Product Pages





- [x] 41.1 Create product listing page


  - Display products in grid
  - Implement pagination
  - Add filters (category, price, availability)
  - Create search functionality
  - _Requirements: 4.1, 18.1, 18.2, 18.3, 18.4_

- [x] 41.2 Create product detail page


  - Display product images with gallery
  - Show product details (title, description, price)
  - Create variant selector
  - Implement add to cart button
  - Add wishlist button
  - Show availability status
  - _Requirements: 4.1, 4.2, 8.1, 19.1_

- [ ] 42. Shopping Cart UI




- [x] 42.1 Create cart drawer component


  - Display cart items with product info
  - Implement quantity update controls
  - Show cart total
  - Create remove item button
  - Add checkout button
  - _Requirements: 8.1_

- [x] 42.2 Create cart page


  - Display full cart with all items
  - Show order summary
  - Implement discount code input
  - Create proceed to checkout button
  - _Requirements: 8.1, 9.2_

- [-] 43. Checkout Flow UI











- [x] 43.1 Create checkout page


  - Create shipping address form
  - Create billing address form
  - Implement payment method selection
  - Display order summary
  - Create place order button
  - Implement checkout validation
  - _Requirements: 8.2, 8.3, 14.1, 14.3, 14.4_

- [x] 43.2 Create order success page



  - Display order confirmation
  - Show order details
  - Create continue shopping button
  - _Requirements: 6.1_

- [-] 44. Customer Account UI


- [x] 44.1 Create customer account pages



  - Create account overview page
  - Create order history page
  - Create wishlist page
  - Implement profile edit form
  - _Requirements: 7.1, 7.2, 19.2_

- [x] 45. Collection and Category Pages





- [x] 45.1 Create collection page


  - Display collection products
  - Show collection description
  - Implement filters and sorting
  - _Requirements: 4.5_

- [x] 45.2 Create category page


  - Display category products
  - Show category hierarchy
  - Implement filters
  - _Requirements: 4.1_

- [x] 46. Super Admin UI




- [x] 46.1 Create admin layout


  - Create admin sidebar with navigation
  - Create admin topbar
  - Implement admin-only access guard
  - _Requirements: 12.1_

- [x] 46.2 Create admin stores page


  - Display all stores in table
  - Show store metrics (orders, revenue, status)
  - Implement search and filters
  - Create action buttons (suspend, activate, delete)
  - _Requirements: 12.1, 12.2, 12.4_

- [x] 46.3 Create admin analytics page


  - Display platform-wide metrics
  - Show revenue charts across all stores
  - Display store growth statistics
  - _Requirements: 12.3_

- [x] 46.4 Create admin logs page


  - Display activity logs with filters
  - Show error logs
  - Implement log search
  - _Requirements: 16.4_

- [ ] 47. Shared UI Components
- [ ] 47.1 Create reusable components
  - Create ImageUpload component
  - Create RichTextEditor component
  - Create DataTable component with sorting and pagination
  - Create ConfirmDialog component
  - Create Toast notification component
  - Create LoadingSpinner component
  - _Requirements: 4.3, 4.1_

- [ ] 48. Frontend Testing Setup
- [ ]* 48.1 Configure testing framework
  - Install Jest and React Testing Library
  - Configure test environment
  - Create test utilities
  - _Requirements: All_

- [ ] 49. Checkpoint - Frontend Core Complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 50. Deployment Configuration
- [ ] 50.1 Create Docker configuration
  - Create Dockerfile for backend
  - Create Dockerfile for frontend
  - Create docker-compose.yml with all services
  - Configure environment variables
  - _Requirements: All_

- [ ] 50.2 Create Nginx configuration
  - Configure subdomain routing
  - Set up proxy for backend API
  - Configure SSL/TLS
  - _Requirements: 3.1_

- [ ] 50.3 Set up CI/CD pipeline
  - Create GitHub Actions workflow
  - Configure automated testing
  - Set up deployment automation
  - _Requirements: All_

- [ ] 51. Database Seeding
- [ ] 51.1 Create seed scripts
  - Create default themes seed
  - Create sample products seed
  - Create test users seed
  - Create subscription plans seed
  - _Requirements: 2.2, 11.5, 13.1_

- [ ] 52. Documentation
- [ ] 52.1 Create API documentation
  - Document all API endpoints
  - Include request/response examples
  - Document authentication flow
  - _Requirements: All_

- [ ] 52.2 Create deployment guide
  - Document environment variables
  - Create setup instructions
  - Document database migrations
  - _Requirements: All_

- [ ] 53. Final Integration Testing
- [ ]* 53.1 Test complete user flows
  - Test store creation and onboarding flow
  - Test product creation and management flow
  - Test complete order flow (cart to delivery)
  - Test payment processing with all methods
  - Test multi-tenant isolation
  - Test subscription upgrade flow
  - _Requirements: 2.1, 4.1, 6.1, 14.1, 3.2, 13.4_

- [ ] 54. Final Checkpoint - All Systems Complete
  - Ensure all tests pass, ask the user if questions arise.
