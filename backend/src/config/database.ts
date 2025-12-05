import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';
import { env } from './env';

// Prisma Client instance
export const prisma = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

// MongoDB connection
export const connectMongoDB = async (): Promise<void> => {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('✅ MongoDB connected successfully');
    
    mongoose.connection.on('error', (error) => {
      console.error('❌ MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });
  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error);
    throw error;
  }
};

// PostgreSQL connection test
export const connectPostgreSQL = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('✅ PostgreSQL connected successfully');
  } catch (error) {
    console.error('❌ Failed to connect to PostgreSQL:', error);
    throw error;
  }
};

// Connect all databases
export const connectDatabases = async (): Promise<void> => {
  try {
    await Promise.all([
      connectPostgreSQL(),
      connectMongoDB(),
    ]);
    console.log('✅ All databases connected');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
};

// Disconnect all databases
export const disconnectDatabases = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    await mongoose.disconnect();
    console.log('✅ All databases disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting databases:', error);
    throw error;
  }
};

// Graceful shutdown handler
export const setupDatabaseShutdownHandlers = (): void => {
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received. Closing database connections...`);
    await disconnectDatabases();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};
