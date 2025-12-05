import mongoose, { Schema, Document } from 'mongoose';

export type AnalyticsEventType = 
  | 'page_view' 
  | 'product_view' 
  | 'add_to_cart' 
  | 'purchase' 
  | 'search';

export interface IAnalyticsEvent extends Document {
  storeId: string;
  eventType: AnalyticsEventType;
  sessionId: string;
  customerId?: string;
  metadata: {
    productId?: string;
    category?: string;
    searchQuery?: string;
    revenue?: number;
    [key: string]: any;
  };
  timestamp: Date;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    storeId: {
      type: String,
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: ['page_view', 'product_view', 'add_to_cart', 'purchase', 'search'],
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    customerId: {
      type: String,
      index: true,
    },
    metadata: {
      productId: String,
      category: String,
      searchQuery: String,
      revenue: Number,
      type: Schema.Types.Mixed,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

// Compound indexes for analytics queries
AnalyticsEventSchema.index({ storeId: 1, eventType: 1, timestamp: -1 });
AnalyticsEventSchema.index({ storeId: 1, timestamp: -1 });
AnalyticsEventSchema.index({ storeId: 1, 'metadata.productId': 1, timestamp: -1 });

// TTL index to automatically delete old events after 90 days
AnalyticsEventSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

export const AnalyticsEvent = mongoose.model<IAnalyticsEvent>('AnalyticsEvent', AnalyticsEventSchema);
