import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Send, 
  Plus, 
  Trash2, 
  FileCode, 
  PauseCircle, 
  ChevronRight,
  MessageSquare,
  Loader2,
  Edit2,
  Check,
  XCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const AIChatPanel = ({ isOpen, onToggle, projectId, currentFile }) => {
  const [chats, setChats] = useState([
    { id: 1, title: 'Chat 1', messages: [], isActive: true }
  ]);
  const [activeChat, setActiveChat] = useState(1);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedContent, setEditedContent] = useState('');
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chats]);

  const getCurrentChat = () => {
    return chats.find(chat => chat.id === activeChat);
  };

  const updateChat = (chatId, updates) => {
    setChats(prev => prev.map(chat => 
      chat.id === chatId ? { ...chat, ...updates } : chat
    ));
  };

  const createNewChat = () => {
    const newId = Math.max(...chats.map(c => c.id)) + 1;
    const newChat = {
      id: newId,
      title: `Chat ${newId}`,
      messages: [],
      isActive: false
    };
    setChats(prev => [...prev, newChat]);
    setActiveChat(newId);
  };

  const deleteChat = (chatId) => {
    if (chats.length === 1) {
      toast.error('Cannot delete the last chat');
      return;
    }
    setChats(prev => {
      const filtered = prev.filter(chat => chat.id !== chatId);
      if (activeChat === chatId) {
        setActiveChat(filtered[0].id);
      }
      return filtered;
    });
    toast.success('Chat deleted');
  };

  const addFileContext = () => {
    if (!currentFile) {
      toast.error('No file is currently open');
      return;
    }
    
    const contextMessage = `📎 **File Context Added**: \`${currentFile.name}\`\n\nPlease reference this file in your responses.`;
    
    const chat = getCurrentChat();
    const newMessage = {
      id: Date.now(),
      role: 'system',
      content: contextMessage,
      fileContext: currentFile,
      timestamp: new Date()
    };

    updateChat(activeChat, {
      messages: [...chat.messages, newMessage]
    });
    
    toast.success(`Added ${currentFile.name} as context`);
  };

  const pauseStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    toast.success('Stream paused');
  };

  const startEditingMessage = (messageId, content) => {
    setEditingMessageId(messageId);
    setEditedContent(content);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditedContent('');
  };

  const saveEditedMessage = async (messageId) => {
    const chat = getCurrentChat();
    const messageIndex = chat.messages.findIndex(m => m.id === messageId);
    
    if (messageIndex === -1) return;

    // Update the message
    const updatedMessages = [...chat.messages];
    updatedMessages[messageIndex] = {
      ...updatedMessages[messageIndex],
      content: editedContent,
      isEdited: true
    };

    // Remove all messages after the edited one
    const newMessages = updatedMessages.slice(0, messageIndex + 1);

    updateChat(activeChat, { messages: newMessages });
    setEditingMessageId(null);
    setEditedContent('');

    // Resend the request with updated message
    if (updatedMessages[messageIndex].role === 'user') {
      await sendMessage(editedContent, newMessages);
    }
  };

  const sendMessage = async (messageContent = null, existingMessages = null) => {
    const content = messageContent || input;
    if (!content.trim() || isStreaming) return;

    const chat = getCurrentChat();
    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date()
    };

    const baseMessages = existingMessages || [...chat.messages, userMessage];
    updateChat(activeChat, { messages: baseMessages });
    
    if (!messageContent) {
      setInput('');
    }

    // Prepare messages for API
    const apiMessages = baseMessages
      .filter(m => m.role !== 'system' || m.fileContext)
      .map(m => {
        if (m.fileContext) {
          return {
            role: 'system',
            content: `File context: ${m.fileContext.name}\nPath: ${m.fileContext.path}\n\nUse this file as context for the conversation.`
          };
        }
        return {
          role: m.role,
          content: m.content
        };
      });

    // Add system prompt
    apiMessages.unshift({
      role: 'system',
      content: 'You are an AI coding assistant integrated into a code editor. Help users with code questions, debugging, explanations, and improvements. Be concise and provide code examples when relevant.'
    });

    setIsStreaming(true);
    abortControllerRef.current = new AbortController();

    // Create assistant message placeholder
    const assistantMessage = {
      id: Date.now() + 1,
      role: 'assistant',
      content: '',
      timestamp: new Date()
    };

    updateChat(activeChat, { 
      messages: [...baseMessages, assistantMessage] 
    });

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/ai-chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          messages: apiMessages,
          model: 'gpt-4o-mini',
          temperature: 0.7,
          maxTokens: 2000
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error('Failed to get response from AI');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'content') {
                accumulatedContent += data.content;
                
                // Update the assistant message with accumulated content
                const currentContent = accumulatedContent;
                setChats(prev => prev.map(chat => {
                  if (chat.id === activeChat) {
                    const updatedMessages = [...chat.messages];
                    const lastMsg = updatedMessages[updatedMessages.length - 1];
                    if (lastMsg.role === 'assistant') {
                      lastMsg.content = currentContent;
                    }
                    return { ...chat, messages: updatedMessages };
                  }
                  return chat;
                }));
              } else if (data.type === 'done') {
                setIsStreaming(false);
              } else if (data.type === 'error') {
                throw new Error(data.message);
              }
            } catch (e) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Stream aborted by user');
      } else {
        console.error('Error sending message:', error);
        toast.error('Failed to get AI response');
        
        // Remove the failed assistant message
        setChats(prev => prev.map(chat => {
          if (chat.id === activeChat) {
            return {
              ...chat,
              messages: chat.messages.filter(m => m.id !== assistantMessage.id)
            };
          }
          return chat;
        }));
      }
      setIsStreaming(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed right-4 top-1/2 -translate-y-1/2 p-3 rounded-l-lg shadow-lg transition-all z-40"
        title="Open AI Chat"
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: '#f5f5f7'
        }}
      >
        <MessageSquare className="w-5 h-5" />
      </button>
    );
  }

  const currentChat = getCurrentChat();

  return (
    <div className="fixed right-0 top-0 h-screen w-96 flex flex-col z-40" style={{
      background: 'rgba(0, 0, 0, 0.95)',
      backdropFilter: 'blur(20px)',
      borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
    }}>
      {/* Header */}
      <div className="h-12 flex items-center justify-between px-4" style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4" style={{ color: '#f5f5f7' }} />
          <span className="text-sm font-medium" style={{ color: '#f5f5f7' }}>AI Assistant</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={createNewChat}
            className="p-1.5 rounded transition-all"
            title="New Chat"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#f5f5f7'
            }}
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={onToggle}
            className="p-1.5 rounded transition-all"
            title="Close Panel"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#f5f5f7'
            }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Tabs */}
      <div className="flex items-center gap-1 px-2 py-2 overflow-x-auto" style={{
        background: 'rgba(255, 255, 255, 0.05)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        {chats.map(chat => (
          <div
            key={chat.id}
            className="flex items-center gap-2 px-3 py-1.5 rounded cursor-pointer transition-all"
            style={{
              background: activeChat === chat.id 
                ? 'rgba(102, 126, 234, 0.3)' 
                : 'rgba(255, 255, 255, 0.1)',
              color: activeChat === chat.id ? '#f5f5f7' : '#a1a1a6',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}
          >
            <span
              onClick={() => setActiveChat(chat.id)}
              className="text-xs whitespace-nowrap"
            >
              {chat.title}
            </span>
            {chats.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteChat(chat.id);
                }}
                className="p-0.5 rounded transition-colors"
                style={{ background: 'rgba(239, 68, 68, 0.3)' }}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2" style={{
        background: 'rgba(255, 255, 255, 0.05)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <button
          onClick={addFileContext}
          disabled={!currentFile}
          className="flex items-center gap-1.5 px-2 py-1 text-xs rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          title="Add current file as context"
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: '#f5f5f7'
          }}
        >
          <FileCode className="w-3.5 h-3.5" />
          Add Context
        </button>
        <button
          onClick={() => updateChat(activeChat, { messages: [] })}
          className="flex items-center gap-1.5 px-2 py-1 text-xs rounded transition-all"
          title="Clear chat"
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            color: '#f5f5f7',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ background: '#000' }}>
        {currentChat.messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <MessageSquare className="w-16 h-16 mb-4" style={{ color: '#667eea', opacity: 0.3 }} />
            <p className="text-sm text-center" style={{ color: '#f5f5f7' }}>Start a conversation with AI</p>
            <p className="text-xs text-center mt-2" style={{ color: '#a1a1a6' }}>
              Ask about code, debugging, or get explanations
            </p>
          </div>
        ) : (
          currentChat.messages.map((message) => (
            <div
              key={message.id}
              className={`flex flex-col ${
                message.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className="max-w-[85%] rounded-lg px-3 py-2"
                style={{
                  background: message.role === 'user'
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                    : message.role === 'system'
                    ? 'rgba(234, 179, 8, 0.2)'
                    : 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  border: message.role === 'system' 
                    ? '1px solid rgba(234, 179, 8, 0.5)' 
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#f5f5f7'
                }}
              >
                {editingMessageId === message.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      className="w-full text-sm p-2 rounded focus:outline-none resize-none"
                      rows={3}
                      style={{
                        background: 'rgba(0, 0, 0, 0.5)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(102, 126, 234, 0.5)',
                        color: '#f5f5f7'
                      }}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEditedMessage(message.id)}
                        className="flex items-center gap-1 px-2 py-1 text-xs rounded transition-all"
                        style={{
                          background: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)',
                          color: '#f5f5f7'
                        }}
                      >
                        <Check className="w-3 h-3" />
                        Save
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="flex items-center gap-1 px-2 py-1 text-xs rounded transition-all"
                        style={{
                          background: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          color: '#f5f5f7'
                        }}
                      >
                        <XCircle className="w-3 h-3" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-sm whitespace-pre-wrap break-words">
                      {message.content.split('```').map((part, i) => {
                        if (i % 2 === 1) {
                          // Code block
                          return (
                            <pre key={i} className="p-2 rounded my-2 overflow-x-auto" style={{
                              background: 'rgba(0, 0, 0, 0.5)',
                              backdropFilter: 'blur(10px)',
                              border: '1px solid rgba(255, 255, 255, 0.1)'
                            }}>
                              <code className="text-xs font-mono">{part}</code>
                            </pre>
                          );
                        }
                        return <span key={i}>{part}</span>;
                      })}
                    </div>
                    {message.isEdited && (
                      <span className="text-xs opacity-60 mt-1">(edited)</span>
                    )}
                  </>
                )}
              </div>
              
              {message.role === 'user' && !editingMessageId && (
                <button
                  onClick={() => startEditingMessage(message.id, message.content)}
                  className="mt-1 text-xs flex items-center gap-1 transition-colors"
                  style={{ color: '#a1a1a6' }}
                >
                  <Edit2 className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3" style={{
        background: 'rgba(255, 255, 255, 0.05)',
        backdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        {isStreaming && (
          <div className="mb-2 flex items-center justify-between px-2 py-1 rounded" style={{
            background: 'rgba(102, 126, 234, 0.2)',
            border: '1px solid rgba(102, 126, 234, 0.3)'
          }}>
            <div className="flex items-center gap-2">
              <Loader2 className="w-3 h-3 animate-spin" style={{ color: '#667eea' }} />
              <span className="text-xs" style={{ color: '#667eea' }}>AI is responding...</span>
            </div>
            <button
              onClick={pauseStream}
              className="flex items-center gap-1 px-2 py-0.5 text-xs rounded transition-all"
              style={{
                background: 'rgba(249, 115, 22, 0.3)',
                color: '#f5f5f7'
              }}
            >
              <PauseCircle className="w-3 h-3" />
              Pause
            </button>
          </div>
        )}
        
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask AI anything... (Shift+Enter for new line)"
            className="flex-1 text-sm px-3 py-2 rounded focus:outline-none resize-none"
            rows={2}
            disabled={isStreaming}
            style={{
              background: 'rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#f5f5f7'
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isStreaming}
            className="px-3 rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title="Send message"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: '#f5f5f7'
            }}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChatPanel;
