import { Request, Response } from 'express';
import { AIService } from './ai.service';
import { CategoryService } from '../categories/categories.service';

const aiService = new AIService();
const categoryService = new CategoryService();

export class AIController {
  /**
   * Generate product description
   * POST /api/v1/ai/generate-description
   */
  async generateDescription(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const { productTitle, category, features } = req.body;

      if (!productTitle) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PRODUCT_TITLE_REQUIRED',
            message: 'Product title is required',
          },
        });
      }

      const description = await aiService.generateProductDescription(storeId, {
        productTitle,
        category,
        features,
      });

      return res.status(200).json({
        success: true,
        data: {
          description,
        },
        message: 'Product description generated successfully',
      });
    } catch (error: any) {
      console.error('Generate description error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GENERATION_FAILED',
          message: error.message || 'Failed to generate product description',
        },
      });
    }
  }

  /**
   * Generate SEO title
   * POST /api/v1/ai/generate-seo-title
   */
  async generateSEOTitle(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const { productTitle, category, keywords } = req.body;

      if (!productTitle) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PRODUCT_TITLE_REQUIRED',
            message: 'Product title is required',
          },
        });
      }

      const seoTitle = await aiService.generateSEOTitle(storeId, {
        productTitle,
        category,
        keywords,
      });

      return res.status(200).json({
        success: true,
        data: {
          seoTitle,
        },
        message: 'SEO title generated successfully',
      });
    } catch (error: any) {
      console.error('Generate SEO title error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GENERATION_FAILED',
          message: error.message || 'Failed to generate SEO title',
        },
      });
    }
  }

  /**
   * Suggest category for product
   * POST /api/v1/ai/suggest-category
   */
  async suggestCategory(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const { productTitle, productDescription } = req.body;

      if (!productTitle) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PRODUCT_TITLE_REQUIRED',
            message: 'Product title is required',
          },
        });
      }

      // Get available categories for the store
      const categories = await categoryService.getCategories(storeId);
      const categoryNames = categories.map((c) => c.name);

      if (categoryNames.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'NO_CATEGORIES',
            message: 'No categories available. Please create categories first.',
          },
        });
      }

      const suggestions = await aiService.suggestCategory(
        storeId,
        {
          productTitle,
          productDescription,
        },
        categoryNames
      );

      return res.status(200).json({
        success: true,
        data: {
          suggestions,
        },
        message: 'Category suggestions generated successfully',
      });
    } catch (error: any) {
      console.error('Suggest category error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'SUGGESTION_FAILED',
          message: error.message || 'Failed to suggest categories',
        },
      });
    }
  }

  /**
   * Send message to chatbot
   * POST /api/v1/ai/chatbot/message
   */
  async sendChatbotMessage(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const { message, sessionId, customerId } = req.body;

      if (!message || !sessionId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_INPUT',
            message: 'Message and sessionId are required',
          },
        });
      }

      // Extract metadata from request
      const metadata = {
        userAgent: req.headers['user-agent'],
        ip: req.ip || req.socket.remoteAddress,
      };

      const result = await aiService.sendChatbotMessage(
        storeId,
        {
          message,
          sessionId,
          customerId,
        },
        metadata
      );

      return res.status(200).json({
        success: true,
        data: result,
        message: 'Message processed successfully',
      });
    } catch (error: any) {
      console.error('Chatbot message error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'CHATBOT_ERROR',
          message: error.message || 'Failed to process chatbot message',
        },
      });
    }
  }

  /**
   * Get conversation history
   * GET /api/v1/ai/chatbot/history/:sessionId
   */
  async getConversationHistory(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const { sessionId } = req.params;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'SESSION_ID_REQUIRED',
            message: 'Session ID is required',
          },
        });
      }

      const history = await aiService.getConversationHistory(storeId, sessionId);

      return res.status(200).json({
        success: true,
        data: {
          messages: history,
        },
        message: 'Conversation history retrieved successfully',
      });
    } catch (error: any) {
      console.error('Get conversation history error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'HISTORY_ERROR',
          message: error.message || 'Failed to retrieve conversation history',
        },
      });
    }
  }

  /**
   * Clear conversation history
   * DELETE /api/v1/ai/chatbot/history/:sessionId
   */
  async clearConversation(req: Request, res: Response) {
    try {
      const storeId = req.tenant?.storeId;
      if (!storeId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'STORE_ID_REQUIRED',
            message: 'Store ID is required',
          },
        });
      }

      const { sessionId } = req.params;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'SESSION_ID_REQUIRED',
            message: 'Session ID is required',
          },
        });
      }

      await aiService.clearConversation(storeId, sessionId);

      return res.status(200).json({
        success: true,
        data: null,
        message: 'Conversation cleared successfully',
      });
    } catch (error: any) {
      console.error('Clear conversation error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'CLEAR_ERROR',
          message: error.message || 'Failed to clear conversation',
        },
      });
    }
  }
}
