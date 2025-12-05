import { Router } from 'express';
import { AIController } from './ai.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { tenantMiddleware } from '../../middleware/tenant.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
  generateDescriptionSchema,
  generateSEOTitleSchema,
  suggestCategorySchema,
  chatbotMessageSchema,
  chatbotHistorySchema,
} from './ai.validation';

const router = Router();
const aiController = new AIController();

/**
 * @route   POST /api/v1/ai/generate-description
 * @desc    Generate product description using AI
 * @access  Private (Store Owner)
 */
router.post(
  '/generate-description',
  authenticate,
  tenantMiddleware,
  validate(generateDescriptionSchema),
  aiController.generateDescription.bind(aiController)
);

/**
 * @route   POST /api/v1/ai/generate-seo-title
 * @desc    Generate SEO-optimized title using AI
 * @access  Private (Store Owner)
 */
router.post(
  '/generate-seo-title',
  authenticate,
  tenantMiddleware,
  validate(generateSEOTitleSchema),
  aiController.generateSEOTitle.bind(aiController)
);

/**
 * @route   POST /api/v1/ai/suggest-category
 * @desc    Suggest category for product using AI
 * @access  Private (Store Owner)
 */
router.post(
  '/suggest-category',
  authenticate,
  tenantMiddleware,
  validate(suggestCategorySchema),
  aiController.suggestCategory.bind(aiController)
);

/**
 * @route   POST /api/v1/ai/chatbot/message
 * @desc    Send message to AI chatbot
 * @access  Private (requires authentication for localhost)
 */
router.post(
  '/chatbot/message',
  authenticate,
  tenantMiddleware,
  validate(chatbotMessageSchema),
  aiController.sendChatbotMessage.bind(aiController)
);

/**
 * @route   GET /api/v1/ai/chatbot/history/:sessionId
 * @desc    Get chatbot conversation history
 * @access  Private (requires authentication for localhost)
 */
router.get(
  '/chatbot/history/:sessionId',
  authenticate,
  tenantMiddleware,
  validate(chatbotHistorySchema),
  aiController.getConversationHistory.bind(aiController)
);

/**
 * @route   DELETE /api/v1/ai/chatbot/history/:sessionId
 * @desc    Clear chatbot conversation history
 * @access  Private (requires authentication for localhost)
 */
router.delete(
  '/chatbot/history/:sessionId',
  authenticate,
  tenantMiddleware,
  validate(chatbotHistorySchema),
  aiController.clearConversation.bind(aiController)
);

export default router;
