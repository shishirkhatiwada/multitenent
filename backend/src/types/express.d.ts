import { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: 'SUPER_ADMIN' | 'STORE_OWNER' | 'CUSTOMER';
        storeId?: string;
      };
      tenant?: {
        storeId: string;
        subdomain: string;
        store: any;
      };
    }
  }
}

export {};
