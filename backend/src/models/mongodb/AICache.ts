import mongoose, { Schema, Document } from 'mongoose';

export interface IAICache extends Document {
  storeId: string;
  cacheKey: string;
  prompt: string;
  response: string;
  aiModel: string;
  tokens: number;
  expiresAt: Date;
  createdAt: Date;
}

const AICacheSchema = new Schema<IAICache>(
  {
    storeId: {
      type: String,
      required: true,
      index: true,
    },
    cacheKey: {
      type: String,
      required: true,
      unique: true,
    },
    prompt: {
      type: String,
      required: true,
    },
    response: {
      type: String,
      required: true,
    },
    aiModel: {
      type: String,
      required: true,
    },
    tokens: {
      type: Number,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for cache lookups
AICacheSchema.index({ storeId: 1, cacheKey: 1 });

// TTL index for automatic cache expiration
AICacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AICache = mongoose.model<IAICache>('AICache', AICacheSchema);
