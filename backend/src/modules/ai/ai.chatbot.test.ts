import { AIService } from './ai.service';
import { ChatbotConversation } from '../../models/mongodb/ChatbotConversation';
import { AICache } from '../../models/mongodb/AICache';

// Mock the MongoDB models
jest.mock('../../models/mongodb/ChatbotConversation');
jest.mock('../../models/mongodb/AICache');

// Mock fetch
global.fetch = jest.fn();

// Mock Prisma
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    store: {
      findUnique: jest.fn(),
    },
  };
  return {
    PrismaClient: jest.fn(() => mockPrisma),
  };
});

describe('AI Chatbot Service', () => {
  let aiService: AIService;
  const testStoreId = 'test-store-123';
  const testSessionId = 'test-session-456';

  beforeEach(() => {
    aiService = new AIService();
    jest.clearAllMocks();
    process.env.OPENROUTER_API = 'test-api-key';
  });

  afterEach(() => {
    delete process.env.OPENROUTER_API;
  });

  describe('Conversation Management', () => {
    it('should send message and get response from chatbot', async () => {
      const message = 'Hello, what products do you have?';
      const mockResponse = 'We have several great products available!';
      
      // Mock conversation not found (new conversation)
      (ChatbotConversation.findOne as jest.Mock).mockResolvedValue(null);
      
      // Mock conversation creation
      const mockConversation = {
        storeId: testStoreId,
        sessionId: testSessionId,
        messages: [
          {
            role: 'system',
            content: 'You are a helpful AI assistant for Test Store',
            timestamp: new Date(),
          },
        ],
        metadata: {},
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        save: jest.fn().mockResolvedValue(true),
        push: jest.fn(),
      };
      
      (ChatbotConversation.create as jest.Mock).mockResolvedValue(mockConversation);
      
      // Mock cache miss
      (AICache.findOne as jest.Mock).mockResolvedValue(null);
      (AICache.findOneAndUpdate as jest.Mock).mockResolvedValue({});
      
      // Mock OpenRouter API response
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: mockResponse,
              },
            },
          ],
          usage: {
            total_tokens: 150,
          },
        }),
      });

      const result = await aiService.sendChatbotMessage(
        testStoreId,
        {
          message,
          sessionId: testSessionId,
        }
      );

      expect(result).toHaveProperty('response');
      expect(result).toHaveProperty('sessionId');
      expect(result.sessionId).toBe(testSessionId);
      expect(result.response).toBe(mockResponse);
      expect(ChatbotConversation.create).toHaveBeenCalled();
      expect(fetch).toHaveBeenCalled();
    });

    it('should retrieve conversation history', async () => {
      const mockConversation = {
        storeId: testStoreId,
        sessionId: testSessionId,
        messages: [
          {
            role: 'system',
            content: 'System context',
            timestamp: new Date(),
          },
          {
            role: 'user',
            content: 'Hello',
            timestamp: new Date(),
          },
          {
            role: 'assistant',
            content: 'Hi there!',
            timestamp: new Date(),
          },
        ],
        metadata: {},
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      (ChatbotConversation.findOne as jest.Mock).mockResolvedValue(mockConversation);

      const history = await aiService.getConversationHistory(testStoreId, testSessionId);

      expect(history).toHaveLength(2); // Should exclude system message
      expect(history[0].role).toBe('user');
      expect(history[0].content).toBe('Hello');
      expect(history[1].role).toBe('assistant');
      expect(history[1].content).toBe('Hi there!');
    });

    it('should clear conversation', async () => {
      (ChatbotConversation.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      await aiService.clearConversation(testStoreId, testSessionId);

      expect(ChatbotConversation.deleteOne).toHaveBeenCalledWith({
        storeId: testStoreId,
        sessionId: testSessionId,
      });
    });

    it('should return empty array for non-existent conversation', async () => {
      (ChatbotConversation.findOne as jest.Mock).mockResolvedValue(null);

      const history = await aiService.getConversationHistory(
        testStoreId,
        'non-existent-session'
      );

      expect(history).toEqual([]);
    });

    it('should use cached response when available', async () => {
      const cachedResponse = 'This is a cached chatbot response';
      
      // Mock existing conversation
      const mockConversation = {
        storeId: testStoreId,
        sessionId: testSessionId,
        messages: [
          {
            role: 'system',
            content: 'System context',
            timestamp: new Date(),
          },
        ],
        metadata: {},
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        save: jest.fn().mockResolvedValue(true),
        push: jest.fn(),
      };
      
      (ChatbotConversation.findOne as jest.Mock).mockResolvedValue(mockConversation);
      
      // Mock cache hit
      (AICache.findOne as jest.Mock).mockResolvedValue({
        response: cachedResponse,
        expiresAt: new Date(Date.now() + 86400000),
      });

      const result = await aiService.sendChatbotMessage(
        testStoreId,
        {
          message: 'Test message',
          sessionId: testSessionId,
        }
      );

      expect(result.response).toBe(cachedResponse);
      expect(fetch).not.toHaveBeenCalled();
      expect(mockConversation.save).toHaveBeenCalled();
    });
  });
});
