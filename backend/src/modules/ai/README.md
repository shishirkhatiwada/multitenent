# AI Features Module

This module provides AI-powered features for the e-commerce platform using OpenRouter API with the `allenai/olmo-3-32b-think:free` model.

## Features

### 1. Product Description Generation
Generate compelling product descriptions based on product title, category, and features.

**Endpoint:** `POST /api/v1/ai/generate-description`

**Request Body:**
```json
{
  "productTitle": "Wireless Bluetooth Headphones",
  "category": "Electronics",
  "features": [
    "Active Noise Cancellation",
    "30-hour battery life",
    "Premium sound quality"
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "description": "Experience premium audio with our Wireless Bluetooth Headphones..."
  },
  "message": "Product description generated successfully"
}
```

### 2. SEO Title Generation
Generate SEO-optimized product titles with relevant keywords.

**Endpoint:** `POST /api/v1/ai/generate-seo-title`

**Request Body:**
```json
{
  "productTitle": "Wireless Headphones",
  "category": "Electronics",
  "keywords": ["bluetooth", "noise cancelling", "wireless"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "seoTitle": "Wireless Bluetooth Noise Cancelling Headphones - Premium Audio"
  },
  "message": "SEO title generated successfully"
}
```

### 3. Category Suggestion
Suggest appropriate categories for a product based on its title and description.

**Endpoint:** `POST /api/v1/ai/suggest-category`

**Request Body:**
```json
{
  "productTitle": "Wireless Bluetooth Headphones",
  "productDescription": "Premium over-ear headphones with active noise cancellation"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "suggestions": ["Electronics", "Audio", "Headphones"]
  },
  "message": "Category suggestions generated successfully"
}
```

## Caching

All AI responses are automatically cached in MongoDB for 30 days to:
- Reduce API costs
- Improve response times
- Ensure consistent results for identical requests

Cache keys are generated using SHA-256 hashing of the request parameters.

## Configuration

Set the following environment variable in your `.env` file:

```bash
OPENROUTER_API=sk-or-v1-your-api-key-here
```

## Authentication

All AI endpoints require:
1. Valid JWT authentication token
2. Tenant context (storeId from subdomain)

## Error Handling

Common error responses:

**Missing API Key:**
```json
{
  "success": false,
  "error": {
    "code": "GENERATION_FAILED",
    "message": "OpenRouter API key not configured"
  }
}
```

**Missing Required Fields:**
```json
{
  "success": false,
  "error": {
    "code": "PRODUCT_TITLE_REQUIRED",
    "message": "Product title is required"
  }
}
```

**No Categories Available:**
```json
{
  "success": false,
  "error": {
    "code": "NO_CATEGORIES",
    "message": "No categories available. Please create categories first."
  }
}
```

## Usage Example

```typescript
// Generate product description
const response = await fetch('/api/v1/ai/generate-description', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${accessToken}`
  },
  body: JSON.stringify({
    productTitle: 'Wireless Bluetooth Headphones',
    category: 'Electronics',
    features: ['Active Noise Cancellation', '30-hour battery life']
  })
});

const data = await response.json();
console.log(data.data.description);
```

### 4. AI Chatbot Per Store

Intelligent chatbot that provides personalized assistance to customers based on store-specific data including products, categories, and policies.

**Endpoint:** `POST /api/v1/ai/chatbot/message`

**Request Body:**
```json
{
  "message": "What headphones do you have in stock?",
  "sessionId": "unique-session-id-123",
  "customerId": "optional-customer-id"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "response": "We have several headphones in stock! Here are some options...",
    "sessionId": "unique-session-id-123"
  },
  "message": "Message processed successfully"
}
```

**Get Conversation History:**
`GET /api/v1/ai/chatbot/history/:sessionId`

**Response:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "role": "user",
        "content": "What headphones do you have?",
        "timestamp": "2024-12-05T10:30:00Z"
      },
      {
        "role": "assistant",
        "content": "We have several headphones in stock...",
        "timestamp": "2024-12-05T10:30:02Z"
      }
    ]
  },
  "message": "Conversation history retrieved successfully"
}
```

**Clear Conversation:**
`DELETE /api/v1/ai/chatbot/history/:sessionId`

#### Chatbot Features

1. **Store-Specific Context**: Automatically trained on:
   - Store name and information
   - Active products with descriptions, prices, and availability
   - Product categories
   - Store policies (when available)

2. **Conversation Memory**: 
   - Maintains conversation history per session
   - Remembers context from previous messages
   - Stores up to 10 recent messages for context

3. **Smart Caching**:
   - Caches similar responses to reduce API costs
   - Cache considers recent conversation context
   - 30-day cache expiration

4. **Session Management**:
   - 7-day conversation expiration
   - Automatic cleanup of old conversations
   - Optional customer ID tracking

5. **Capabilities**:
   - Product recommendations
   - Availability checks
   - Price information
   - Category browsing
   - General store assistance

#### Authentication

Chatbot endpoints are **public** (no authentication required) but require tenant context:
- Tenant middleware extracts storeId from subdomain
- Each store has isolated chatbot context
- Conversations are scoped to store

#### Usage Example

```typescript
// Initialize chatbot session
const sessionId = crypto.randomUUID();

// Send message
const response = await fetch('/api/v1/ai/chatbot/message', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    message: 'What products do you recommend for gaming?',
    sessionId: sessionId
  })
});

const data = await response.json();
console.log(data.data.response);

// Get conversation history
const history = await fetch(`/api/v1/ai/chatbot/history/${sessionId}`);
const historyData = await history.json();
console.log(historyData.data.messages);

// Clear conversation when done
await fetch(`/api/v1/ai/chatbot/history/${sessionId}`, {
  method: 'DELETE'
});
```

## Requirements Validation

This module validates the following requirements:
- **15.1**: AI product description generation
- **15.2**: AI SEO title generation
- **15.3**: AI category suggestion
- **15.4**: AI response caching in MongoDB
- **Task 20.5**: AI Chatbot per store with context, memory, and caching
