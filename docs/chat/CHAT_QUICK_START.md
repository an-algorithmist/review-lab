# Chat System - Quick Start

## 🚀 Getting Started

### 1. Install Dependencies (if needed)
```bash
# Backend (if multer not installed)
cd server
npm install multer express-async-handler

# Frontend dependencies should already be installed
cd client
npm install
```

### 2. Create Upload Directory
```bash
mkdir -p uploads/chat
```

### 3. Start the Application
```bash
# Terminal 1 - Start MongoDB (if not running)
mongod

# Terminal 2 - Start Backend Server
cd server
npm run dev

# Terminal 3 - Start Frontend
cd client
npm start
```

## 📝 How to Use

### As a Student:
1. Go to your project detail page
2. Click the **green "Chat"** button
3. Type your message or attach files
4. Press Enter or click Send
5. Wait for admin response

### As an Admin:
1. Go to any project in admin dashboard
2. Click **"Open Chat"** button
3. Communicate with the student
4. Share feedback and request clarifications

## 🎯 Key Features

- ✅ **Real-time messaging** - Messages appear instantly
- ✅ **File attachments** - Share images, documents, PDFs
- ✅ **Read receipts** - See when messages are read
- ✅ **Typing indicators** - Know when someone is typing
- ✅ **Persistent history** - All messages saved
- ✅ **Secure access** - Only project participants

## 📎 Supported File Types

- **Images:** JPG, PNG, GIF, WebP
- **Documents:** PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX
- **Text:** TXT
- **Archives:** ZIP

**Limits:** Max 5 files per message, 10MB per file

## 🔧 Troubleshooting

### Chat not loading?
- Check if you're logged in
- Refresh the page
- Check browser console for errors

### Files not uploading?
- Ensure file is under 10MB
- Check if file type is supported
- Try uploading fewer files

### Messages not sending?
- Check your internet connection
- Verify you have permission to access the project
- Look for error messages

## 🎨 UI Tips

- **Enter** - Send message
- **Shift + Enter** - New line in message
- **Click paperclip** - Attach files
- **Click X** on file preview - Remove attachment
- **Scroll down** - Auto-scrolls to latest message

## ✅ Testing Checklist

Test these scenarios to verify everything works:

1. [ ] Open chat as student
2. [ ] Open chat as admin
3. [ ] Send text message
4. [ ] Attach image
5. [ ] Attach PDF document
6. [ ] Send multiple files
7. [ ] Verify typing indicator appears
8. [ ] Check read receipts update
9. [ ] Reload page - chat history persists
10. [ ] Try on mobile device

## 🐛 Common Issues

**Issue:** "Authentication error"
- **Fix:** Log out and log back in

**Issue:** Chat window blank
- **Fix:** Check if project exists, refresh page

**Issue:** Socket disconnected
- **Fix:** Check if backend server is running

**Issue:** File upload failed
- **Fix:** Verify file size and type, check server logs

## 📞 Need Help?

Check the detailed documentation: `docs/CHAT_SYSTEM_GUIDE.md`

---

**Ready to chat!** 🎉
