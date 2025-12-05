import mongoose, { Schema, Document } from 'mongoose';

export type AdminLogTargetType = 'store' | 'user' | 'subscription' | 'platform';

export interface IAdminLog extends Document {
  adminId: string;
  action: string;
  targetType: AdminLogTargetType;
  targetId: string;
  changes: Record<string, any>;
  reason?: string;
  timestamp: Date;
}

const AdminLogSchema = new Schema<IAdminLog>(
  {
    adminId: {
      type: String,
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      required: true,
      enum: ['store', 'user', 'subscription', 'platform'],
      index: true,
    },
    targetId: {
      type: String,
      required: true,
      index: true,
    },
    changes: {
      type: Schema.Types.Mixed,
      required: true,
    },
    reason: {
      type: String,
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

// Compound indexes for admin audit queries
AdminLogSchema.index({ adminId: 1, timestamp: -1 });
AdminLogSchema.index({ targetType: 1, targetId: 1, timestamp: -1 });
AdminLogSchema.index({ action: 1, timestamp: -1 });

export const AdminLog = mongoose.model<IAdminLog>('AdminLog', AdminLogSchema);
