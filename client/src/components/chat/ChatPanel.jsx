import React, { useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import io from 'socket.io-client';
import {
  Check,
  CheckCheck,
  Download,
  File,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import moment from 'moment';
import {
  clearChat,
  getChat,
  markMessagesAsRead,
  receiveMessage,
  sendMessage,
} from '../../redux/actions/chatActions';
import { Button, EmptyState, LoadingState, TextArea } from '../ui/Primitives';
import { cn } from '../../lib/utils';

const ChatPanel = ({
  projectId,
  currentUser,
  chat: { chat, loading },
  getChat,
  sendMessage,
  markMessagesAsRead,
  receiveMessage,
  clearChat,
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

  useEffect(() => {
    if (!projectId || !currentUser) return undefined;

    getChat(projectId);

    const token = localStorage.getItem('token');
    const newSocket = io('/chat', { auth: { token } });

    newSocket.on('connect', () => {
      newSocket.emit('join-chat', projectId);
    });

    newSocket.on('new-message', (newMessage) => {
      receiveMessage(newMessage);
      scrollToBottom();
    });

    newSocket.on('user-typing', (data) => {
      setTypingUsers((previous) => {
        const filtered = previous.filter((user) => user.userId !== data.userId);
        return data.isTyping ? [...filtered, data] : filtered;
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.emit('leave-chat', projectId);
      newSocket.disconnect();
      clearChat();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, currentUser]);

  useEffect(() => {
    if (chat?.messages?.length > 0 && socket) {
      markMessagesAsRead(projectId, (event, data) => socket.emit(event, data));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat?.messages?.length]);

  useEffect(() => {
    scrollToBottom();
  }, [chat?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files || []);
    const invalidFiles = files.filter((file) => file.size > 10 * 1024 * 1024);

    if (invalidFiles.length > 0) {
      alert('Some files exceed the 10MB limit and were not added.');
      return;
    }

    setAttachments([...attachments, ...files].slice(0, 5));
  };

  const removeAttachment = (index) => {
    setAttachments((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleTyping = () => {
    if (!socket) return;

    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', { projectId, isTyping: true });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('typing', { projectId, isTyping: false });
    }, 2000);
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    if (!message.trim() && attachments.length === 0) return;

    setSending(true);

    try {
      const formData = new FormData();
      formData.append('content', message);
      attachments.forEach((file) => formData.append('attachments', file));

      await sendMessage(projectId, formData, (eventName, data) => socket.emit(eventName, data));

      setMessage('');
      setAttachments([]);
      setIsTyping(false);
      socket?.emit('typing', { projectId, isTyping: false });
      scrollToBottom();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const getFileIcon = (mimetype = '') => {
    if (mimetype.startsWith('image/')) return <ImageIcon className="size-4" aria-hidden="true" />;
    if (mimetype.includes('pdf')) return <FileText className="size-4" aria-hidden="true" />;
    return <File className="size-4" aria-hidden="true" />;
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isMyMessage = (msg) => {
    if (!msg.sender || !currentUser) return false;
    const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
    const userId = currentUser._id || currentUser.id;
    return senderId.toString() === userId.toString();
  };

  if (loading) {
    return <LoadingState label="Loading chat..." />;
  }

  return (
    <div className="flex h-full flex-col bg-card text-card-foreground">
      <header className="flex items-center gap-3 border-b border-border px-5 py-4">
        <span className="icon-tile size-10">
          <MessageCircle className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-foreground">Project chat</h2>
          <p className="truncate text-xs text-muted-foreground">
            {chat?.student?.username ? `Discussing with ${currentUser.role === 'admin' ? chat.student.username : 'reviewer'}` : 'Project-scoped conversation'}
          </p>
        </div>
      </header>

      <div className="scroll-fade flex-1 overflow-y-auto bg-background/60 p-5">
        {chat?.messages && chat.messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState icon={MessageCircle} title="No messages yet" description="Start the project conversation by sending the first message." />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {chat?.messages?.map((msg, index) => {
              const isMine = isMyMessage(msg);
              const showAvatar = index === 0 || chat.messages[index - 1].sender?._id !== msg.sender?._id;

              return (
                <div key={msg._id || index} className={cn('flex items-end gap-3', isMine ? 'justify-end' : 'justify-start')}>
                  {!isMine && showAvatar && (
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-sm font-semibold text-secondary-foreground">
                      {msg.sender?.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  {!isMine && !showAvatar && <div className="size-9 shrink-0" />}

                  <div className={cn('flex max-w-[72%] flex-col gap-1.5', isMine ? 'items-end' : 'items-start')}>
                    {!isMine && showAvatar && <span className="px-2 text-xs font-semibold text-muted-foreground">{msg.sender?.username || 'Unknown'}</span>}
                    <div className={cn('rounded-md border px-4 py-3 text-sm shadow-tight', isMine ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground')}>
                      {msg.content && <p className="whitespace-pre-wrap break-words leading-6">{msg.content}</p>}

                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-3 flex flex-col gap-2">
                          {msg.attachments.map((attachment, attachmentIndex) => (
                            <a key={attachmentIndex} href={`/api/chat/attachment/${attachment.filename}`} download={attachment.originalName} className={cn('flex items-center gap-3 rounded-md border p-3 transition-colors', isMine ? 'border-primary-foreground/20 bg-primary-foreground/10 hover:bg-primary-foreground/15' : 'border-border bg-muted/50 hover:bg-muted')}>
                              <span className="flex size-8 items-center justify-center rounded-md bg-background/60">{getFileIcon(attachment.mimetype)}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold">{attachment.originalName}</span>
                                <span className="block text-xs opacity-70">{formatFileSize(attachment.size)}</span>
                              </span>
                              <Download className="size-4 shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className={cn('flex items-center gap-1.5 px-2 text-xs text-muted-foreground', isMine && 'flex-row-reverse')}>
                      <span>{moment(msg.createdAt).format('HH:mm')}</span>
                      {isMine && (msg.isRead ? <CheckCheck className="size-3.5 text-primary" aria-hidden="true" /> : <Check className="size-3.5" aria-hidden="true" />)}
                    </div>
                  </div>

                  {isMine && showAvatar && (
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
                      {currentUser.username?.[0]?.toUpperCase() || 'Y'}
                    </div>
                  )}
                  {isMine && !showAvatar && <div className="size-9 shrink-0" />}
                </div>
              );
            })}

            {typingUsers.length > 0 && (
              <div className="ml-12 flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex gap-1 rounded-md border border-border bg-card px-3 py-2">
                  <span className="size-2 animate-bounce rounded-full bg-primary" />
                  <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                  <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
                </div>
                <span>{typingUsers[0].username} is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {attachments.length > 0 && (
        <div className="border-t border-border bg-muted/40 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, index) => (
              <div key={index} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
                {getFileIcon(file.type)}
                <span className="max-w-[12rem] truncate text-muted-foreground">{file.name}</span>
                <button onClick={() => removeAttachment(index)} className="rounded-sm p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive" aria-label="Remove attachment">
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <footer className="border-t border-border bg-card p-4">
        <form onSubmit={handleSendMessage} className="flex items-end gap-3">
          <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip" onChange={handleFileSelect} className="hidden" />
          <Button type="button" variant="outline" size="icon" onClick={() => fileInputRef.current?.click()} disabled={sending || attachments.length >= 5} title="Attach file" aria-label="Attach file">
            <Paperclip aria-hidden="true" />
          </Button>
          <TextArea
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              handleTyping();
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                handleSendMessage(event);
              }
            }}
            placeholder="Type a message..."
            disabled={sending}
            rows={1}
            className="max-h-32 min-h-11 flex-1 resize-none"
            aria-label="Message input"
          />
          <Button type="submit" size="icon" disabled={sending || (!message.trim() && attachments.length === 0)} aria-label="Send message">
            {sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">Max 5 files, 10MB each. Images, PDFs, Office docs, text, and ZIP files are supported.</p>
      </footer>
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
  clearChat: PropTypes.func.isRequired,
};

const mapStateToProps = (state) => ({
  chat: state.chat,
  currentUser: state.auth.user,
});

export default connect(mapStateToProps, {
  getChat,
  sendMessage,
  markMessagesAsRead,
  receiveMessage,
  clearChat,
})(ChatPanel);
