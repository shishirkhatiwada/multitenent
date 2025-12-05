/**
 * Mock Utilities
 * 
 * Common mocks for external services and dependencies
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Create mock Express Request
 */
export function createMockRequest(overrides: Partial<Request> = {}): Partial<Request> {
  return {
    body: {},
    params: {},
    query: {},
    headers: {},
    get: jest.fn((header: string) => {
      const headers = overrides.headers || {};
      return headers[header.toLowerCase()];
    }),
    ...overrides,
  };
}

/**
 * Create mock Express Response
 */
export function createMockResponse(): Partial<Response> {
  const res: Partial<Response> = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    sendStatus: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
  };
  return res;
}

/**
 * Create mock Next Function
 */
export function createMockNext(): NextFunction {
  return jest.fn();
}

/**
 * Mock Stripe service
 */
export const mockStripe = {
  paymentIntents: {
    create: jest.fn().mockResolvedValue({
      id: 'pi_test_123',
      client_secret: 'pi_test_123_secret',
      amount: 10000,
      currency: 'usd',
      status: 'requires_payment_method',
    }),
    retrieve: jest.fn().mockResolvedValue({
      id: 'pi_test_123',
      status: 'succeeded',
      amount: 10000,
    }),
  },
  customers: {
    create: jest.fn().mockResolvedValue({
      id: 'cus_test_123',
      email: 'test@example.com',
    }),
  },
  subscriptions: {
    create: jest.fn().mockResolvedValue({
      id: 'sub_test_123',
      status: 'active',
      current_period_start: Math.floor(Date.now() / 1000),
      current_period_end: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
    }),
    update: jest.fn().mockResolvedValue({
      id: 'sub_test_123',
      status: 'active',
    }),
    cancel: jest.fn().mockResolvedValue({
      id: 'sub_test_123',
      status: 'canceled',
    }),
  },
  webhooks: {
    constructEvent: jest.fn().mockReturnValue({
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_123',
          status: 'succeeded',
        },
      },
    }),
  },
};

/**
 * Mock Cloudinary service
 */
export const mockCloudinary = {
  uploader: {
    upload: jest.fn().mockResolvedValue({
      public_id: 'test_image_123',
      secure_url: 'https://res.cloudinary.com/test/image/upload/test_image_123.jpg',
      width: 800,
      height: 600,
      format: 'jpg',
    }),
    destroy: jest.fn().mockResolvedValue({
      result: 'ok',
    }),
  },
  api: {
    delete_resources: jest.fn().mockResolvedValue({
      deleted: { test_image_123: 'deleted' },
    }),
  },
};

/**
 * Mock Nodemailer transport
 */
export const mockEmailTransport = {
  sendMail: jest.fn().mockResolvedValue({
    messageId: 'test-message-id',
    accepted: ['test@example.com'],
    rejected: [],
  }),
  verify: jest.fn().mockResolvedValue(true),
};

/**
 * Mock AI service (Groq)
 */
export const mockAIService = {
  chat: {
    completions: {
      create: jest.fn().mockResolvedValue({
        id: 'chatcmpl-test-123',
        choices: [
          {
            message: {
              role: 'assistant',
              content: 'This is a test AI response',
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
      }),
    },
  },
};

/**
 * Reset all mocks
 */
export function resetAllMocks() {
  jest.clearAllMocks();
  
  // Reset Stripe mocks
  Object.values(mockStripe).forEach(service => {
    Object.values(service).forEach(method => {
      if (typeof method === 'function' && method.mockClear) {
        method.mockClear();
      }
    });
  });
  
  // Reset Cloudinary mocks
  Object.values(mockCloudinary.uploader).forEach(method => {
    if (typeof method === 'function' && method.mockClear) {
      method.mockClear();
    }
  });
  
  // Reset email mock
  if (mockEmailTransport.sendMail.mockClear) {
    mockEmailTransport.sendMail.mockClear();
  }
  
  // Reset AI mock
  if (mockAIService.chat.completions.create.mockClear) {
    mockAIService.chat.completions.create.mockClear();
  }
}
