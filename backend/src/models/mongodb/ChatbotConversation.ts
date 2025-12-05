import mongoose, { Schema, Document } from 'mongoose';

export interface IChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface IChatbotConversation extends Document {
  storeId: string;
  sessionId: string;
  customerId?: string;
  messages: IChatMessage[];
  metadata: {
    userAgent?: string;
    ip?: string;
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const ChatbotConversationSchema = new Schema<IChatbotConversation>(
  {
    storeId: {
      type: String,
      required: true,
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
    messages: {
      type: [ChatMessageSchema],
      default: [],
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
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

// Compound index for conversation lookups
ChatbotConversationSchema.index({ storeId: 1, sessionId: 1 });

// TTL index for automatic conversation expiration (7 days)
ChatbotConversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ChatbotConversation = mongoose.model<IChatbotConversation>(
  'ChatbotConversation',
  ChatbotConversationSchema
);
