import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  XCircle,
  Settings,
  AlertTriangle,
  GripVertical
} from 'lucide-react';
import toast from 'react-hot-toast';

const AIChatPanel = ({ isOpen, onToggle, projectId, currentFile }) => {
  const [chats, setChats] = useState([
    { id: 1, title: 'Chat 1', messages: [], isActive: true, model: 'gpt-4o-mini' }
  ]);
  const [activeChat, setActiveChat] = useState(1);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedContent, setEditedContent] = useState('');
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [showModelWarning, setShowModelWarning] = useState(false);
  const [pendingModel, setPendingModel] = useState(null);
  const [panelWidth, setPanelWidth] = useState(384); // 96 * 4 = 384px (w-96)
  const [isResizing, setIsResizing] = useState(false);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);
  const resizeRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chats]);

  // Resize handler
  const handleMouseDown = useCallback((e) => {
    setIsResizing(true);
    e.preventDefault();
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isResizing) return;
    const newWidth = window.innerWidth - e.clientX;
    if (newWidth >= 320 && newWidth <= 800) {
      setPanelWidth(newWidth);
    }
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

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
      isActive: false,
      model: selectedModel
    };
    setChats(prev => [...prev, newChat]);
    setActiveChat(newId);
  };

  // Model change handler
  const handleModelChange = (newModel) => {
    const currentChat = getCurrentChat();
    if (currentChat.messages.length > 0 && currentChat.model !== newModel) {
      setPendingModel(newModel);
      setShowModelWarning(true);
    } else {
      setSelectedModel(newModel);
      updateChat(activeChat, { model: newModel });
    }
  };

  const confirmModelChange = () => {
    setSelectedModel(pendingModel);
    const newId = Math.max(...chats.map(c => c.id)) + 1;
    const newChat = {
      id: newId,
      title: `Chat ${newId} (${pendingModel})`,
      messages: [],
      isActive: false,
      model: pendingModel
    };
    setChats(prev => [...prev, newChat]);
    setActiveChat(newId);
    setShowModelWarning(false);
    setPendingModel(null);
    toast.success(`Switched to ${pendingModel} in new chat`);
  };

  const cancelModelChange = () => {
    setShowModelWarning(false);
    setPendingModel(null);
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
    
    const chat = getCurrentChat();
    
    // Check if file already added
    const alreadyAdded = chat.messages.some(
      m => m.role === 'system' && m.fileContext?.path === currentFile.path
    );
    
    if (alreadyAdded) {
      toast.error('This file is already added as context');
      return;
    }
    
    const contextMessage = `File context added: ${currentFile.name}`;
    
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

  const removeFileContext = (messageId) => {
    const chat = getCurrentChat();
    const updatedMessages = chat.messages.filter(m => m.id !== messageId);
    updateChat(activeChat, { messages: updatedMessages });
    toast.success('File context removed');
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
            content: `File context: ${m.fileContext.name}\nPath: ${m.fileContext.path}\n\nContent:\n${m.fileContext.content || 'File content not available'}\n\nUse this file as context for the conversation.`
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
      const currentModel = chat.model || selectedModel;
      
      const response = await fetch('/api/ai-chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          messages: apiMessages,
          model: currentModel,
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
      let displayedContent = '';
      const typewriterQueue = [];
      const typingState = { isTyping: false };

      // Typewriter effect function
      const typewriterEffect = () => {
        if (typewriterQueue.length === 0) {
          typingState.isTyping = false;
          return;
        }
        
        typingState.isTyping = true;
        const nextChunk = typewriterQueue.shift();
        displayedContent += nextChunk;
        
        setChats(prev => prev.map(chat => {
          if (chat.id === activeChat) {
            const updatedMessages = [...chat.messages];
            const lastMsg = updatedMessages[updatedMessages.length - 1];
            if (lastMsg.role === 'assistant') {
              lastMsg.content = displayedContent;
            }
            return { ...chat, messages: updatedMessages };
          }
          return chat;
        }));
        
        setTimeout(typewriterEffect, 20); // Adjust speed here (lower = faster)
      };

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
                typewriterQueue.push(data.content);
                
                if (!typingState.isTyping) {
                  typewriterEffect();
                }
              } else if (data.type === 'done') {
                // Wait for typewriter to finish
                const checkCompletion = () => {
                  if (!typingState.isTyping && typewriterQueue.length === 0) {
                    setIsStreaming(false);
                  } else {
                    setTimeout(checkCompletion, 50);
                  }
                };
                checkCompletion();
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
        className="fixed right-6 bottom-8 p-4 rounded-full shadow-lg transition-all duration-300 hover:scale-110 z-50 group"
        title="Open AI Chat"
        style={{
          background: 'linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)',
          color: '#f5f5f7',
          boxShadow: '0 8px 32px 0 rgba(116, 26, 176, 0.5)',
          width: '64px',
          height: '64px'
        }}
      >
        <MessageSquare className="w-4 h-4 mx-auto group-hover:scale-110 transition-transform duration-300" />
      </button>
    );
  }

  const currentChat = getCurrentChat();

  return (
    <>
      <style>{`
        @keyframes slideInFromRight {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        
        /* Custom scrollbar with gradient */
        .chat-scroll::-webkit-scrollbar {
          width: 8px;
        }
        
        .chat-scroll::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.3);
          border-radius: 10px;
        }
        
        .chat-scroll::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, #0A0A40, #741AB0, #FF66D9);
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .chat-scroll::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(135deg, #741AB0, #FF66D9, #F7E9F1);
        }
        
        /* Firefox scrollbar */
        .chat-scroll {
          scrollbar-width: thin;
          scrollbar-color: #741AB0 rgba(0, 0, 0, 0.3);
        }
      `}</style>
      
      {/* Model Change Warning Modal */}
      {showModelWarning && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(10px)'
        }}>
          <div className="rounded-2xl p-6 max-w-md mx-4" style={{
            background: 'rgba(0, 0, 0, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 20px 60px 0 rgba(116, 26, 176, 0.4)'
          }}>
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 flex-shrink-0" style={{ color: '#FF66D9' }} />
              <div>
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Change AI Model?
                </h3>
                <p className="text-sm" style={{ color: '#a1a1a6' }}>
                  Changing the model will create a new chat. Your current conversation will be preserved in the existing chat.
                </p>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={cancelModelChange}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:bg-white/10"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#f5f5f7'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmModelChange}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)',
                  color: '#f5f5f7',
                  boxShadow: '0 4px 12px rgba(116, 26, 176, 0.4)'
                }}
              >
                Create New Chat
              </button>
            </div>
          </div>
        </div>
      )}

      <div 
        className="fixed right-0 top-0 h-screen flex flex-col z-40 transition-all duration-300 ease-out" 
        style={{
          width: `${panelWidth}px`,
          background: 'rgba(0, 0, 0, 0.95)',
          backdropFilter: 'blur(20px)',
          borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
          transform: 'translateX(0)',
          animation: 'slideInFromRight 0.3s ease-out'
        }}
      >
        {/* Resize Handle */}
        <div
          ref={resizeRef}
          onMouseDown={handleMouseDown}
          className="absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-gradient-to-b hover:from-[#0A0A40] hover:via-[#741AB0] hover:to-[#FF66D9] transition-all group"
          style={{
            background: isResizing ? 'linear-gradient(to bottom, #0A0A40, #741AB0, #FF66D9)' : 'transparent'
          }}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <GripVertical className="w-4 h-4" style={{ color: '#f5f5f7' }} />
          </div>
        </div>

        {/* Header */}
        <div className="h-14 flex items-center justify-between px-4" style={{
          background: 'linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4" style={{ color: '#f5f5f7' }} />
            <span className="text-sm font-semibold" style={{ color: '#f5f5f7' }}>AI Assistant</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={createNewChat}
              className="p-2 rounded-full transition-all hover:bg-white/10"
              title="New Chat"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                // border: '1px solid #0A0A40',
                color: '#0A0A40'
              }}
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={onToggle}
              className="p-2 rounded-full transition-all hover:bg-white/10"
              title="Close Panel"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                // border: '1px solid #0A0A40',
                color: '#0A0A40'
              }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Selector */}
        <div className="px-3 py-2.5 flex items-center gap-2" style={{
          background: 'rgba(255, 255, 255, 0.03)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <Settings className="w-3.5 h-3.5" style={{ color: '#a1a1a6' }} />
          <span className="text-xs font-medium" style={{ color: '#a1a1a6' }}>Model:</span>
          <select
            value={currentChat?.model || selectedModel}
            onChange={(e) => handleModelChange(e.target.value)}
            className="flex-1 text-xs px-3 py-1.5 rounded-lg focus:outline-none transition-all cursor-pointer"
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#f5f5f7',
              WebkitAppearance: 'none',
              MozAppearance: 'none',
              appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23f5f5f7' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 8px center',
              paddingRight: '28px'
            }}
          >
            <option value="gpt-4o" style={{ background: '#1a1a1a', color: '#f5f5f7', padding: '8px' }}>GPT-4o (Most Capable)</option>
            <option value="gpt-4o-mini" style={{ background: '#1a1a1a', color: '#f5f5f7', padding: '8px' }}>GPT-4o Mini (Fast)</option>
            <option value="gpt-4-turbo" style={{ background: '#1a1a1a', color: '#f5f5f7', padding: '8px' }}>GPT-4 Turbo</option>
            <option value="gpt-3.5-turbo" style={{ background: '#1a1a1a', color: '#f5f5f7', padding: '8px' }}>GPT-3.5 Turbo (Fastest)</option>
          </select>
        </div>

        {/* Chat Tabs */}
        <div className="flex items-center gap-2 px-3 py-2.5 overflow-x-auto" style={{
          background: 'rgba(255, 255, 255, 0.03)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          {chats.map(chat => (
            <div
              key={chat.id}
              className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all hover:bg-white/5"
              style={{
                background: activeChat === chat.id 
                  ? 'linear-gradient(135deg, rgba(10, 10, 64, 0.5) 0%, rgba(116, 26, 176, 0.3) 50%, rgba(255, 102, 217, 0.2) 100%)' 
                  : 'rgba(255, 255, 255, 0.05)',
                color: activeChat === chat.id ? '#f5f5f7' : '#a1a1a6',
                border: activeChat === chat.id 
                  ? '1px solid rgba(116, 26, 176, 0.5)' 
                  : '1px solid rgba(255, 255, 255, 0.1)'
              }}
            >
              <span
                onClick={() => setActiveChat(chat.id)}
                className="text-xs whitespace-nowrap font-medium"
              >
                {chat.title}
              </span>
              {chats.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteChat(chat.id);
                  }}
                  className="p-1 rounded-full transition-all hover:bg-red-500/30"
                  style={{ background: 'rgba(239, 68, 68, 0.2)' }}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 px-3 py-2.5" style={{
          background: 'rgba(255, 255, 255, 0.03)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <button
            onClick={addFileContext}
            disabled={!currentFile}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
            title="Add current file as context"
            style={{
              background: 'linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)',
              color: '#f5f5f7',
              boxShadow: '0 2px 8px rgba(116, 26, 176, 0.3)'
            }}
          >
            <FileCode className="w-3.5 h-3.5" />
            Add Context
          </button>
          <button
            onClick={() => updateChat(activeChat, { messages: [] })}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl font-medium transition-all hover:bg-white/10"
            title="Clear chat"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              color: '#f5f5f7',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 chat-scroll" style={{ background: '#000' }}>
          {currentChat.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full">
              <div className="relative mb-6">
                <div className="absolute inset-0 blur-2xl opacity-30" style={{
                  background: 'linear-gradient(135deg, #0A0A40, #741AB0, #FF66D9)'
                }} />
                <MessageSquare className="w-16 h-16 relative" style={{ color: '#741AB0' }} />
              </div>
              <p className="text-sm text-center font-medium" style={{ color: '#f5f5f7' }}>
                Start a conversation with AI
              </p>
              <p className="text-xs text-center mt-2 max-w-xs" style={{ color: '#a1a1a6' }}>
                Ask about code, debugging, or get explanations. Add files as context for better assistance.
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
                {/* File Context Display */}
                {message.role === 'system' && message.fileContext && (
                  <div
                    className="max-w-[85%] rounded-2xl px-3 py-2.5 mb-2 group"
                    style={{
                      background: 'rgba(116, 26, 176, 0.15)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(116, 26, 176, 0.4)',
                      color: '#f5f5f7'
                    }}
                  >
                    <div className="flex items-center gap-2 justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg" style={{ background: 'rgba(255, 102, 217, 0.2)' }}>
                          <FileCode className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#FF66D9' }} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold" style={{ color: '#f5f5f7' }}>
                            {message.fileContext.name}
                          </span>
                          <span className="text-[10px] font-medium" style={{ color: '#a1a1a6' }}>
                            {message.fileContext.path}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => removeFileContext(message.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-red-500/20"
                        title="Remove context"
                      >
                        <X className="w-3 h-3" style={{ color: '#f5f5f7' }} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Regular Messages */}
                {!(message.role === 'system' && message.fileContext) && (
                  <div
                    className="max-w-[85%] rounded-2xl px-4 py-3"
                    style={{
                      background: message.role === 'user'
                        ? 'linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)'
                        : 'rgba(255, 255, 255, 0.05)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#f5f5f7',
                      boxShadow: message.role === 'user' 
                        ? '0 4px 12px rgba(116, 26, 176, 0.3)' 
                        : 'none'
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
                            border: '1px solid rgba(116, 26, 176, 0.5)',
                            color: '#f5f5f7'
                          }}
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveEditedMessage(message.id)}
                            className="flex items-center gap-1 px-2 py-1 text-xs rounded transition-all hover:scale-105"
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
                            className="flex items-center gap-1 px-2 py-1 text-xs rounded transition-all hover:bg-white/10"
                            style={{
                              background: 'rgba(255, 255, 255, 0.05)',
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
                        <div className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                          {message.content.split('```').map((part, i) => {
                            if (i % 2 === 1) {
                              // Code block
                              const lines = part.split('\n');
                              const language = lines[0]?.trim() || '';
                              const code = lines.slice(language ? 1 : 0).join('\n');
                              
                              return (
                                <div key={i} className="my-3">
                                  {language && (
                                    <div className="px-3 py-1 text-[10px] font-semibold uppercase rounded-t-lg" style={{
                                      background: 'rgba(116, 26, 176, 0.3)',
                                      color: '#FF66D9',
                                      borderBottom: '1px solid rgba(116, 26, 176, 0.4)'
                                    }}>
                                      {language}
                                    </div>
                                  )}
                                  <pre className={`p-3 overflow-x-auto ${language ? 'rounded-b-lg' : 'rounded-lg'}`} style={{
                                    background: 'rgba(0, 0, 0, 0.7)',
                                    backdropFilter: 'blur(10px)',
                                    border: '1px solid rgba(116, 26, 176, 0.3)'
                                  }}>
                                    <code className="text-xs font-mono leading-relaxed">{code}</code>
                                  </pre>
                                </div>
                              );
                            }
                            // Format regular text with bold, italic, inline code
                            return (
                              <span key={i}>
                                {part.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g).map((segment, j) => {
                                  if (segment.startsWith('**') && segment.endsWith('**')) {
                                    return <strong key={j} className="font-bold">{segment.slice(2, -2)}</strong>;
                                  }
                                  if (segment.startsWith('*') && segment.endsWith('*') && !segment.startsWith('**')) {
                                    return <em key={j} className="italic">{segment.slice(1, -1)}</em>;
                                  }
                                  if (segment.startsWith('`') && segment.endsWith('`')) {
                                    return (
                                      <code key={j} className="px-1.5 py-0.5 rounded text-xs font-mono" style={{
                                        background: 'rgba(116, 26, 176, 0.2)',
                                        color: '#FF66D9'
                                      }}>
                                        {segment.slice(1, -1)}
                                      </code>
                                    );
                                  }
                                  return segment;
                                })}
                              </span>
                            );
                          })}
                        </div>
                        {message.isEdited && (
                          <span className="text-xs opacity-60 mt-1.5 block">(edited)</span>
                        )}
                      </>
                    )}
                  </div>
                )}
                
                {message.role === 'user' && !editingMessageId && !(message.role === 'system' && message.fileContext) && (
                  <button
                    onClick={() => startEditingMessage(message.id, message.content)}
                    className="mt-1.5 px-2 py-1 text-xs flex items-center gap-1 rounded-lg transition-all hover:bg-white/10"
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
        <div className="p-4" style={{
          background: 'rgba(255, 255, 255, 0.03)',
          backdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          {isStreaming && (
            <div className="mb-3 flex items-center justify-between px-4 py-2.5 rounded-xl" style={{
              background: 'rgba(116, 26, 176, 0.15)',
              border: '1px solid rgba(116, 26, 176, 0.3)'
            }}>
              <div className="flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#FF66D9' }} />
                <span className="text-xs font-semibold" style={{ color: '#f5f5f7' }}>AI is responding...</span>
              </div>
              <button
                onClick={pauseStream}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all hover:bg-red-500/30"
                style={{
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#f5f5f7'
                }}
              >
                <PauseCircle className="w-3 h-3" />
                Stop
              </button>
            </div>
          )}
          
          <div className="flex gap-2.5">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask AI anything... (Shift+Enter for new line)"
              className="flex-1 text-sm px-4 py-3 rounded-2xl focus:outline-none resize-none transition-all leading-relaxed"
              rows={2}
              disabled={isStreaming}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#f5f5f7'
              }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isStreaming}
              className="px-4 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
              title="Send message"
              style={{
                background: 'linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)',
                color: '#f5f5f7',
                boxShadow: '0 4px 12px rgba(116, 26, 176, 0.3)'
              }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AIChatPanel;
