import crypto from 'crypto';
import { AICache } from '../../models/mongodb/AICache';
import { ChatbotConversation, IChatMessage } from '../../models/mongodb/ChatbotConversation';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface GenerateDescriptionDto {
  productTitle: string;
  category?: string;
  features?: string[];
}

export interface GenerateSEOTitleDto {
  productTitle: string;
  category?: string;
  keywords?: string[];
}

export interface SuggestCategoryDto {
  productTitle: string;
  productDescription?: string;
}

export interface ChatbotMessageDto {
  message: string;
  sessionId: string;
  customerId?: string;
}

export class AIService {
  private apiKey: string;
  private apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
  private model = 'amazon/nova-2-lite-v1:free'; // Amazon Nova free model
  private cacheExpiryDays = 30;

  constructor() {
    this.apiKey = process.env.OPENROUTER_API || '';
    if (!this.apiKey) {
      console.warn('OPENROUTER_API key not configured');
    }
  }

  /**
   * Generate a cache key from input data
   */
  private generateCacheKey(type: string, data: any): string {
    const dataString = JSON.stringify(data);
    const hash = crypto.createHash('sha256').update(`${type}:${dataString}`).digest('hex');
    return `${type}:${hash}`;
  }

  /**
   * Check cache for existing AI response
   */
  private async checkCache(storeId: string, cacheKey: string): Promise<string | null> {
    try {
      const cached = await AICache.findOne({
        storeId,
        cacheKey,
        expiresAt: { $gt: new Date() },
      });

      if (cached) {
        return cached.response;
      }

      return null;
    } catch (error) {
      console.error('Cache check error:', error);
      return null;
    }
  }

  /**
   * Save AI response to cache
   */
  private async saveToCache(
    storeId: string,
    cacheKey: string,
    prompt: string,
    response: string,
    tokens: number
  ): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + this.cacheExpiryDays);

      await AICache.findOneAndUpdate(
        { storeId, cacheKey },
        {
          storeId,
          cacheKey,
          prompt,
          response,
          aiModel: this.model,
          tokens,
          expiresAt,
        },
        { upsert: true, new: true }
      );
    } catch (error) {
      console.error('Cache save error:', error);
    }
  }

  /**
   * Call OpenRouter API
   */
  private async callOpenRouter(prompt: string): Promise<{ response: string; tokens: number }> {
    if (!this.apiKey) {
      throw new Error('OpenRouter API key not configured');
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
          'HTTP-Referer': process.env.BACKEND_URL || 'http://localhost:5000',
          'X-Title': 'E-commerce SaaS Platform',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenRouter API error: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data: any = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      const tokens = data.usage?.total_tokens || 0;

      return { response: content.trim(), tokens };
    } catch (error) {
      console.error('OpenRouter API call error:', error);
      throw new Error('Failed to generate AI response');
    }
  }

  /**
   * Generate product description using AI
   */
  async generateProductDescription(
    storeId: string,
    data: GenerateDescriptionDto
  ): Promise<string> {
    const cacheKey = this.generateCacheKey('description', data);

    // Check cache first
    const cached = await this.checkCache(storeId, cacheKey);
    if (cached) {
      return cached;
    }

    // Build prompt
    let prompt = `Generate a compelling product description for an e-commerce store.\n\n`;
    prompt += `Product Title: ${data.productTitle}\n`;

    if (data.category) {
      prompt += `Category: ${data.category}\n`;
    }

    if (data.features && data.features.length > 0) {
      prompt += `Key Features:\n${data.features.map((f) => `- ${f}`).join('\n')}\n`;
    }

    prompt += `\nWrite a 2-3 paragraph product description that is engaging, informative, and persuasive. Focus on benefits and use cases. Keep it concise and professional.`;

    // Call AI
    const { response, tokens } = await this.callOpenRouter(prompt);

    // Save to cache
    await this.saveToCache(storeId, cacheKey, prompt, response, tokens);

    return response;
  }

  /**
   * Generate SEO-optimized title using AI
   */
  async generateSEOTitle(storeId: string, data: GenerateSEOTitleDto): Promise<string> {
    const cacheKey = this.generateCacheKey('seo-title', data);

    // Check cache first
    const cached = await this.checkCache(storeId, cacheKey);
    if (cached) {
      return cached;
    }

    // Build prompt
    let prompt = `Generate an SEO-optimized product title for an e-commerce store.\n\n`;
    prompt += `Original Title: ${data.productTitle}\n`;

    if (data.category) {
      prompt += `Category: ${data.category}\n`;
    }

    if (data.keywords && data.keywords.length > 0) {
      prompt += `Target Keywords: ${data.keywords.join(', ')}\n`;
    }

    prompt += `\nCreate a single SEO-friendly title (50-60 characters) that includes relevant keywords and is compelling for search engines. Return ONLY the title, nothing else.`;

    // Call AI
    const { response, tokens } = await this.callOpenRouter(prompt);

    // Save to cache
    await this.saveToCache(storeId, cacheKey, prompt, response, tokens);

    return response;
  }

  /**
   * Suggest category for a product using AI
   */
  async suggestCategory(
    storeId: string,
    data: SuggestCategoryDto,
    availableCategories: string[]
  ): Promise<string[]> {
    const cacheKey = this.generateCacheKey('category-suggestion', {
      ...data,
      categories: availableCategories,
    });

    // Check cache first
    const cached = await this.checkCache(storeId, cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        // If parsing fails, continue to generate new response
      }
    }

    // Build prompt
    let prompt = `Suggest the most appropriate category for this product from the available categories.\n\n`;
    prompt += `Product Title: ${data.productTitle}\n`;

    if (data.productDescription) {
      prompt += `Product Description: ${data.productDescription}\n`;
    }

    prompt += `\nAvailable Categories:\n${availableCategories.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n`;
    prompt += `\nReturn ONLY a JSON array with 1-3 most suitable category names from the list above, ordered by relevance. Example: ["Electronics", "Computers"]`;

    // Call AI
    const { response, tokens } = await this.callOpenRouter(prompt);

    // Parse response
    let suggestions: string[] = [];
    try {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\[.*\]/s);
      if (jsonMatch) {
        suggestions = JSON.parse(jsonMatch[0]);
      } else {
        // Fallback: try to parse the whole response
        suggestions = JSON.parse(response);
      }

      // Filter to only include valid categories
      suggestions = suggestions.filter((s) => availableCategories.includes(s));

      // Limit to 3 suggestions
      suggestions = suggestions.slice(0, 3);
    } catch (error) {
      console.error('Failed to parse category suggestions:', error);
      // Return empty array if parsing fails
      suggestions = [];
    }

    // Save to cache
    await this.saveToCache(storeId, cacheKey, prompt, JSON.stringify(suggestions), tokens);

    return suggestions;
  }

  /**
   * Build chatbot context from store data
   */
  private async buildChatbotContext(storeId: string): Promise<string> {
    try {
      // Get store information
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        include: {
          products: {
            where: { status: 'ACTIVE' },
            take: 50, // Limit to avoid token overflow
            include: {
              category: true,
              variants: {
                take: 3,
              },
            },
          },
          categories: true,
        },
      });

      if (!store) {
        return 'Store information not available.';
      }

      let context = `You are a helpful AI assistant for ${store.name}, an online store.\n\n`;

      // Add store information
      context += `Store Name: ${store.name}\n`;
      context += `Store URL: ${store.subdomain}.myapp.com\n\n`;

      // Add categories
      if (store.categories.length > 0) {
        context += `Available Categories:\n`;
        store.categories.forEach((cat) => {
          context += `- ${cat.name}${cat.description ? ': ' + cat.description : ''}\n`;
        });
        context += '\n';
      }

      // Add products
      if (store.products.length > 0) {
        context += `Available Products (showing ${store.products.length}):\n`;
        store.products.forEach((product) => {
          context += `\nProduct: ${product.title}\n`;
          if (product.description) {
            context += `Description: ${product.description.substring(0, 200)}${product.description.length > 200 ? '...' : ''}\n`;
          }
          if (product.category) {
            context += `Category: ${product.category.name}\n`;
          }
          if (product.variants.length > 0) {
            const prices = product.variants.map((v) => Number(v.price));
            const minPrice = Math.min(...prices);
            const maxPrice = Math.max(...prices);
            if (minPrice === maxPrice) {
              context += `Price: $${minPrice}\n`;
            } else {
              context += `Price Range: $${minPrice} - $${maxPrice}\n`;
            }
            const totalInventory = product.variants.reduce((sum, v) => sum + v.inventory, 0);
            context += `In Stock: ${totalInventory > 0 ? 'Yes' : 'No'}\n`;
          }
        });
        context += '\n';
      }

      context += `\nYour role is to:\n`;
      context += `- Help customers find products they're looking for\n`;
      context += `- Answer questions about products, pricing, and availability\n`;
      context += `- Provide recommendations based on customer needs\n`;
      context += `- Be friendly, helpful, and professional\n`;
      context += `- If you don't know something, be honest and suggest contacting customer support\n\n`;

      return context;
    } catch (error) {
      console.error('Error building chatbot context:', error);
      return 'Store information temporarily unavailable.';
    }
  }

  /**
   * Get or create conversation
   */
  private async getOrCreateConversation(
    storeId: string,
    sessionId: string,
    customerId?: string
  ): Promise<any> {
    try {
      let conversation = await ChatbotConversation.findOne({
        storeId,
        sessionId,
      });

      if (!conversation) {
        // Create new conversation with 7-day expiry
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        // Build initial context
        const context = await this.buildChatbotContext(storeId);

        conversation = await ChatbotConversation.create({
          storeId,
          sessionId,
          customerId,
          messages: [
            {
              role: 'system',
              content: context,
              timestamp: new Date(),
            },
          ],
          metadata: {},
          expiresAt,
        });
      }

      return conversation;
    } catch (error) {
      console.error('Error getting/creating conversation:', error);
      throw new Error('Failed to initialize conversation');
    }
  }

  /**
   * Send message to chatbot and get response
   */
  async sendChatbotMessage(
    storeId: string,
    data: ChatbotMessageDto,
    metadata?: { userAgent?: string; ip?: string }
  ): Promise<{ response: string; sessionId: string }> {
    try {
      // Get or create conversation
      const conversation = await this.getOrCreateConversation(
        storeId,
        data.sessionId,
        data.customerId
      );

      // Add user message to conversation
      const userMessage: IChatMessage = {
        role: 'user',
        content: data.message,
        timestamp: new Date(),
      };

      conversation.messages.push(userMessage);

      // Update metadata if provided
      if (metadata) {
        conversation.metadata = {
          ...conversation.metadata,
          ...metadata,
        };
      }

      // Check cache for similar recent messages
      const cacheKey = this.generateCacheKey('chatbot', {
        storeId,
        message: data.message,
        recentContext: conversation.messages.slice(-3).map((m: IChatMessage) => m.content).join('|'),
      });

      const cached = await this.checkCache(storeId, cacheKey);
      if (cached) {
        // Add cached response to conversation
        const assistantMessage: IChatMessage = {
          role: 'assistant',
          content: cached,
          timestamp: new Date(),
        };
        conversation.messages.push(assistantMessage);
        await conversation.save();

        return {
          response: cached,
          sessionId: data.sessionId,
        };
      }

      // Prepare messages for API call (limit to last 10 messages + system message)
      const systemMessage = conversation.messages.find((m: IChatMessage) => m.role === 'system');
      const recentMessages = conversation.messages
        .filter((m: IChatMessage) => m.role !== 'system')
        .slice(-10);

      const messagesToSend = [
        ...(systemMessage ? [{ role: systemMessage.role, content: systemMessage.content }] : []),
        ...recentMessages.map((m: IChatMessage) => ({ role: m.role, content: m.content })),
      ];

      // Call OpenRouter API with conversation history
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
          'HTTP-Referer': process.env.BACKEND_URL || 'http://localhost:5000',
          'X-Title': 'E-commerce SaaS Platform',
        },
        body: JSON.stringify({
          model: this.model,
          messages: messagesToSend,
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenRouter API error: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const responseData: any = await response.json();
      const assistantResponse = responseData.choices?.[0]?.message?.content || 'I apologize, but I could not generate a response. Please try again.';
      const tokens = responseData.usage?.total_tokens || 0;

      // Add assistant response to conversation
      const assistantMessage: IChatMessage = {
        role: 'assistant',
        content: assistantResponse.trim(),
        timestamp: new Date(),
      };

      conversation.messages.push(assistantMessage);
      await conversation.save();

      // Cache the response
      await this.saveToCache(
        storeId,
        cacheKey,
        data.message,
        assistantResponse.trim(),
        tokens
      );

      return {
        response: assistantResponse.trim(),
        sessionId: data.sessionId,
      };
    } catch (error) {
      console.error('Chatbot message error:', error);
      throw new Error('Failed to process chatbot message');
    }
  }

  /**
   * Get conversation history
   */
  async getConversationHistory(
    storeId: string,
    sessionId: string
  ): Promise<IChatMessage[]> {
    try {
      const conversation = await ChatbotConversation.findOne({
        storeId,
        sessionId,
      });

      if (!conversation) {
        return [];
      }

      // Return all messages except system message
      return conversation.messages.filter((m) => m.role !== 'system');
    } catch (error) {
      console.error('Error getting conversation history:', error);
      return [];
    }
  }

  /**
   * Clear conversation history
   */
  async clearConversation(storeId: string, sessionId: string): Promise<void> {
    try {
      await ChatbotConversation.deleteOne({
        storeId,
        sessionId,
      });
    } catch (error) {
      console.error('Error clearing conversation:', error);
      throw new Error('Failed to clear conversation');
    }
  }
}
