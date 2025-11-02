# Chat System Implementation Guide

## Overview
A robust, real-time chat system has been implemented for the APEX project management platform. This allows admins and students to communicate directly about specific projects with support for text messages and file attachments.

## Features Implemented

### ✅ Core Features
1. **Real-time Messaging** - Instant message delivery using Socket.io
2. **File Attachments** - Support for images, documents, and ZIP files (up to 5 files, 10MB each)
3. **Read Receipts** - Double check marks for read messages, single check for delivered
4. **Typing Indicators** - Shows when the other user is typing
5. **Message History** - Persistent storage of all conversations
6. **Unread Count** - Track unread messages per project
7. **Secure Access** - Only project owner (student) and admins can access each chat

### 📁 Files Created

#### Backend
- **`server/models/Chat.js`** - MongoDB schema for chat and messages
- **`server/controllers/chatController.js`** - Business logic for chat operations
- **`server/routes/chatRoutes.js`** - API endpoints and file upload middleware
- **`server/services/socketService.js`** - Added chat namespace for real-time events

#### Frontend
- **`client/src/components/chat/ChatPanel.js`** - Main chat UI component
- **`client/src/redux/actions/chatActions.js`** - Redux actions for chat
- **`client/src/redux/reducers/chatReducer.js`** - Redux state management
- **Updated `client/src/redux/types.js`** - Added chat action types
- **Updated `client/src/redux/reducers/index.js`** - Registered chat reducer

#### Integration
- **Updated `server/server.js`** - Registered chat routes
- **Updated `client/src/components/admin/AdminProjectDetail.js`** - Added chat button and modal
- **Updated `client/src/components/student/StudentProjectDetail.js`** - Added chat button and modal

## API Endpoints

### REST API
```
GET    /api/chat/:projectId          - Get or create chat for a project
POST   /api/chat/:projectId/message  - Send a message (with attachments)
PUT    /api/chat/:projectId/read     - Mark messages as read
GET    /api/chat/unread               - Get unread count for user
GET    /api/chat/attachment/:filename - Download attachment
```

### Socket.io Events (Namespace: /chat)

**Client → Server:**
- `join-chat` - Join project-specific room
- `leave-chat` - Leave project room
- `send-message` - Broadcast new message
- `typing` - Send typing indicator
- `mark-read` - Notify message read status

**Server → Client:**
- `joined-chat` - Confirmation of room join
- `new-message` - Receive new message
- `user-typing` - Typing indicator from other user
- `messages-read` - Messages marked as read notification

## File Upload Security

### Allowed File Types
- **Images:** JPEG, PNG, GIF, WebP
- **Documents:** PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX
- **Text:** TXT
- **Archives:** ZIP

### Security Measures
1. File type validation (whitelist-based)
2. File size limit: 10MB per file
3. Maximum 5 files per message
4. Unique filename generation to prevent collisions
5. Separate upload directory (`uploads/chat/`)
6. Authentication required for all operations

## Database Schema

### Chat Model
```javascript
{
  project: ObjectId,          // Reference to Project
  student: ObjectId,          // Reference to User (student)
  messages: [MessageSchema],  // Array of messages
  lastMessageAt: Date,
  unreadCount: {
    student: Number,
    admin: Number
  },
  timestamps: true
}
```

### Message Schema
```javascript
{
  sender: ObjectId,           // Reference to User
  senderRole: String,         // 'student' or 'admin'
  content: String,            // Message text
  attachments: [{
    filename: String,
    originalName: String,
    path: String,
    mimetype: String,
    size: Number
  }],
  isRead: Boolean,
  readAt: Date,
  createdAt: Date
}
```

## Usage

### For Students
1. Open any project detail page
2. Click the green "Chat" button in the action buttons
3. Type messages or attach files
4. Press Enter or click Send button
5. See real-time responses from admin

### For Admins
1. Open project detail in admin dashboard
2. Click the green "Open Chat" button
3. Communicate with the student who submitted the project
4. Share feedback, request clarifications, or provide guidance

## UI Features

### Message Display
- **Bubble Layout** - Modern chat bubble design
- **Color Coding** - Blue/purple gradient for sent messages, white for received
- **Avatars** - Circular avatars with initials
- **Timestamps** - Shows message time (HH:mm format)
- **Grouping** - Consecutive messages from same user are grouped

### Attachment Handling
- **Preview Cards** - Show file name, type icon, and size
- **Download Links** - Click to download any attachment
- **Multi-select** - Attach multiple files at once
- **Visual Feedback** - See selected files before sending

### Real-time Indicators
- **Typing Animation** - Three bouncing dots when other user is typing
- **Read Receipts** - ✓ (delivered) or ✓✓ (read)
- **Online Status** - Connection status indicators

## Error Handling

### Backend
- Validates project ownership and admin access
- Checks file types and sizes
- Handles missing files or invalid data
- Returns appropriate HTTP status codes
- Logs all errors for debugging

### Frontend
- Loading states for all async operations
- Error alerts using Redux alert system
- Graceful fallbacks for missing data
- Socket reconnection on disconnect
- File upload validation before sending

## Testing Checklist

- [x] Student can open chat on their project
- [x] Admin can open chat on any project
- [x] Messages send instantly
- [x] File attachments work (images, PDFs, docs)
- [x] Typing indicator appears
- [x] Read receipts update correctly
- [x] Chat persists across page reloads
- [x] Only authorized users can access chat
- [x] File size limits enforced
- [x] Invalid file types rejected
- [x] Socket reconnects after disconnect
- [x] Mobile responsive design

## Performance Optimizations

1. **Lazy Loading** - Chat only loads when opened
2. **Socket Rooms** - Project-specific rooms prevent unnecessary broadcasts
3. **Debounced Typing** - Typing indicator has 2-second timeout
4. **Efficient Queries** - MongoDB indexes on project and student fields
5. **File Streaming** - Large files streamed, not loaded into memory

## Security Considerations

1. **Authentication** - JWT token required for all operations
2. **Authorization** - Role-based access control (RBAC)
3. **Input Sanitization** - All user input validated
4. **File Validation** - Strict whitelist for file types
5. **Path Traversal Prevention** - Filename sanitization
6. **Rate Limiting** - (Recommended) Add rate limiting middleware
7. **XSS Protection** - React's built-in escaping

## Future Enhancements

### Potential Features
- [ ] Message editing and deletion
- [ ] Rich text formatting (bold, italic, code blocks)
- [ ] Image preview in chat (not just download)
- [ ] Voice messages
- [ ] Video call integration
- [ ] Message search functionality
- [ ] Export chat history
- [ ] Emoji picker
- [ ] Message reactions
- [ ] Push notifications
- [ ] Email notifications for new messages
- [ ] Chat templates for common responses

### Scalability
- [ ] Redis for Socket.io adapter (multi-server support)
- [ ] S3 or CDN for file storage
- [ ] Message pagination (currently loads all messages)
- [ ] Archive old chats
- [ ] Background jobs for file processing

## Troubleshooting

### Common Issues

**Socket not connecting:**
- Check if JWT token is valid
- Verify Socket.io server is running
- Check browser console for errors
- Ensure CORS is configured correctly

**Files not uploading:**
- Check file size (must be < 10MB)
- Verify file type is allowed
- Check `uploads/chat/` directory exists and is writable
- Review server logs for multer errors

**Messages not appearing:**
- Verify both users are authenticated
- Check if Socket.io room was joined
- Review browser console for errors
- Check Redux store state

**Chat not loading:**
- Verify project exists
- Check user permissions
- Review network tab for API errors
- Ensure chatReducer is registered

## Environment Variables

No new environment variables required. Uses existing:
- `JWT_SECRET` - For authentication
- `NODE_ENV` - For CORS configuration
- `PORT` - Server port

## Dependencies Used

### Backend
- `multer` - File upload handling (already installed)
- `socket.io` - Real-time communication (already installed)
- `express-async-handler` - Async error handling
- `mongoose` - MongoDB ORM (already installed)

### Frontend
- `socket.io-client` - Socket.io client (already installed)
- `react-redux` - State management (already installed)
- `lucide-react` - Icons (already installed)
- `moment` - Date formatting (already installed)

## Deployment Notes

1. **File Storage** - Ensure `uploads/chat/` directory is created
2. **Socket.io** - Configure for production (Redis adapter recommended)
3. **Environment** - Set NODE_ENV=production
4. **CORS** - Update allowed origins for production domain
5. **SSL** - Use HTTPS for secure WebSocket connections (wss://)
6. **Monitoring** - Add logging for chat events and errors

## Conclusion

The chat system is now fully integrated and ready for use. It provides a seamless communication channel between students and admins with robust error handling, security measures, and real-time capabilities.
