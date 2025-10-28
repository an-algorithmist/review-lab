import React, { useState, useEffect, useRef } from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import io from 'socket.io-client';
import {
  Send,
  Paperclip,
  X,
  Download,
  FileText,
  Image as ImageIcon,
  File,
  Loader2,
  MessageCircle,
  CheckCheck,
  Check
} from 'lucide-react';
import {
  getChat,
  sendMessage,
  markMessagesAsRead,
  receiveMessage,
  clearChat
} from '../../redux/actions/chatActions';
import moment from 'moment';

const ChatPanel = ({
  projectId,
  currentUser,
  chat: { chat, loading },
  getChat,
  sendMessage,
  markMessagesAsRead,
  receiveMessage,
  clearChat
}) => {
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [socket, setSocket] = useState(null);
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize socket and load chat
  useEffect(() => {
    if (!projectId || !currentUser) return;

    // Load chat data
    getChat(projectId);

    // Initialize socket connection
    const token = localStorage.getItem('token');
    const newSocket = io('/chat', {
      query: { token }
    });

    newSocket.on('connect', () => {
      console.log('[Chat] Connected to chat socket');
      newSocket.emit('join-chat', projectId);
    });

    newSocket.on('joined-chat', (data) => {
      console.log('[Chat] Joined chat room:', data.projectId);
    });

    newSocket.on('new-message', (newMessage) => {
      console.log('[Chat] Received new message:', newMessage);
      receiveMessage(newMessage);
      scrollToBottom();
    });

    newSocket.on('user-typing', (data) => {
      setTypingUsers(prev => {
        const filtered = prev.filter(u => u.userId !== data.userId);
        return data.isTyping ? [...filtered, data] : filtered;
      });
    });

    newSocket.on('messages-read', () => {
      console.log('[Chat] Messages marked as read by other user');
    });

    setSocket(newSocket);

    // Cleanup
    return () => {
      if (newSocket) {
        newSocket.emit('leave-chat', projectId);
        newSocket.disconnect();
      }
      clearChat();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, currentUser]);

  // Mark messages as read when chat opens or new messages arrive
  useEffect(() => {
    if (chat && chat.messages && chat.messages.length > 0 && socket) {
      markMessagesAsRead(projectId, (event, data) => socket.emit(event, data));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat?.messages?.length]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [chat?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    
    // Validate file size (10MB max per file)
    const invalidFiles = files.filter(file => file.size > 10 * 1024 * 1024);
    if (invalidFiles.length > 0) {
      alert('Some files exceed 10MB limit and were not added');
      return;
    }

    // Limit to 5 files
    const newFiles = [...attachments, ...files].slice(0, 5);
    setAttachments(newFiles);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleTyping = () => {
    if (!socket) return;

    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', { projectId, isTyping: true });
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('typing', { projectId, isTyping: false });
    }, 2000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim() && attachments.length === 0) return;

    setSending(true);

    try {
      const formData = new FormData();
      formData.append('content', message);
      
      attachments.forEach(file => {
        formData.append('attachments', file);
      });

      await sendMessage(projectId, formData, (event, data) => socket.emit(event, data));

      // Clear form
      setMessage('');
      setAttachments([]);
      setIsTyping(false);
      if (socket) {
        socket.emit('typing', { projectId, isTyping: false });
      }
      
      scrollToBottom();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const getFileIcon = (mimetype) => {
    if (mimetype.startsWith('image/')) return <ImageIcon className="w-4 h-4" />;
    if (mimetype.includes('pdf')) return <FileText className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const isMyMessage = (msg) => {
    if (!msg.sender || !currentUser) return false;
    
    // Compare sender ID with current user ID (handle both string and ObjectId)
    const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
    const userId = currentUser._id || currentUser.id;
    
    return senderId.toString() === userId.toString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
          <p className="text-gray-600 text-sm">Loading chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-4 flex items-center gap-3">
        <MessageCircle className="w-6 h-6" />
        <div>
          <h3 className="font-semibold text-lg">Project Chat</h3>
          <p className="text-xs text-blue-100">
            {chat?.student?.username && `Discussing with ${currentUser.role === 'admin' ? chat.student.username : 'Admin'}`}
          </p>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {chat?.messages && chat.messages.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium mb-2">No messages yet</p>
            <p className="text-sm">Start the conversation by sending a message</p>
          </div>
        ) : (
          chat?.messages.map((msg, index) => {
            const isMine = isMyMessage(msg);
            const showAvatar = index === 0 || chat.messages[index - 1].sender?._id !== msg.sender?._id;

            return (
              <div
                key={msg._id || index}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'} items-end gap-2`}
              >
                {!isMine && showAvatar && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                    {msg.sender?.username?.[0]?.toUpperCase() || 'U'}
                  </div>
                )}
                {!isMine && !showAvatar && <div className="w-8" />}

                <div className={`max-w-[70%] ${isMine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  {!isMine && showAvatar && (
                    <span className="text-xs font-medium text-gray-600 px-2">
                      {msg.sender?.username || 'Unknown'}
                    </span>
                  )}
                  
                  <div
                    className={`rounded-2xl px-4 py-2 ${
                      isMine
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                        : 'bg-white text-gray-800 shadow-md'
                    }`}
                  >
                    {msg.content && (
                      <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>
                    )}

                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {msg.attachments.map((att, attIndex) => (
                          <a
                            key={attIndex}
                            href={`/api/chat/attachment/${att.filename}`}
                            download={att.originalName}
                            className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                              isMine
                                ? 'bg-white/20 hover:bg-white/30'
                                : 'bg-gray-100 hover:bg-gray-200'
                            }`}
                          >
                            {getFileIcon(att.mimetype)}
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-medium truncate ${isMine ? 'text-white' : 'text-gray-800'}`}>
                                {att.originalName}
                              </p>
                              <p className={`text-xs ${isMine ? 'text-blue-100' : 'text-gray-500'}`}>
                                {formatFileSize(att.size)}
                              </p>
                            </div>
                            <Download className="w-4 h-4 flex-shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`flex items-center gap-1 px-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                    <span className="text-xs text-gray-500">
                      {moment(msg.createdAt).format('HH:mm')}
                    </span>
                    {isMine && (
                      <span>
                        {msg.isRead ? (
                          <CheckCheck className="w-3 h-3 text-blue-600" />
                        ) : (
                          <Check className="w-3 h-3 text-gray-400" />
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {isMine && showAvatar && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-teal-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                    {currentUser.username?.[0]?.toUpperCase() || 'Y'}
                  </div>
                )}
                {isMine && !showAvatar && <div className="w-8" />}
              </div>
            );
          })
        )}

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-gray-500 text-sm px-2">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span>{typingUsers[0].username} is typing...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Attachment Preview */}
      {attachments.length > 0 && (
        <div className="px-6 py-3 bg-gray-100 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm"
              >
                {getFileIcon(file.type)}
                <span className="text-sm text-gray-700 max-w-[150px] truncate">
                  {file.name}
                </span>
                <button
                  onClick={() => removeAttachment(index)}
                  className="text-red-500 hover:text-red-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-gray-200 p-4 bg-white">
        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
            onChange={handleFileSelect}
            className="hidden"
          />
          
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending || attachments.length >= 5}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Attach file"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <div className="flex-1 relative">
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                handleTyping();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type a message... (Shift+Enter for new line)"
              disabled={sending}
              rows={1}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
              style={{ minHeight: '40px', maxHeight: '120px' }}
            />
          </div>

          <button
            type="submit"
            disabled={sending || (!message.trim() && attachments.length === 0)}
            className="p-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
          >
            {sending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
        <p className="text-xs text-gray-500 mt-2">
          Max 5 files, 10MB each. Supported: Images, PDFs, Office docs, ZIP
        </p>
      </div>
    </div>
  );
};

ChatPanel.propTypes = {
  projectId: PropTypes.string.isRequired,
  currentUser: PropTypes.object.isRequired,
  chat: PropTypes.object.isRequired,
  getChat: PropTypes.func.isRequired,
  sendMessage: PropTypes.func.isRequired,
  markMessagesAsRead: PropTypes.func.isRequired,
  receiveMessage: PropTypes.func.isRequired,
  clearChat: PropTypes.func.isRequired
};

const mapStateToProps = (state) => ({
  chat: state.chat,
  currentUser: state.auth.user
});

export default connect(mapStateToProps, {
  getChat,
  sendMessage,
  markMessagesAsRead,
  receiveMessage,
  clearChat
})(ChatPanel);
