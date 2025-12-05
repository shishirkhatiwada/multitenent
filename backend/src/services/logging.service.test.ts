import { LoggingService } from './logging.service';
import { ActivityLog } from '../models/mongodb/ActivityLog';
import { ErrorLog } from '../models/mongodb/ErrorLog';
import { AnalyticsEvent } from '../models/mongodb/AnalyticsEvent';
import { AdminLog } from '../models/mongodb/AdminLog';

// Mock the MongoDB models
jest.mock('../models/mongodb/ActivityLog');
jest.mock('../models/mongodb/ErrorLog');
jest.mock('../models/mongodb/AnalyticsEvent');
jest.mock('../models/mongodb/AdminLog');

describe('LoggingService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('logActivity', () => {
    it('should create an activity log entry', async () => {
      const mockSave = jest.fn().mockResolvedValue({});
      (ActivityLog as any).mockImplementation(() => ({
        save: mockSave,
      }));

      const activityData = {
        userId: 'user-123',
        storeId: 'store-123',
        action: 'CREATE_PRODUCT',
        resource: 'product',
        resourceId: 'product-123',
        metadata: { title: 'Test Product' },
        ip: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
      };

      await LoggingService.logActivity(activityData);

      expect(ActivityLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-123',
          storeId: 'store-123',
          action: 'CREATE_PRODUCT',
          resource: 'product',
          resourceId: 'product-123',
        })
      );
      expect(mockSave).toHaveBeenCalled();
    });

    it('should handle logging errors gracefully', async () => {
      const mockSave = jest.fn().mockRejectedValue(new Error('DB Error'));
      (ActivityLog as any).mockImplementation(() => ({
        save: mockSave,
      }));

      const activityData = {
        userId: 'user-123',
        action: 'TEST_ACTION',
        resource: 'test',
        ip: '192.168.1.1',
        userAgent: 'Test',
      };

      await expect(LoggingService.logActivity(activityData)).rejects.toThrow('DB Error');
    });
  });

  describe('logError', () => {
    it('should create an error log entry with stack trace', async () => {
      const mockSave = jest.fn().mockResolvedValue({});
      (ErrorLog as any).mockImplementation(() => ({
        save: mockSave,
      }));

      const errorData = {
        storeId: 'store-123',
        userId: 'user-123',
        errorType: 'ValidationError',
        message: 'Invalid input',
        stack: 'Error stack trace',
        requestUrl: '/api/v1/products',
        requestMethod: 'POST',
        requestBody: { title: '' },
        statusCode: 400,
      };

      await LoggingService.logError(errorData);

      expect(ErrorLog).toHaveBeenCalledWith(
        expect.objectContaining({
          errorType: 'ValidationError',
          message: 'Invalid input',
          stack: 'Error stack trace',
          statusCode: 400,
        })
      );
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe('logAnalyticsEvent', () => {
    it('should create an analytics event entry', async () => {
      const mockSave = jest.fn().mockResolvedValue({});
      (AnalyticsEvent as any).mockImplementation(() => ({
        save: mockSave,
      }));

      const eventData = {
        storeId: 'store-123',
        eventType: 'product_view' as const,
        sessionId: 'session-123',
        customerId: 'customer-123',
        metadata: {
          productId: 'product-123',
          category: 'Electronics',
        },
      };

      await LoggingService.logAnalyticsEvent(eventData);

      expect(AnalyticsEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          storeId: 'store-123',
          eventType: 'product_view',
          sessionId: 'session-123',
        })
      );
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe('logAdminAction', () => {
    it('should create an admin audit log entry', async () => {
      const mockSave = jest.fn().mockResolvedValue({});
      (AdminLog as any).mockImplementation(() => ({
        save: mockSave,
      }));

      const adminData = {
        adminId: 'admin-123',
        action: 'SUSPEND_STORE',
        targetType: 'store' as const,
        targetId: 'store-123',
        changes: {
          status: { from: 'ACTIVE', to: 'SUSPENDED' },
        },
        reason: 'Terms violation',
      };

      await LoggingService.logAdminAction(adminData);

      expect(AdminLog).toHaveBeenCalledWith(
        expect.objectContaining({
          adminId: 'admin-123',
          action: 'SUSPEND_STORE',
          targetType: 'store',
          targetId: 'store-123',
        })
      );
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe('queryActivityLogs', () => {
    it('should query activity logs with filters', async () => {
      const mockLogs = [
        { userId: 'user-123', action: 'CREATE_PRODUCT' },
        { userId: 'user-123', action: 'UPDATE_PRODUCT' },
      ];

      const mockFind = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            skip: jest.fn().mockReturnValue({
              lean: jest.fn().mockResolvedValue(mockLogs),
            }),
          }),
        }),
      });

      const mockCountDocuments = jest.fn().mockResolvedValue(2);

      (ActivityLog.find as jest.Mock) = mockFind;
      (ActivityLog.countDocuments as jest.Mock) = mockCountDocuments;

      const result = await LoggingService.queryActivityLogs({
        storeId: 'store-123',
        userId: 'user-123',
        limit: 50,
        skip: 0,
      });

      expect(result.logs).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(mockFind).toHaveBeenCalledWith(
        expect.objectContaining({
          storeId: 'store-123',
          userId: 'user-123',
        })
      );
    });

    it('should apply date range filters', async () => {
      const mockFind = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            skip: jest.fn().mockReturnValue({
              lean: jest.fn().mockResolvedValue([]),
            }),
          }),
        }),
      });

      const mockCountDocuments = jest.fn().mockResolvedValue(0);

      (ActivityLog.find as jest.Mock) = mockFind;
      (ActivityLog.countDocuments as jest.Mock) = mockCountDocuments;

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-12-31');

      await LoggingService.queryActivityLogs({
        storeId: 'store-123',
        startDate,
        endDate,
      });

      expect(mockFind).toHaveBeenCalledWith(
        expect.objectContaining({
          storeId: 'store-123',
          timestamp: {
            $gte: startDate,
            $lte: endDate,
          },
        })
      );
    });
  });

  describe('extractRequestMetadata', () => {
    it('should extract IP from x-forwarded-for header', () => {
      const req = {
        headers: {
          'x-forwarded-for': '192.168.1.1',
          'user-agent': 'Mozilla/5.0',
        },
        socket: {},
      } as any;

      const metadata = LoggingService.extractRequestMetadata(req);

      expect(metadata.ip).toBe('192.168.1.1');
      expect(metadata.userAgent).toBe('Mozilla/5.0');
    });

    it('should fallback to socket.remoteAddress if headers are missing', () => {
      const req = {
        headers: {},
        socket: {
          remoteAddress: '10.0.0.1',
        },
      } as any;

      const metadata = LoggingService.extractRequestMetadata(req);

      expect(metadata.ip).toBe('10.0.0.1');
      expect(metadata.userAgent).toBe('unknown');
    });
  });
});
