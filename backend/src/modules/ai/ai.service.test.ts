import { AIService } from './ai.service';
import { AICache } from '../../models/mongodb/AICache';

// Mock the AICache model
jest.mock('../../models/mongodb/AICache');

// Mock fetch
global.fetch = jest.fn();

describe('AIService', () => {
  let aiService: AIService;
  const mockStoreId = 'store-123';

  beforeEach(() => {
    aiService = new AIService();
    jest.clearAllMocks();
    process.env.OPENROUTER_API = 'test-api-key';
  });

  afterEach(() => {
    delete process.env.OPENROUTER_API;
  });

  describe('generateProductDescription', () => {
    it('should return cached description if available', async () => {
      const cachedDescription = 'This is a cached product description';
      
      (AICache.findOne as jest.Mock).mockResolvedValue({
        response: cachedDescription,
        expiresAt: new Date(Date.now() + 86400000), // 1 day from now
      });

      const result = await aiService.generateProductDescription(mockStoreId, {
        productTitle: 'Test Product',
      });

      expect(result).toBe(cachedDescription);
      expect(AICache.findOne).toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('should call OpenRouter API when cache miss', async () => {
      const generatedDescription = 'This is a generated product description';
      
      (AICache.findOne as jest.Mock).mockResolvedValue(null);
      (AICache.findOneAndUpdate as jest.Mock).mockResolvedValue({});
      
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: generatedDescription,
              },
            },
          ],
          usage: {
            total_tokens: 100,
          },
        }),
      });

      const result = await aiService.generateProductDescription(mockStoreId, {
        productTitle: 'Test Product',
        category: 'Electronics',
        features: ['Feature 1', 'Feature 2'],
      });

      expect(result).toBe(generatedDescription);
      expect(AICache.findOne).toHaveBeenCalled();
      expect(fetch).toHaveBeenCalled();
      expect(AICache.findOneAndUpdate).toHaveBeenCalled();
    });

    it('should throw error when API key is not configured', async () => {
      delete process.env.OPENROUTER_API;
      aiService = new AIService();
      
      (AICache.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        aiService.generateProductDescription(mockStoreId, {
          productTitle: 'Test Product',
        })
      ).rejects.toThrow('OpenRouter API key not configured');
    });
  });

  describe('generateSEOTitle', () => {
    it('should return cached SEO title if available', async () => {
      const cachedTitle = 'Cached SEO Title';
      
      (AICache.findOne as jest.Mock).mockResolvedValue({
        response: cachedTitle,
        expiresAt: new Date(Date.now() + 86400000),
      });

      const result = await aiService.generateSEOTitle(mockStoreId, {
        productTitle: 'Test Product',
      });

      expect(result).toBe(cachedTitle);
      expect(AICache.findOne).toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('should call OpenRouter API when cache miss', async () => {
      const generatedTitle = 'Generated SEO Title';
      
      (AICache.findOne as jest.Mock).mockResolvedValue(null);
      (AICache.findOneAndUpdate as jest.Mock).mockResolvedValue({});
      
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: generatedTitle,
              },
            },
          ],
          usage: {
            total_tokens: 50,
          },
        }),
      });

      const result = await aiService.generateSEOTitle(mockStoreId, {
        productTitle: 'Test Product',
        category: 'Electronics',
        keywords: ['wireless', 'bluetooth'],
      });

      expect(result).toBe(generatedTitle);
      expect(fetch).toHaveBeenCalled();
      expect(AICache.findOneAndUpdate).toHaveBeenCalled();
    });
  });

  describe('suggestCategory', () => {
    it('should return cached suggestions if available', async () => {
      const cachedSuggestions = ['Electronics', 'Audio'];
      
      (AICache.findOne as jest.Mock).mockResolvedValue({
        response: JSON.stringify(cachedSuggestions),
        expiresAt: new Date(Date.now() + 86400000),
      });

      const result = await aiService.suggestCategory(
        mockStoreId,
        {
          productTitle: 'Wireless Headphones',
        },
        ['Electronics', 'Audio', 'Accessories']
      );

      expect(result).toEqual(cachedSuggestions);
      expect(AICache.findOne).toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('should parse JSON array from AI response', async () => {
      (AICache.findOne as jest.Mock).mockResolvedValue(null);
      (AICache.findOneAndUpdate as jest.Mock).mockResolvedValue({});
      
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: '["Electronics", "Audio"]',
              },
            },
          ],
          usage: {
            total_tokens: 75,
          },
        }),
      });

      const result = await aiService.suggestCategory(
        mockStoreId,
        {
          productTitle: 'Wireless Headphones',
        },
        ['Electronics', 'Audio', 'Accessories']
      );

      expect(result).toEqual(['Electronics', 'Audio']);
      expect(fetch).toHaveBeenCalled();
    });

    it('should filter out invalid categories', async () => {
      (AICache.findOne as jest.Mock).mockResolvedValue(null);
      (AICache.findOneAndUpdate as jest.Mock).mockResolvedValue({});
      
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: '["Electronics", "InvalidCategory", "Audio"]',
              },
            },
          ],
          usage: {
            total_tokens: 75,
          },
        }),
      });

      const result = await aiService.suggestCategory(
        mockStoreId,
        {
          productTitle: 'Wireless Headphones',
        },
        ['Electronics', 'Audio', 'Accessories']
      );

      expect(result).toEqual(['Electronics', 'Audio']);
      expect(result).not.toContain('InvalidCategory');
    });

    it('should return empty array if parsing fails', async () => {
      (AICache.findOne as jest.Mock).mockResolvedValue(null);
      (AICache.findOneAndUpdate as jest.Mock).mockResolvedValue({});
      
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Invalid JSON response',
              },
            },
          ],
          usage: {
            total_tokens: 50,
          },
        }),
      });

      const result = await aiService.suggestCategory(
        mockStoreId,
        {
          productTitle: 'Wireless Headphones',
        },
        ['Electronics', 'Audio']
      );

      expect(result).toEqual([]);
    });
  });
});
