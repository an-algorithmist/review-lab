# AI Chat Integration - Implementation Guide

## Overview
A comprehensive LLM-powered chat system integrated into the Enhanced Code Editor, similar to GitHub Copilot's Ask mode.

## Features Implemented

### 1. **AI Chat Panel** (`AIChatPanel.js`)
- **Collapsible Interface**: Slides in from the right side, can be toggled open/closed
- **Multi-Chat Support**: Create and manage multiple simultaneous chat conversations
- **File Context**: Add the currently open file as context to the conversation
- **Streaming Responses**: Real-time streaming of AI responses with pause capability
- **Message Editing**: Edit user messages and regenerate responses
- **Markdown & Code Formatting**: Properly renders code blocks and markdown

### 2. **Backend API** (`aiChatController.js`)
- **Streaming Support**: Uses OpenAI's streaming API for real-time responses
- **Pause/Cancel**: Active streams can be cancelled mid-generation
- **Context Management**: Handles file context injection into conversations
- **Error Handling**: Comprehensive error handling for API failures

### 3. **Routes** (`aiChatRoutes.js`)
- `POST /api/ai-chat/completions` - Create streaming chat completion
- `POST /api/ai-chat/completions/:requestId/cancel` - Cancel active stream

## Usage

### Opening the Chat Panel
1. Open the Enhanced Code Editor for any project
2. Look for the chat icon button on the right side of the screen
3. Click to open the AI Chat Panel

### Starting a Conversation
1. Type your question in the input box at the bottom
2. Press Enter to send (Shift+Enter for new line)
3. AI response will stream in real-time

### Adding File Context
1. Open a file in the editor
2. Click the "Add Context" button in the chat toolbar
3. The file will be referenced in subsequent messages
4. AI will have access to the file's content for context-aware responses

### Multi-Chat Management
1. Click the "+" button to create a new chat
2. Switch between chats using the tabs at the top
3. Delete chats using the "X" button (cannot delete the last chat)
4. Each chat maintains its own conversation history

### Pausing & Editing
1. **Pause Streaming**: Click "Pause" button while AI is responding
2. **Edit Messages**: Click "Edit" below any user message
3. **Regenerate**: After editing, the conversation continues from that point

### Clearing Conversations
- Click "Clear" button to remove all messages from current chat
- Useful for starting fresh while keeping other chats intact

## Configuration

### Environment Variables
Add to `/home/ani/Projects/APEX/.env`:
```env
OPENAI_API_KEY=your_openai_api_key_here
```

### AI Model Configuration
Default model: `gpt-4o-mini` (can be changed in `AIChatPanel.js`)

Parameters:
- Temperature: 0.7 (creativity level)
- Max Tokens: 2000 (maximum response length)

## Technical Implementation

### Frontend Components
```
client/src/components/ide/
├── AIChatPanel.js          # Main chat panel component
└── EnhancedCodeEditor.js   # Integrated with chat panel
```

### Backend Components
```
server/
├── controllers/
│   └── aiChatController.js # OpenAI API integration
└── routes/
    └── aiChatRoutes.js     # API endpoints
```

### State Management
- **Chat State**: Manages multiple conversations
- **Streaming State**: Tracks active streaming requests
- **Edit State**: Handles message editing workflow
- **File Context**: Maintains current file reference

### Key Features

#### 1. Streaming with Pause
```javascript
// Frontend uses Fetch API with AbortController
abortControllerRef.current = new AbortController();
fetch(url, { signal: abortControllerRef.current.signal });

// Pause by aborting
abortControllerRef.current.abort();
```

#### 2. Message Editing & Regeneration
- User can edit their previous messages
- System removes subsequent messages
- Regenerates response from edited point
- Maintains conversation coherence

#### 3. File Context Injection
```javascript
// Backend receives file context in messages array
{
  role: 'system',
  content: 'File context: filename.js\nPath: src/...\n\nUse this file...'
}
```

## UI/UX Design

### Color Scheme (VS Code Dark Theme)
- Background: `#1e1e1e`
- Sidebar: `#252526`
- Borders: `#808080`
- User Messages: `blue-600`
- AI Messages: `#2d2d30`
- Context Messages: `yellow-900/30` with border

### Layout
- **Width**: 384px (w-96)
- **Position**: Fixed right
- **Z-Index**: 40 (above editor, below modals)
- **Scroll**: Messages area scrollable, input fixed

### Responsive Design
- Chat button visible when panel closed
- Smooth transitions for open/close
- Proper overflow handling

## Best Practices

### For Users
1. **Add Context**: Use file context for code-specific questions
2. **Be Specific**: Clear questions get better answers
3. **Use Multi-Chat**: Separate conversations by topic
4. **Edit & Regenerate**: Refine questions for better responses

### For Developers
1. **API Key Security**: Never commit `.env` file
2. **Error Handling**: Check API responses and handle failures
3. **Rate Limiting**: Consider implementing rate limits for API calls
4. **Cost Management**: Monitor OpenAI API usage

## Troubleshooting

### Chat Not Opening
- Check browser console for errors
- Verify component is imported in EnhancedCodeEditor
- Check z-index conflicts with other UI elements

### API Errors
- Verify OPENAI_API_KEY is set in `.env`
- Check server logs for detailed error messages
- Ensure OpenAI package is installed: `npm install openai`

### Streaming Issues
- Check network connectivity
- Verify API endpoint is accessible
- Look for CORS issues in browser console

### Context Not Working
- Ensure a file is open in the editor
- Check that file content is accessible
- Verify file path is correct

## Future Enhancements

### Potential Features
1. **Code Actions**: Quick buttons for "Explain", "Fix", "Optimize"
2. **Diff View**: Show suggested code changes inline
3. **Voice Input**: Speech-to-text for hands-free coding
4. **Chat History**: Persistent storage across sessions
5. **Custom Models**: Support for other LLM providers
6. **Context Menu**: Right-click in editor to send selected code to chat
7. **Collaborative Mode**: Share chat sessions between users
8. **Code Snippets Library**: Save useful AI responses

## Performance Optimization

### Current Optimizations
- Streaming reduces perceived latency
- Efficient React state updates
- Abort controllers prevent memory leaks
- Debounced scroll to bottom

### Recommended Optimizations
- Implement message pagination for long conversations
- Add caching for frequently asked questions
- Use Web Workers for heavy processing
- Implement request queuing for rate limiting

## Security Considerations

### Implemented
- Authentication required (protect middleware)
- Input validation on backend
- Secure token handling
- API key stored in environment variables

### Recommendations
- Implement content filtering
- Add usage quotas per user
- Monitor for abuse patterns
- Sanitize file context content
- Implement audit logging

## API Documentation

### POST /api/ai-chat/completions
Create a streaming chat completion

**Request Body:**
```json
{
  "messages": [
    {"role": "system", "content": "You are..."},
    {"role": "user", "content": "Question"}
  ],
  "model": "gpt-4o-mini",
  "temperature": 0.7,
  "maxTokens": 2000
}
```

**Response:** Server-Sent Events (SSE)
```
data: {"type":"content","content":"Hello"}
data: {"type":"done"}
```

### POST /api/ai-chat/completions/:requestId/cancel
Cancel active streaming request

**Response:**
```json
{
  "message": "Stream cancelled successfully"
}
```

## Testing

### Manual Testing Checklist
- [ ] Open/close chat panel
- [ ] Send basic message
- [ ] Receive streaming response
- [ ] Pause streaming mid-response
- [ ] Edit user message
- [ ] Add file context
- [ ] Create multiple chats
- [ ] Switch between chats
- [ ] Delete chat
- [ ] Clear conversation
- [ ] Test with different file types
- [ ] Test error scenarios

### Sample Test Scenarios

1. **Basic Chat Flow**
   - Open chat → Send "Hello" → Verify response

2. **File Context**
   - Open JS file → Add context → Ask "Explain this code" → Verify contextual response

3. **Multi-Chat**
   - Create 3 chats → Send different messages → Verify separate histories

4. **Error Handling**
   - Invalid API key → Verify error message
   - Network disconnect → Verify graceful failure

## Support

For issues or questions:
1. Check browser console for errors
2. Review server logs
3. Verify environment configuration
4. Test with simple queries first
5. Check OpenAI API status

## Credits

- **OpenAI API**: Powers the AI responses
- **Lucide React**: Provides UI icons
- **XTerm.js**: Terminal integration
- **Monaco Editor**: Code editor component
