import mongoose, { Schema, Document } from 'mongoose';

export interface IErrorLog extends Document {
  storeId?: string;
  userId?: string;
  errorType: string;
  message: string;
  stack?: string;
  requestUrl: string;
  requestMethod: string;
  requestBody?: any;
  statusCode: number;
  timestamp: Date;
}

const ErrorLogSchema = new Schema<IErrorLog>(
  {
    storeId: {
      type: String,
      index: true,
    },
    userId: {
      type: String,
      index: true,
    },
    errorType: {
      type: String,
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
    },
    stack: {
      type: String,
    },
    requestUrl: {
      type: String,
      required: true,
    },
    requestMethod: {
      type: String,
      required: true,
    },
    requestBody: {
      type: Schema.Types.Mixed,
    },
    statusCode: {
      type: Number,
      required: true,
      index: true,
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

// Compound indexes for error analysis
ErrorLogSchema.index({ storeId: 1, timestamp: -1 });
ErrorLogSchema.index({ errorType: 1, timestamp: -1 });
ErrorLogSchema.index({ statusCode: 1, timestamp: -1 });

// TTL index to automatically delete old error logs after 30 days
ErrorLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 }); // 30 days

export const ErrorLog = mongoose.model<IErrorLog>('ErrorLog', ErrorLogSchema);
