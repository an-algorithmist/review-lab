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
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-[#667eea] animate-spin mx-auto mb-2" />
          <p className="text-gray-700 text-sm font-medium" style={{ letterSpacing: '-0.02em' }}>Loading chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="flex flex-col h-full shadow-2xl bg-white"
      style={{
        borderRadius: '24px'
      }}
    >
      {/* Header */}
      <div 
        className="px-6 py-5 flex items-center gap-3"
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          boxShadow: '0 4px 20px rgba(102, 126, 234, 0.25)',
          borderTopLeftRadius: '24px',
          borderTopRightRadius: '24px'
        }}
      >
        <div className="p-2 rounded-xl bg-white/20 backdrop-blur-sm">
          <MessageCircle className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-lg text-white" style={{ letterSpacing: '-0.02em' }}>Project Chat</h3>
          <p className="text-xs text-white/90 font-medium">
            {chat?.student?.username && `Discussing with ${currentUser.role === 'admin' ? chat.student.username : 'Admin'}`}
          </p>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-gray-50/50 to-white">
        {chat?.messages && chat.messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center">
              <MessageCircle className="w-10 h-10 text-[#667eea]" />
            </div>
            <p className="text-lg font-bold mb-2 text-gray-800" style={{ letterSpacing: '-0.02em' }}>No messages yet</p>
            <p className="text-sm text-gray-500 font-medium">Start the conversation by sending a message</p>
          </div>
        ) : (
          chat?.messages.map((msg, index) => {
            const isMine = isMyMessage(msg);
            const showAvatar = index === 0 || chat.messages[index - 1].sender?._id !== msg.sender?._id;

            return (
              <div
                key={msg._id || index}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'} items-end gap-3`}
              >
                {!isMine && showAvatar && (
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                    {msg.sender?.username?.[0]?.toUpperCase() || 'U'}
                  </div>
                )}
                {!isMine && !showAvatar && <div className="w-9" />}

                <div className={`max-w-[70%] ${isMine ? 'items-end' : 'items-start'} flex flex-col gap-1.5`}>
                  {!isMine && showAvatar && (
                    <span className="text-xs font-semibold text-gray-600 px-3">
                      {msg.sender?.username || 'Unknown'}
                    </span>
                  )}
                  
                  <div
                    className={`rounded-2xl px-4 py-3 shadow-sm ${
                      isMine
                        ? 'text-white rounded-br-sm'
                        : 'text-gray-800 rounded-bl-sm'
                    }`}
                    style={
                      isMine
                        ? { 
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.25)'
                          }
                        : {
                            background: '#ffffff',
                            border: '1px solid rgba(0, 0, 0, 0.08)',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
                          }
                    }
                  >
                    {msg.content && (
                      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap font-medium">{msg.content}</p>
                    )}

                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {msg.attachments.map((att, attIndex) => (
                          <a
                            key={attIndex}
                            href={`/api/chat/attachment/${att.filename}`}
                            download={att.originalName}
                            className={`flex items-center gap-3 p-3 rounded-xl transition-all hover:shadow-md ${
                              isMine
                                ? 'bg-white/20 hover:bg-white/30'
                                : 'bg-gray-50 hover:bg-gray-100'
                            }`}
                            style={
                              isMine 
                                ? {} 
                                : { border: '1px solid rgba(0, 0, 0, 0.05)' }
                            }
                          >
                            <div className={`p-2 rounded-lg ${isMine ? 'bg-white/20' : 'bg-gradient-to-br from-purple-50 to-indigo-50'}`}>
                              {getFileIcon(att.mimetype)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-semibold truncate ${isMine ? 'text-white' : 'text-gray-800'}`}>
                                {att.originalName}
                              </p>
                              <p className={`text-xs font-medium ${isMine ? 'text-white/80' : 'text-gray-500'}`}>
                                {formatFileSize(att.size)}
                              </p>
                            </div>
                            <Download className={`w-4 h-4 flex-shrink-0 ${isMine ? 'text-white' : 'text-gray-600'}`} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`flex items-center gap-1.5 px-3 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                    <span className="text-xs font-semibold text-gray-500">
                      {moment(msg.createdAt).format('HH:mm')}
                    </span>
                    {isMine && (
                      <span>
                        {msg.isRead ? (
                          <CheckCheck className="w-3.5 h-3.5 text-[#667eea]" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-gray-400" />
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {isMine && showAvatar && (
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md" style={{ background: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)' }}>
                    {currentUser.username?.[0]?.toUpperCase() || 'Y'}
                  </div>
                )}
                {isMine && !showAvatar && <div className="w-9" />}
              </div>
            );
          })
        )}

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-3 text-gray-600 text-sm px-3 ml-12">
            <div className="flex gap-1 bg-white rounded-full px-3 py-2 shadow-sm border border-gray-100">
              <span className="w-2 h-2 bg-[#667eea] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-[#667eea] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-[#667eea] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="font-medium">{typingUsers[0].username} is typing...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Attachment Preview */}
      {attachments.length > 0 && (
        <div 
          className="px-6 py-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-t border-gray-200"
        >
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 bg-white shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-100 to-indigo-100">
                  {getFileIcon(file.type)}
                </div>
                <span className="text-sm text-gray-700 font-medium max-w-[150px] truncate">
                  {file.name}
                </span>
                <button
                  onClick={() => removeAttachment(index)}
                  className="p-1 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                  aria-label="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div 
        className="p-5 bg-white border-t border-gray-200"
        style={{
          borderBottomLeftRadius: '24px',
          borderBottomRightRadius: '24px'
        }}
      >
        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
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
            className="p-3 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-md bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 text-purple-600 hover:from-purple-100 hover:to-indigo-100 flex-shrink-0"
            title="Attach file"
            aria-label="Attach file"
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
              className="w-full px-5 py-3.5 rounded-2xl focus:outline-none resize-none disabled:opacity-50 disabled:cursor-not-allowed placeholder-gray-400 text-gray-800 font-medium border-2 border-gray-200 focus:border-purple-300 transition-colors shadow-sm"
              style={{
                minHeight: '52px',
                maxHeight: '120px',
                background: '#ffffff',
                fontSize: '15px'
              }}
              aria-label="Message input"
            />
          </div>

          <button
            type="submit"
            disabled={sending || (!message.trim() && attachments.length === 0)}
            className="p-3.5 rounded-xl hover:shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none shadow-md flex-shrink-0"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: '#fff'
            }}
            aria-label="Send message"
          >
            {sending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
        <p className="text-xs mt-3 text-gray-500 font-medium px-1">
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
