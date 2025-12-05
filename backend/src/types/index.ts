export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
    field?: string;
    timestamp?: string;
    requestId?: string;
  };
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JWTPayload {
  userId: string;
  role: 'SUPER_ADMIN' | 'STORE_OWNER' | 'CUSTOMER';
  storeId?: string;
  type: 'access' | 'refresh';
}

export interface CreateProductDto {
  title: string;
  description?: string;
  status: 'DRAFT' | 'ACTIVE' | 'HIDDEN' | 'ARCHIVED';
  categoryId?: string;
  variants: Array<{
    title: string;
    sku: string;
    price: number;
    compareAtPrice?: number;
    inventory: number;
    options: Record<string, string>;
  }>;
  images?: Array<{
    url: string;
    altText?: string;
    position: number;
  }>;
}

export interface UpdateProductDto {
  title?: string;
  description?: string;
  status?: 'DRAFT' | 'ACTIVE' | 'HIDDEN' | 'ARCHIVED';
  categoryId?: string;
}
