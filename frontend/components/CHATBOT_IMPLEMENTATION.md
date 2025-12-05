# AI Chatbot Implementation

This document describes the two AI chatbot implementations in the platform.

## Overview

The platform includes **two separate chatbot widgets** that use the same backend AI service but serve different purposes:

1. **Storefront Chatbot** - For customers shopping on stores
2. **Dashboard Chatbot** - For store owners managing their stores

Both chatbots are powered by the OpenRouter AI API (using `allenai/olmo-3-32b-think:free` model) and include conversation memory and caching.

---

## 1. Storefront Chatbot

### Location
`frontend/components/storefront/ChatbotWidget.tsx`

### Purpose
Helps **customers** while they shop by:
- Answering product questions
- Providing product recommendations
- Checking availability and pricing
- Helping find specific items
- Explaining store policies

### Features
- ✅ Floating button in bottom-right corner (blue theme)
- ✅ Minimizable chat window
- ✅ Conversation history with timestamps
- ✅ Session persistence (localStorage)
- ✅ Typing indicators
- ✅ Mobile responsive
- ✅ Clear conversation option
- ✅ Auto-scroll to latest message

### Integration
Automatically included in all storefront pages via `StorefrontLayout`:

```tsx
// frontend/components/storefront/StorefrontLayout.tsx
import { ChatbotWidget } from "./ChatbotWidget";

export function StorefrontLayout({ children }) {
  return (
    <div>
      <Header />
      <main>{children}</main>
      <Footer />
      <ChatbotWidget /> {/* Chatbot available on all pages */}
    </div>
  );
}
```

### Backend Context
The chatbot is trained on:
- Store name and URL
- All active products (title, description, price, inventory)
- Product categories
- Store-specific information

### Session Management
- Session ID stored in `localStorage` as `chatbot-session-id`
- Conversations persist across page reloads
- Each session expires after 7 days (backend)

---

## 2. Dashboard Chatbot

### Location
`frontend/components/dashboard/DashboardChatbot.tsx`

### Purpose
Helps **store owners** manage their stores by:
- Explaining platform features
- Guiding through store management tasks
- Answering questions about products, orders, analytics
- Providing best practices and tips
- Helping troubleshoot issues

### Features
- ✅ Floating button in bottom-right corner (purple/blue gradient theme)
- ✅ Minimizable chat window
- ✅ Quick question buttons for common tasks
- ✅ Conversation history with timestamps
- ✅ Session persistence (localStorage)
- ✅ Typing indicators
- ✅ Mobile responsive
- ✅ Clear conversation option
- ✅ Auto-scroll to latest message

### Quick Questions
Pre-defined questions for common tasks:
- "How do I add a new product?"
- "How can I manage my inventory?"
- "How do I create a discount code?"
- "How can I view my sales analytics?"

### Integration
Automatically included in all dashboard pages via `DashboardLayout`:

```tsx
// frontend/app/(dashboard)/layout.tsx
import { DashboardChatbot } from "@/components/dashboard";

export default function DashboardLayout({ children }) {
  return (
    <AuthGuard>
      <div>
        <Sidebar />
        <Topbar />
        <main>{children}</main>
        <DashboardChatbot /> {/* Chatbot available on all dashboard pages */}
      </div>
    </AuthGuard>
  );
}
```

### Backend Context
The chatbot is trained on:
- Store management features
- Platform capabilities
- Store-specific data (products, orders, customers)
- Best practices for e-commerce

### Session Management
- Session ID stored in `localStorage` as `dashboard-chatbot-session-id`
- Separate from storefront chatbot sessions
- Conversations persist across page reloads
- Each session expires after 7 days (backend)

---

## API Integration

Both chatbots use the same API endpoint:

```typescript
// frontend/lib/api.ts
export const aiApi = {
  chatbot: (data: { message: string; conversationId?: string }) =>
    api.post<ApiResponse>("/ai/chatbot/message", data),
};
```

### Backend Endpoint
```
POST /api/v1/ai/chatbot/message
```

**Request:**
```json
{
  "message": "What products do you have?",
  "conversationId": "session-1234567890-abc123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "response": "We have a variety of products including...",
    "sessionId": "session-1234567890-abc123"
  }
}
```

---

## Styling Differences

### Storefront Chatbot
- **Primary Color:** Blue (`bg-blue-600`)
- **Icon:** MessageCircle
- **Theme:** Clean, customer-friendly
- **Position:** Bottom-right, z-index 50

### Dashboard Chatbot
- **Primary Color:** Purple-Blue Gradient (`from-purple-600 to-blue-600`)
- **Icon:** Sparkles (✨)
- **Theme:** Professional, feature-rich
- **Position:** Bottom-right, z-index 40 (below storefront if both present)

---

## Technical Details

### State Management
Both chatbots use React hooks for state:
- `useState` for messages, loading, open/minimized states
- `useEffect` for session initialization and auto-scroll
- `useRef` for message container scrolling

### Message Format
```typescript
interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}
```

### Session ID Format
- Storefront: `session-{timestamp}-{random}`
- Dashboard: `dashboard-session-{timestamp}-{random}`

### Caching
The backend caches AI responses to:
- Reduce API costs
- Improve response times
- Handle similar questions efficiently

Cache expires after 30 days.

---

## Future Enhancements

Potential improvements:
1. **Voice Input** - Add speech-to-text for hands-free interaction
2. **Rich Media** - Support images, product cards in responses
3. **Suggested Actions** - Quick action buttons (e.g., "Add to cart")
4. **Conversation Export** - Download chat history
5. **Multilingual Support** - Detect and respond in user's language
6. **Sentiment Analysis** - Track customer satisfaction
7. **Proactive Messages** - Trigger chatbot based on user behavior
8. **Integration with Live Chat** - Escalate to human support

---

## Testing

To test the chatbots:

1. **Storefront Chatbot:**
   - Visit any storefront page
   - Click the blue chat button in bottom-right
   - Ask questions about products

2. **Dashboard Chatbot:**
   - Login as a store owner
   - Visit any dashboard page
   - Click the purple/blue gradient button in bottom-right
   - Try the quick questions or ask custom questions

---

## Troubleshooting

### Chatbot not appearing
- Check if `OPENROUTER_API` key is configured in backend `.env`
- Verify the chatbot component is imported in the layout
- Check browser console for errors

### Responses not working
- Verify backend API is running
- Check network tab for API errors
- Ensure store has products (for storefront chatbot)
- Check OpenRouter API quota/limits

### Session not persisting
- Check localStorage is enabled in browser
- Verify session ID is being stored
- Check for localStorage quota issues

---

## Performance Considerations

- **Lazy Loading:** Chatbot only loads when button is clicked
- **Debouncing:** Could add debouncing to prevent rapid API calls
- **Message Limits:** Backend limits conversation history to last 10 messages
- **Token Limits:** AI responses limited to 500 tokens
- **Caching:** Reduces redundant API calls for similar questions

---

## Security

- ✅ Session IDs are client-generated (no sensitive data)
- ✅ All API calls require authentication
- ✅ Tenant isolation ensures store data privacy
- ✅ Rate limiting on backend prevents abuse
- ✅ Input sanitization prevents injection attacks

---

## Accessibility

Both chatbots include:
- ✅ ARIA labels for screen readers
- ✅ Keyboard navigation support (Enter to send)
- ✅ Focus management
- ✅ High contrast text
- ✅ Responsive design for all screen sizes

---

## Conclusion

The dual chatbot implementation provides comprehensive AI assistance for both customers and store owners, enhancing the user experience across the entire platform. The chatbots are production-ready, fully integrated, and designed for scalability.
