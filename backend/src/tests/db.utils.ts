/**
 * Database Test Utilities
 * 
 * Utilities for managing test databases (PostgreSQL and MongoDB)
 */

import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';

let prisma: PrismaClient;

/**
 * Get or create Prisma client for testing
 */
export function getPrismaTestClient(): PrismaClient {
  if (!prisma) {
    const testDatabaseUrl = process.env.TEST_DATABASE_URL || 
      'postgresql://user:password@localhost:5432/ecommerce_saas_test?schema=public';
    
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: testDatabaseUrl,
        },
      },
    });
  }
  return prisma;
}

/**
 * Connect to test MongoDB
 */
export async function connectTestMongoDB(): Promise<void> {
  const testMongoUri = process.env.TEST_MONGODB_URI || 
    'mongodb://localhost:27017/ecommerce_saas_test';
  
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(testMongoUri);
  }
}

/**
 * Disconnect from test MongoDB
 */
export async function disconnectTestMongoDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Clear all data from PostgreSQL test database
 */
export async function clearPostgresDatabase(): Promise<void> {
  const client = getPrismaTestClient();
  
  // Delete in order to respect foreign key constraints
  await client.orderItem.deleteMany();
  await client.payment.deleteMany();
  await client.refund.deleteMany();
  await client.order.deleteMany();
  
  await client.wishlist.deleteMany();
  await client.customer.deleteMany();
  
  await client.productCollection.deleteMany();
  await client.collection.deleteMany();
  
  await client.productImage.deleteMany();
  await client.inventoryLog.deleteMany();
  await client.productVariant.deleteMany();
  await client.product.deleteMany();
  await client.category.deleteMany();
  
  await client.discount.deleteMany();
  await client.themeSettings.deleteMany();
  await client.subscription.deleteMany();
  await client.store.deleteMany();
  
  await client.user.deleteMany();
  await client.theme.deleteMany();
  await client.platformStats.deleteMany();
}

/**
 * Clear all data from MongoDB test database
 */
export async function clearMongoDatabase(): Promise<void> {
  const collections = mongoose.connection.collections;
  
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

/**
 * Clear all test databases
 */
export async function clearAllDatabases(): Promise<void> {
  await clearPostgresDatabase();
  await clearMongoDatabase();
}

/**
 * Close all database connections
 */
export async function closeAllConnections(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
  }
  await disconnectTestMongoDB();
}

/**
 * Setup test databases (connect and clear)
 */
export async function setupTestDatabases(): Promise<void> {
  await connectTestMongoDB();
  await clearAllDatabases();
}

/**
 * Teardown test databases (clear and disconnect)
 */
export async function teardownTestDatabases(): Promise<void> {
  await clearAllDatabases();
  await closeAllConnections();
}
