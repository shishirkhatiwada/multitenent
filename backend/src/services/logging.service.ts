import { Request } from 'express';
import { ActivityLog, IActivityLog } from '../models/mongodb/ActivityLog';
import { ErrorLog, IErrorLog } from '../models/mongodb/ErrorLog';
import { AnalyticsEvent, IAnalyticsEvent, AnalyticsEventType } from '../models/mongodb/AnalyticsEvent';
import { AdminLog, IAdminLog, AdminLogTargetType } from '../models/mongodb/AdminLog';

export interface ActivityLogData {
  userId: string;
  storeId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, any>;
  ip: string;
  userAgent: string;
}

export interface ErrorLogData {
  storeId?: string;
  userId?: string;
  errorType: string;
  message: string;
  stack?: string;
  requestUrl: string;
  requestMethod: string;
  requestBody?: any;
  statusCode: number;
}

export interface AnalyticsEventData {
  storeId: string;
  eventType: AnalyticsEventType;
  sessionId: string;
  customerId?: string;
  metadata?: {
    productId?: string;
    category?: string;
    searchQuery?: string;
    revenue?: number;
    [key: string]: any;
  };
}

export interface AdminLogData {
  adminId: string;
  action: string;
  targetType: AdminLogTargetType;
  targetId: string;
  changes: Record<string, any>;
  reason?: string;
}

export interface LogQueryFilters {
  storeId?: string;
  userId?: string;
  action?: string;
  resource?: string;
  errorType?: string;
  statusCode?: number;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  skip?: number;
}

export class LoggingService {
  /**
   * Log user activity
   * Validates: Requirements 16.1
   */
  static async logActivity(data: ActivityLogData): Promise<IActivityLog> {
    try {
      const activityLog = new ActivityLog({
        userId: data.userId,
        storeId: data.storeId,
        action: data.action,
        resource: data.resource,
        resourceId: data.resourceId,
        metadata: data.metadata || {},
        ip: data.ip,
        userAgent: data.userAgent,
        timestamp: new Date(),
      });

      await activityLog.save();
      return activityLog;
    } catch (error) {
      // Fail silently to not disrupt main application flow
      console.error('Failed to log activity:', error);
      throw error;
    }
  }

  /**
   * Log error with stack trace and request context
   * Validates: Requirements 16.2
   */
  static async logError(data: ErrorLogData): Promise<IErrorLog> {
    try {
      const errorLog = new ErrorLog({
        storeId: data.storeId,
        userId: data.userId,
        errorType: data.errorType,
        message: data.message,
        stack: data.stack,
        requestUrl: data.requestUrl,
        requestMethod: data.requestMethod,
        requestBody: data.requestBody,
        statusCode: data.statusCode,
        timestamp: new Date(),
      });

      await errorLog.save();
      return errorLog;
    } catch (error) {
      // Fail silently to not disrupt main application flow
      console.error('Failed to log error:', error);
      throw error;
    }
  }

  /**
   * Log analytics event
   * Validates: Requirements 16.3
   */
  static async logAnalyticsEvent(data: AnalyticsEventData): Promise<IAnalyticsEvent> {
    try {
      const analyticsEvent = new AnalyticsEvent({
        storeId: data.storeId,
        eventType: data.eventType,
        sessionId: data.sessionId,
        customerId: data.customerId,
        metadata: data.metadata || {},
        timestamp: new Date(),
      });

      await analyticsEvent.save();
      return analyticsEvent;
    } catch (error) {
      // Fail silently to not disrupt main application flow
      console.error('Failed to log analytics event:', error);
      throw error;
    }
  }

  /**
   * Log admin audit action
   * Validates: Requirements 16.5
   */
  static async logAdminAction(data: AdminLogData): Promise<IAdminLog> {
    try {
      const adminLog = new AdminLog({
        adminId: data.adminId,
        action: data.action,
        targetType: data.targetType,
        targetId: data.targetId,
        changes: data.changes,
        reason: data.reason,
        timestamp: new Date(),
      });

      await adminLog.save();
      return adminLog;
    } catch (error) {
      // Fail silently to not disrupt main application flow
      console.error('Failed to log admin action:', error);
      throw error;
    }
  }

  /**
   * Query activity logs with filtering
   * Validates: Requirements 16.4
   */
  static async queryActivityLogs(filters: LogQueryFilters): Promise<{
    logs: IActivityLog[];
    total: number;
  }> {
    const query: any = {};

    if (filters.storeId) query.storeId = filters.storeId;
    if (filters.userId) query.userId = filters.userId;
    if (filters.action) query.action = filters.action;
    if (filters.resource) query.resource = filters.resource;

    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) query.timestamp.$gte = filters.startDate;
      if (filters.endDate) query.timestamp.$lte = filters.endDate;
    }

    const limit = filters.limit || 50;
    const skip = filters.skip || 0;

    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .lean(),
      ActivityLog.countDocuments(query),
    ]);

    return { logs: logs as IActivityLog[], total };
  }

  /**
   * Query error logs with filtering
   * Validates: Requirements 16.4
   */
  static async queryErrorLogs(filters: LogQueryFilters): Promise<{
    logs: IErrorLog[];
    total: number;
  }> {
    const query: any = {};

    if (filters.storeId) query.storeId = filters.storeId;
    if (filters.userId) query.userId = filters.userId;
    if (filters.errorType) query.errorType = filters.errorType;
    if (filters.statusCode) query.statusCode = filters.statusCode;

    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) query.timestamp.$gte = filters.startDate;
      if (filters.endDate) query.timestamp.$lte = filters.endDate;
    }

    const limit = filters.limit || 50;
    const skip = filters.skip || 0;

    const [logs, total] = await Promise.all([
      ErrorLog.find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .lean(),
      ErrorLog.countDocuments(query),
    ]);

    return { logs: logs as IErrorLog[], total };
  }

  /**
   * Query admin logs with filtering
   * Validates: Requirements 16.4
   */
  static async queryAdminLogs(filters: LogQueryFilters & { 
    adminId?: string; 
    targetType?: AdminLogTargetType;
    targetId?: string;
  }): Promise<{
    logs: IAdminLog[];
    total: number;
  }> {
    const query: any = {};

    if (filters.adminId) query.adminId = filters.adminId;
    if (filters.action) query.action = filters.action;
    if (filters.targetType) query.targetType = filters.targetType;
    if (filters.targetId) query.targetId = filters.targetId;

    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) query.timestamp.$gte = filters.startDate;
      if (filters.endDate) query.timestamp.$lte = filters.endDate;
    }

    const limit = filters.limit || 50;
    const skip = filters.skip || 0;

    const [logs, total] = await Promise.all([
      AdminLog.find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .lean(),
      AdminLog.countDocuments(query),
    ]);

    return { logs: logs as IAdminLog[], total };
  }

  /**
   * Helper to extract request metadata
   */
  static extractRequestMetadata(req: Request): {
    ip: string;
    userAgent: string;
  } {
    return {
      ip: (req.headers['x-forwarded-for'] as string) || 
          (req.headers['x-real-ip'] as string) || 
          req.socket.remoteAddress || 
          'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
    };
  }

  /**
   * Helper to log activity from request context
   */
  static async logActivityFromRequest(
    req: Request,
    action: string,
    resource: string,
    resourceId?: string,
    metadata?: Record<string, any>
  ): Promise<IActivityLog | null> {
    try {
      const user = (req as any).user;
      const tenant = (req as any).tenant;

      if (!user) {
        return null;
      }

      const requestMetadata = this.extractRequestMetadata(req);

      return await this.logActivity({
        userId: user.userId,
        storeId: tenant?.storeId,
        action,
        resource,
        resourceId,
        metadata,
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
    } catch (error) {
      console.error('Failed to log activity from request:', error);
      return null;
    }
  }

  /**
   * Helper to log error from request context
   */
  static async logErrorFromRequest(
    req: Request,
    error: Error,
    statusCode: number
  ): Promise<IErrorLog | null> {
    try {
      const user = (req as any).user;
      const tenant = (req as any).tenant;

      return await this.logError({
        storeId: tenant?.storeId,
        userId: user?.userId,
        errorType: error.name,
        message: error.message,
        stack: error.stack,
        requestUrl: req.url,
        requestMethod: req.method,
        requestBody: req.body,
        statusCode,
      });
    } catch (err) {
      console.error('Failed to log error from request:', err);
      return null;
    }
  }
}
