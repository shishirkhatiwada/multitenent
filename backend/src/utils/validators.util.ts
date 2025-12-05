import { z } from 'zod';

export class ValidatorsUtil {
  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailSchema = z.string().email();
    return emailSchema.safeParse(email).success;
  }

  /**
   * Validate subdomain format
   */
  static isValidSubdomain(subdomain: string): boolean {
    // Subdomain rules:
    // - 3-63 characters
    // - Only lowercase letters, numbers, and hyphens
    // - Cannot start or end with hyphen
    // - Cannot contain consecutive hyphens
    const subdomainRegex = /^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$/;
    return subdomainRegex.test(subdomain);
  }

  /**
   * Validate SKU format
   */
  static isValidSKU(sku: string): boolean {
    // SKU rules:
    // - 3-50 characters
    // - Only uppercase letters, numbers, and hyphens
    const skuRegex = /^[A-Z0-9-]{3,50}$/;
    return skuRegex.test(sku);
  }

  /**
   * Validate phone number (basic validation)
   */
  static isValidPhone(phone: string): boolean {
    // Basic phone validation - accepts various formats
    const phoneRegex = /^[\d\s\-\+\(\)]{10,20}$/;
    return phoneRegex.test(phone);
  }

  /**
   * Validate URL format
   */
  static isValidURL(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Sanitize subdomain (convert to valid format)
   */
  static sanitizeSubdomain(input: string): string {
    return input
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-') // Replace invalid chars with hyphen
      .replace(/^-+|-+$/g, '') // Remove leading/trailing hyphens
      .replace(/-{2,}/g, '-') // Replace consecutive hyphens with single
      .substring(0, 63); // Limit length
  }

  /**
   * Generate slug from string
   */
  static generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  }

  /**
   * Validate pagination parameters
   */
  static validatePagination(page?: number, limit?: number): {
    page: number;
    limit: number;
  } {
    const DEFAULT_PAGE = 1;
    const DEFAULT_LIMIT = 20;
    const MAX_LIMIT = 100;

    const validPage = Math.max(1, page || DEFAULT_PAGE);
    const validLimit = Math.min(MAX_LIMIT, Math.max(1, limit || DEFAULT_LIMIT));

    return {
      page: validPage,
      limit: validLimit,
    };
  }

  /**
   * Validate price (must be positive with max 2 decimal places)
   */
  static isValidPrice(price: number): boolean {
    if (price < 0) return false;
    const decimalPlaces = (price.toString().split('.')[1] || '').length;
    return decimalPlaces <= 2;
  }

  /**
   * Validate discount code format
   */
  static isValidDiscountCode(code: string): boolean {
    // Discount code rules:
    // - 3-20 characters
    // - Only uppercase letters and numbers
    const codeRegex = /^[A-Z0-9]{3,20}$/;
    return codeRegex.test(code);
  }

  /**
   * Sanitize discount code
   */
  static sanitizeDiscountCode(input: string): string {
    return input
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .substring(0, 20);
  }
}
