/**
 * HTTP Test Utilities
 * 
 * Utilities for testing HTTP endpoints with Supertest
 */

import request from 'supertest';
import { Express } from 'express';
import { JWTUtil } from '../utils/jwt.util';

/**
 * Create authenticated request helper
 */
export class AuthenticatedRequest {
  private app: Express;
  private token: string;

  constructor(app: Express, token: string) {
    this.app = app;
    this.token = token;
  }

  get(url: string) {
    return request(this.app)
      .get(url)
      .set('Authorization', `Bearer ${this.token}`);
  }

  post(url: string) {
    return request(this.app)
      .post(url)
      .set('Authorization', `Bearer ${this.token}`);
  }

  patch(url: string) {
    return request(this.app)
      .patch(url)
      .set('Authorization', `Bearer ${this.token}`);
  }

  put(url: string) {
    return request(this.app)
      .put(url)
      .set('Authorization', `Bearer ${this.token}`);
  }

  delete(url: string) {
    return request(this.app)
      .delete(url)
      .set('Authorization', `Bearer ${this.token}`);
  }
}

/**
 * Generate test JWT token
 */
export function generateTestToken(payload: { userId: string; role: string; storeId?: string }): string {
  return JWTUtil.generateAccessToken(payload);
}

/**
 * Create authenticated request for a user
 */
export function authenticatedRequest(
  app: Express,
  userId: string,
  role: string,
  storeId?: string
): AuthenticatedRequest {
  const token = generateTestToken({ userId, role, storeId });
  return new AuthenticatedRequest(app, token);
}

/**
 * Create request with subdomain header
 */
export function requestWithSubdomain(app: Express, subdomain: string) {
  return {
    get: (url: string) => request(app).get(url).set('Host', `${subdomain}.example.com`),
    post: (url: string) => request(app).post(url).set('Host', `${subdomain}.example.com`),
    patch: (url: string) => request(app).patch(url).set('Host', `${subdomain}.example.com`),
    put: (url: string) => request(app).put(url).set('Host', `${subdomain}.example.com`),
    delete: (url: string) => request(app).delete(url).set('Host', `${subdomain}.example.com`),
  };
}

/**
 * Create authenticated request with subdomain
 */
export function authenticatedRequestWithSubdomain(
  app: Express,
  subdomain: string,
  userId: string,
  role: string,
  storeId?: string
) {
  const token = generateTestToken({ userId, role, storeId });
  
  return {
    get: (url: string) => 
      request(app)
        .get(url)
        .set('Host', `${subdomain}.example.com`)
        .set('Authorization', `Bearer ${token}`),
    post: (url: string) => 
      request(app)
        .post(url)
        .set('Host', `${subdomain}.example.com`)
        .set('Authorization', `Bearer ${token}`),
    patch: (url: string) => 
      request(app)
        .patch(url)
        .set('Host', `${subdomain}.example.com`)
        .set('Authorization', `Bearer ${token}`),
    put: (url: string) => 
      request(app)
        .put(url)
        .set('Host', `${subdomain}.example.com`)
        .set('Authorization', `Bearer ${token}`),
    delete: (url: string) => 
      request(app)
        .delete(url)
        .set('Host', `${subdomain}.example.com`)
        .set('Authorization', `Bearer ${token}`),
  };
}

/**
 * Common test assertions
 */
export const expectSuccess = (response: any, statusCode: number = 200) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toHaveProperty('success', true);
  expect(response.body).toHaveProperty('data');
};

export const expectError = (response: any, statusCode: number, errorCode?: string) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toHaveProperty('success', false);
  expect(response.body).toHaveProperty('error');
  
  if (errorCode) {
    expect(response.body.error).toHaveProperty('code', errorCode);
  }
};

export const expectValidationError = (response: any) => {
  expectError(response, 422, 'VALIDATION_ERROR');
  expect(response.body.error).toHaveProperty('details');
};

export const expectUnauthorized = (response: any) => {
  expectError(response, 401, 'UNAUTHORIZED');
};

export const expectForbidden = (response: any) => {
  expectError(response, 403, 'FORBIDDEN');
};

export const expectNotFound = (response: any) => {
  expectError(response, 404, 'NOT_FOUND');
};

export const expectPaginatedResponse = (response: any) => {
  expectSuccess(response);
  expect(response.body).toHaveProperty('pagination');
  expect(response.body.pagination).toHaveProperty('page');
  expect(response.body.pagination).toHaveProperty('limit');
  expect(response.body.pagination).toHaveProperty('total');
  expect(response.body.pagination).toHaveProperty('hasNext');
};
