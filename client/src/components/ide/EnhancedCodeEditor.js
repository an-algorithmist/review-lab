import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Save, 
  X, 
  FolderOpen, 
  Code, 
  Terminal as TerminalIcon, 
  Eye, 
  RefreshCw,
  Loader2,
  FileCode,
  ChevronRight,
  ChevronDown,
  File
} from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import { Terminal as XTerminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import io from 'socket.io-client';
import 'xterm/css/xterm.css';
import AIChatPanel from './AIChatPanel';

// Helper to detect file language
const getLanguageFromFilename = (filename) => {
  if (!filename) return 'plaintext';
  const ext = filename.split('.').pop().toLowerCase();
  const languageMap = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    cs: 'csharp',
    php: 'php',
    rb: 'ruby',
    go: 'go',
    rs: 'rust',
    swift: 'swift',
    kt: 'kotlin',
    html: 'html',
    css: 'css',
    scss: 'scss',
    less: 'less',
    json: 'json',
    xml: 'xml',
    yaml: 'yaml',
    yml: 'yaml',
    md: 'markdown',
    sql: 'sql',
    sh: 'shell',
    bash: 'shell',
    tex: 'latex',
  };
  return languageMap[ext] || 'plaintext';
};

const EnhancedCodeEditor = ({ projectId, onClose, userRole }) => {
  // File management states
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isModified, setIsModified] = useState(false);
  
  // Multi-file tab management
  // eslint-disable-next-line no-unused-vars
  const [openTabs, setOpenTabs] = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  
  // Sidebar state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState(new Set(['root'])); // Start with root expanded
  
  // Tab management
  const [currentTab, setCurrentTab] = useState(0); // 0: Editor, 1: Terminal, 2: Preview
  
  // Terminal states
  const terminalRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);
  const socketRef = useRef(null);
  const [terminalSessionId, setTerminalSessionId] = useState(null);
  const [terminalConnected, setTerminalConnected] = useState(false);
  const [manuallyClosedTerminal, setManuallyClosedTerminal] = useState(false);
  const inputBuffer = useRef(""); // Buffer for input characters
  
  // Preview states
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewPort] = useState(3000);
  const iframeRef = useRef(null);

  // AI Chat states
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Close confirmation state
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  useEffect(() => {
    loadProjectFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupTerminal();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadProjectFiles = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/projects/${projectId}/files`);
      setFiles(res.data.files || []);
      toast.success('Project files loaded');
    } catch (error) {
      console.error('Error loading files:', error);
      toast.error(error.response?.data?.message || 'Failed to load project files');
    } finally {
      setLoading(false);
    }
  };

  const loadFileContent = async (file) => {
    // Don't load if it's a directory
    if (file.type === 'directory') {
      toggleFolder(file.path);
      return;
    }
    
    try {
      setLoading(true);
      const res = await axios.get(`/api/projects/${projectId}/files/${encodeURIComponent(file.path)}`);
      setFileContent(res.data.content);
      setOriginalContent(res.data.content);
      setSelectedFile(file);
      setIsModified(false);
    } catch (error) {
      console.error('Error loading file:', error);
      toast.error(error.response?.data?.message || 'Failed to load file content');
    } finally {
      setLoading(false);
    }
  };

  const saveFile = async () => {
    if (!selectedFile) {
      toast.error('No file selected');
      return;
    }

    try {
      setSaving(true);
      await axios.put(
        `/api/projects/${projectId}/files/${encodeURIComponent(selectedFile.path)}`,
        { content: fileContent }
      );
      setOriginalContent(fileContent);
      setIsModified(false);
      toast.success('File saved successfully');
    } catch (error) {
      console.error('Error saving file:', error);
      toast.error(error.response?.data?.message || 'Failed to save file');
    } finally {
      setSaving(false);
    }
  };

  const handleEditorChange = (value) => {
    setFileContent(value);
    setIsModified(value !== originalContent);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveFile();
    }
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFile, fileContent]);

  // Terminal functions
  const initializeTerminal = async () => {
    console.log('[Terminal Init] Starting initialization...');
    console.log('[Terminal Init] terminalConnected:', terminalConnected);
    console.log('[Terminal Init] manuallyClosedTerminal:', manuallyClosedTerminal);
    
    if (terminalConnected) {
      console.log('[Terminal Init] Terminal already connected, skipping initialization');
      return;
    }

    try {
      console.log('[Terminal Init] Creating terminal session...');
      // Start terminal session - use correct endpoint based on user role
      const endpoint = userRole === 'admin' 
        ? `/api/admin/terminal/${projectId}/start`
        : `/api/student/terminal/${projectId}/start`;
      
      console.log('[Terminal Init] Endpoint:', endpoint);
      const res = await axios.post(endpoint);
      const sessionId = res.data.data.sessionId;
      console.log('[Terminal Init] Session ID received:', sessionId);
      setTerminalSessionId(sessionId);

      console.log('[Terminal Init] Creating XTerminal instance...');
      console.log('[Terminal Init] terminalRef.current:', terminalRef.current);
      
      // Initialize xterm
      const term = new XTerminal({
        cursorBlink: true,
        cursorStyle: 'bar',
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: '#000000',
          foreground: '#ffffff',
        },
        convertEol: true,
      });

      console.log('[Terminal Init] XTerminal created, loading FitAddon...');
      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      
      console.log('[Terminal Init] Opening terminal in container...');
      if (!terminalRef.current) {
        console.error('[Terminal Init] ERROR: terminalRef.current is null!');
        toast.error('Terminal container not found');
        return;
      }
      
      term.open(terminalRef.current);
      console.log('[Terminal Init] Terminal opened, calling fit...');
      
      try {
        fitAddon.fit();
        console.log('[Terminal Init] Fit successful');
      } catch (fitError) {
        console.error('[Terminal Init] Fit error:', fitError);
      }

      // Store refs BEFORE connecting socket
      xtermRef.current = term;
      fitAddonRef.current = fitAddon;
      
      console.log('[Terminal Init] XTerminal stored in refs');
      console.log('[Terminal Init] Terminal element children:', terminalRef.current.children.length);

      // Write initial message to confirm terminal is ready
      term.writeln('\x1b[36mTerminal initialized. Connecting to session...\x1b[0m');

      // Connect to socket - use /terminal namespace with token
      console.log('[Terminal Init] Connecting to socket...');
      const token = localStorage.getItem('token');
      const socket = io('/terminal', {
        query: { 
          sessionId,
          token
        },
      });

      socket.on('connect', () => {
        console.log('[Terminal Socket] Connected to socket');
        setTerminalConnected(true);
        toast.success('Terminal connected');
      });

      socket.on('connected', (data) => {
        console.log('[Terminal Socket] Session connected:', data);
        if (xtermRef.current) {
          xtermRef.current.writeln('\x1b[32mSession connected successfully!\x1b[0m');
        }
        // Send a newline to get initial prompt
        setTimeout(() => {
          if (socket.connected && xtermRef.current) {
            console.log('[Terminal Socket] Requesting initial prompt...');
            socket.emit('terminal-input', '\n');
          }
        }, 300);
      });

      socket.on('output', (data) => {
        console.log('[Terminal Socket] Received output (length: ' + data.length + '):', data.substring(0, 100));
        if (xtermRef.current) {
          try {
            xtermRef.current.write(data);
          } catch (error) {
            console.error('[Terminal Socket] Error writing to terminal:', error);
          }
        } else {
          console.warn('[Terminal Socket] XTerm instance not available');
        }
      });

      socket.on('error', (data) => {
        console.error('[Terminal Socket] Error:', data);
        if (xtermRef.current) {
          xtermRef.current.write(`\r\n\x1b[31mError: ${data.message}\x1b[0m\r\n`);
        }
        toast.error(data.message);
      });

      socket.on('terminated', (data) => {
        console.log('[Terminal Socket] Terminated:', data);
        term.write(`\r\n\x1b[33m${data.message}\x1b[0m\r\n`);
        cleanupTerminal();
      });

      socket.on('disconnect', () => {
        console.log('[Terminal Socket] Disconnected');
        setTerminalConnected(false);
      });

      // Handle terminal input - ROBUST INPUT HANDLING (same as Terminal.js)
      inputBuffer.current = ""; // Reset buffer
      term.onData((data) => {
        if (!socket || !socket.connected) {
          console.warn('[Terminal Input] Input received but socket is not connected');
          if (xtermRef.current) {
            xtermRef.current.write('\r\n\x1b[33mTerminal not connected. Please reconnect.\x1b[0m\r\n');
          }
          return;
        }

        const code = data.charCodeAt(0);
        const timestamp = new Date().toLocaleTimeString();

        if (data === "\r") {
          // Enter key - send buffered command
          console.log(`[Terminal Input ${timestamp}] Enter pressed. Sending buffer: "${inputBuffer.current}\\n"`);
          socket.emit('terminal-input', inputBuffer.current + "\n");
          // Local echo for Enter
          if (xtermRef.current) {
            xtermRef.current.write("\r\n");
          }
          inputBuffer.current = ""; // Clear buffer
        } else if (data === "\x7F") {
          // Backspace (DEL)
          if (inputBuffer.current.length > 0) {
            console.log(`[Terminal Input ${timestamp}] Backspace pressed`);
            // Local echo for Backspace
            if (xtermRef.current) {
              xtermRef.current.write("\b \b");
            }
            // Remove last character from buffer
            inputBuffer.current = inputBuffer.current.slice(0, -1);
            // Send backspace to backend
            socket.emit('terminal-input', data);
          }
        } else if (code < 32) {
          // Control characters (Ctrl+C, Ctrl+D, etc.)
          console.log(`[Terminal Input ${timestamp}] Control character (code: ${code}). Sending to backend`);
          socket.emit('terminal-input', data);
          // No local echo for control characters
        } else if (code >= 32) {
          // Printable characters
          console.log(`[Terminal Input ${timestamp}] Printable character: '${data}'. Local echo + buffering`);
          // LOCAL ECHO - show character immediately
          if (xtermRef.current) {
            xtermRef.current.write(data);
          }
          // Add to buffer
          inputBuffer.current += data;
          // Don't send yet - wait for Enter
        }
      });

      socketRef.current = socket;

      // Handle resize
      const handleResize = () => {
        try {
          if (fitAddon && term && terminalRef.current) {
            // Check if terminal container has valid dimensions
            const rect = terminalRef.current.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              fitAddon.fit();
              const { rows, cols } = term;
              if (rows > 0 && cols > 0) {
                socket.emit('resize', { rows, cols });
              }
            }
          }
        } catch (error) {
          console.error('Error resizing terminal:', error);
        }
      };
      window.addEventListener('resize', handleResize);
      
      // Initial resize
      setTimeout(handleResize, 150);
      
      // Mark as not manually closed since it successfully connected
      setManuallyClosedTerminal(false);
      console.log('[Terminal Init] Initialization complete!');
    } catch (error) {
      console.error('[Terminal Init] Error during initialization:', error);
      toast.error('Failed to start terminal');
    }
  };

  const cleanupTerminal = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    if (xtermRef.current) {
      xtermRef.current.dispose();
      xtermRef.current = null;
    }
    if (terminalSessionId) {
      // Use correct endpoint based on user role
      const endpoint = userRole === 'admin' 
        ? `/api/admin/terminal/${terminalSessionId}/terminate`
        : `/api/student/terminal/${terminalSessionId}/terminate`;
      axios.post(endpoint).catch(console.error);
    }
    // Reset input buffer
    inputBuffer.current = "";
    setTerminalConnected(false);
    setTerminalSessionId(null);
  };

  const handleTerminateTerminal = () => {
    if (!terminalConnected) {
      toast.error('Terminal not connected');
      return;
    }
    setManuallyClosedTerminal(true); // Mark as manually closed
    cleanupTerminal();
    toast.success('Terminal session terminated');
  };

  const handleReconnectTerminal = async () => {
    setManuallyClosedTerminal(false); // Reset manual close flag
    await initializeTerminal();
  };

  const refreshPreview = () => {
    if (iframeRef.current) {
      const currentSrc = iframeRef.current.src;
      iframeRef.current.src = currentSrc;
      toast.success('Preview refreshed');
    }
  };

  const handleCloseIDE = () => {
    // Check if there are unsaved changes
    if (isModified) {
      setShowCloseConfirm(true);
    } else {
      // No unsaved changes, close directly
      cleanupTerminal();
      onClose();
    }
  };

  const confirmClose = () => {
    cleanupTerminal();
    setShowCloseConfirm(false);
    onClose();
  };

  const cancelClose = () => {
    setShowCloseConfirm(false);
  };

  // Handle tab change
  const handleTabChange = (event, newValue) => {
    console.log('[Tab Change] Switching to tab:', newValue);
    console.log('[Tab Change] terminalConnected:', terminalConnected);
    console.log('[Tab Change] manuallyClosedTerminal:', manuallyClosedTerminal);
    console.log('[Tab Change] terminalRef.current:', terminalRef.current);
    console.log('[Tab Change] xtermRef.current:', xtermRef.current);
    
    setCurrentTab(newValue);
    
    // Initialize terminal when switching to terminal tab (only if not manually closed and not already connected)
    if (newValue === 1 && !terminalConnected && !manuallyClosedTerminal) {
      console.log('[Tab Change] Will initialize terminal...');
      // Wait for DOM to be ready
      setTimeout(() => {
        if (terminalRef.current) {
          console.log('[Tab Change] Terminal ref is ready, initializing...');
          initializeTerminal();
        } else {
          console.error('[Tab Change] Terminal ref not ready after timeout');
          toast.error('Terminal container not found. Please try again.');
        }
      }, 200);
    }
    
    // Refit terminal when switching back to terminal tab
    if (newValue === 1 && terminalConnected && fitAddonRef.current && xtermRef.current) {
      console.log('[Tab Change] Terminal already connected, refitting in 150ms...');
      setTimeout(() => {
        try {
          // Check if terminal container is visible and has dimensions
          if (terminalRef.current) {
            const rect = terminalRef.current.getBoundingClientRect();
            console.log('[Tab Change] Terminal container dimensions:', {
              width: rect.width,
              height: rect.height,
              display: window.getComputedStyle(terminalRef.current).display,
              visibility: window.getComputedStyle(terminalRef.current).visibility
            });
            
            if (rect.width > 0 && rect.height > 0) {
              console.log('[Tab Change] Calling fit...');
              fitAddonRef.current.fit();
              const { rows, cols } = xtermRef.current;
              if (socketRef.current && socketRef.current.connected) {
                socketRef.current.emit('resize', { rows, cols });
              }
              console.log('[Tab Change] Fit complete');
            } else {
              console.warn('[Tab Change] Terminal container has no dimensions, skipping fit');
            }
          } else {
            console.error('[Tab Change] terminalRef.current is null');
          }
        } catch (error) {
          console.error('[Tab Change] Error fitting terminal:', error);
        }
      }, 150); // Increased timeout to ensure DOM is ready
    }
  };

  // Toggle folder expansion
  const toggleFolder = (folderPath) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderPath)) {
        newSet.delete(folderPath);
      } else {
        newSet.add(folderPath);
      }
      return newSet;
    });
  };

  // Recursive file tree renderer
  const renderFileTree = (fileList, depth = 0) => {
    return fileList.map((item, index) => {
      const isExpanded = expandedFolders.has(item.path || 'root');
      const paddingLeft = depth * 12 + 8;

      if (item.type === 'directory') {
        return (
          <div key={`${item.path}-${index}`}>
            {/* Directory Header */}
            <div
              className="group flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors text-gray-400 hover:bg-[#2a2d2e]"
              style={{ paddingLeft: `${paddingLeft}px` }}
              onClick={() => toggleFolder(item.path)}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 flex-shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 flex-shrink-0" />
              )}
              <FolderOpen className={`w-4 h-4 flex-shrink-0 ${isExpanded ? 'text-blue-400' : ''}`} />
              <span className="text-xs flex-1 truncate">{item.name}</span>
            </div>
            {/* Directory Children */}
            {isExpanded && item.children && item.children.length > 0 && (
              <div>
                {renderFileTree(item.children, depth + 1)}
              </div>
            )}
          </div>
        );
      } else {
        // File
        return (
          <div
            key={`${item.path}-${index}`}
            className={`group flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
              selectedFile?.path === item.path
                ? 'bg-[#37373d] text-white'
                : 'text-gray-400 hover:bg-[#2a2d2e]'
            }`}
            style={{ paddingLeft: `${paddingLeft + 20}px` }}
            onClick={() => loadFileContent(item)}
          >
            <File className="w-4 h-4 flex-shrink-0" />
            <span className="text-xs flex-1 truncate">{item.name}</span>
            {isModified && selectedFile?.path === item.path && (
              <span className="text-orange-400">●</span>
            )}
          </div>
        );
      }
    });
  };

  return (
    <div className="fixed inset-0 h-screen flex flex-col" style={{ background: '#000', zIndex: 99999 }}>
      {/* Top Header Bar - VS Code Style */}
      <div className="h-10 flex items-center justify-between px-4" style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div className="flex items-center gap-3">
          <FolderOpen className="w-4 h-4" style={{ color: '#f5f5f7' }} />
          <span className="text-xs font-medium" style={{ color: '#f5f5f7' }}>Project IDE</span>
          {selectedFile && (
            <>
              <span style={{ color: '#a1a1a6' }}>|</span>
              <span className="text-xs" style={{ color: '#f5f5f7' }}>{selectedFile.name}</span>
              {isModified && <span className="text-xs" style={{ color: '#f59e0b' }}>●</span>}
            </>
          )}
        </div>
        <button
          onClick={handleCloseIDE}
          className="p-1 rounded transition-all hover:bg-red-500/20"
          title="Close IDE"
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            color: '#f5f5f7'
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main IDE Container */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div 
          className={`transition-all duration-300 ${
            sidebarCollapsed ? 'w-12' : 'w-64'
          } flex flex-col`}
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            borderRight: '1px solid rgba(255, 255, 255, 0.1)'
          }}
        >
          {/* Sidebar Header */}
          <div className="h-9 flex items-center justify-between px-3" style={{
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            {!sidebarCollapsed && (
              <span className="text-xs uppercase font-semibold tracking-wide" style={{ color: '#a1a1a6' }}>
                Explorer
              </span>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-1 rounded transition-all"
              style={{
                background: 'rgba(255, 255, 255, 0.1)'
              }}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" style={{ color: '#a1a1a6' }} />
              ) : (
                <ChevronDown className="w-4 h-4" style={{ color: '#a1a1a6' }} />
              )}
            </button>
          </div>

          {/* File Tree */}
          {!sidebarCollapsed && (
            <div className="flex-1 overflow-y-auto p-2">
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#667eea' }} />
                </div>
              ) : (
                <div className="space-y-1">
                  {renderFileTree(files)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Main Editor Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tab Bar */}
          <div className="h-9 flex items-center" style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <div className="flex items-center h-full">
              {/* Editor Tab */}
              <button
                onClick={() => setCurrentTab(0)}
                className="h-full px-4 text-xs font-medium transition-all"
                style={{
                  background: currentTab === 0 ? 'rgba(102, 126, 234, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                  color: currentTab === 0 ? '#f5f5f7' : '#a1a1a6',
                  borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                  borderTop: currentTab === 0 ? '2px solid #667eea' : 'none'
                }}
              >
                <div className="flex items-center gap-2">
                  <Code className="w-3.5 h-3.5" />
                  Editor
                </div>
              </button>
              
              {/* Terminal Tab */}
              <button
                onClick={() => handleTabChange(null, 1)}
                className="h-full px-4 text-xs font-medium transition-all"
                style={{
                  background: currentTab === 1 ? 'rgba(102, 126, 234, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                  color: currentTab === 1 ? '#f5f5f7' : '#a1a1a6',
                  borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                  borderTop: currentTab === 1 ? '2px solid #667eea' : 'none'
                }}
              >
                <div className="flex items-center gap-2">
                  <TerminalIcon className="w-3.5 h-3.5" />
                  Terminal
                </div>
              </button>
              
              {/* Preview Tab */}
              <button
                onClick={() => setCurrentTab(2)}
                className="h-full px-4 text-xs font-medium transition-all"
                style={{
                  background: currentTab === 2 ? 'rgba(102, 126, 234, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                  color: currentTab === 2 ? '#f5f5f7' : '#a1a1a6',
                  borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                  borderTop: currentTab === 2 ? '2px solid #667eea' : 'none'
                }}
              >
                <div className="flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </div>
              </button>
            </div>

            {/* Action Buttons */}
            <div className="ml-auto flex items-center gap-1 px-2">
              {currentTab === 0 && (
                <button
                  onClick={saveFile}
                  disabled={!selectedFile || saving || !isModified}
                  className="p-1.5 rounded transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Save File (Ctrl+S)"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.1)'
                  }}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#667eea' }} />
                  ) : (
                    <Save className="w-4 h-4" style={{ color: '#a1a1a6' }} />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-hidden relative">
            {/* Editor Tab */}
            <div 
              className="absolute inset-0 flex flex-col bg-[#1e1e1e]" 
              style={{ display: currentTab === 0 ? 'flex' : 'none' }}
            >
              {selectedFile ? (
                <Editor
                  height="100%"
                  language={getLanguageFromFilename(selectedFile.name)}
                  value={fileContent}
                  onChange={handleEditorChange}
                  theme="vs-dark"
                  loading={
                    <div className="flex items-center justify-center h-full bg-[#1e1e1e]">
                      <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    </div>
                  }
                  options={{
                    fontSize: 13,
                    fontFamily: 'Fira Code, Menlo, Monaco, "Courier New", monospace',
                    fontLigatures: true,
                    minimap: { enabled: true },
                    scrollBeyondLastLine: false,
                    wordWrap: 'on',
                    automaticLayout: true,
                    suggestOnTriggerCharacters: true,
                    quickSuggestions: { other: true, comments: true, strings: true },
                    parameterHints: { enabled: true },
                    suggestSelection: 'recentlyUsed',
                    tabCompletion: 'on',
                    wordBasedSuggestions: true,
                    formatOnPaste: true,
                    formatOnType: true,
                    autoClosingBrackets: 'always',
                    autoClosingQuotes: 'always',
                    autoClosingOvertype: 'always',
                    autoIndent: 'full',
                    lineNumbers: 'on',
                    renderLineHighlight: 'all',
                    renderWhitespace: 'selection',
                    cursorBlinking: 'smooth',
                    cursorSmoothCaretAnimation: true,
                    smoothScrolling: true,
                    matchBrackets: 'always',
                    bracketPairColorization: { enabled: true },
                    folding: true,
                    foldingStrategy: 'indentation',
                    showFoldingControls: 'always',
                    snippetSuggestions: 'top',
                    tabSize: 2,
                    insertSpaces: true,
                    detectIndentation: true,
                  }}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center bg-[#1e1e1e]">
                  <FileCode className="w-16 h-16 mb-4" style={{ color: '#667eea', opacity: 0.3 }} />
                  <h3 className="text-lg font-medium mb-2" style={{ color: '#f5f5f7' }}>No file selected</h3>
                  <p className="text-sm" style={{ color: '#a1a1a6' }}>Select a file from the explorer to start editing</p>
                </div>
              )}
            </div>
            {/* Terminal Tab */}
            <div 
              className="absolute inset-0 flex flex-col bg-black" 
              style={{ display: currentTab === 1 ? 'flex' : 'none' }}
            >
              {/* Terminal Toolbar */}
              <div className="h-9 flex items-center px-3 gap-2" style={{
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(20px)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div className="flex-1"></div>
                <button
                  className="px-2 py-1 text-xs rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                  onClick={handleTerminateTerminal}
                  disabled={!terminalConnected}
                  title="Close Terminal"
                  style={{
                    background: 'rgba(249, 115, 22, 0.3)',
                    border: '1px solid rgba(249, 115, 22, 0.5)',
                    color: '#f5f5f7'
                  }}
                >
                  <X className="w-3 h-3" />
                  Close
                </button>
              </div>

              {/* Terminal Container */}
              <div className="flex-1 relative">
                {/* Terminal Element - Always rendered but visibility controlled */}
                <div 
                  className="absolute inset-0 bg-black" 
                  ref={terminalRef}
                  style={{ 
                    visibility: terminalConnected || (!terminalConnected && !manuallyClosedTerminal && terminalSessionId) ? 'visible' : 'hidden',
                    zIndex: 1
                  }}
                />
                
                {/* Loading State */}
                {!terminalConnected && !manuallyClosedTerminal && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: '#000', zIndex: 2 }}>
                    <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#667eea' }} />
                    <p className="text-sm" style={{ color: '#f5f5f7' }}>Connecting to terminal...</p>
                    <p className="text-xs mt-2" style={{ color: '#a1a1a6' }}>
                      {terminalSessionId ? 'Establishing socket connection...' : 'Starting session...'}
                    </p>
                  </div>
                )}
                
                {/* Reconnect State */}
                {manuallyClosedTerminal && !terminalConnected && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: '#000', zIndex: 2 }}>
                    <TerminalIcon className="w-16 h-16 mb-4" style={{ color: '#667eea', opacity: 0.3 }} />
                    <p className="text-base mb-4" style={{ color: '#f5f5f7' }}>Terminal Closed</p>
                    <button
                      onClick={handleReconnectTerminal}
                      className="px-4 py-2 rounded-lg transition-all flex items-center gap-2"
                      style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: '#f5f5f7'
                      }}
                    >
                      <RefreshCw className="w-4 h-4" />
                      Reconnect Terminal
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Preview Tab */}
            <div 
              className="absolute inset-0 flex flex-col bg-white" 
              style={{ display: currentTab === 2 ? 'flex' : 'none' }}
            >
              {/* Preview Toolbar */}
              <div className="h-9 flex items-center px-3 gap-2" style={{
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(20px)',
                borderBottom: '1px solid rgba(0, 0, 0, 0.1)'
              }}>
                <span className="text-xs font-medium" style={{ color: '#6b7280' }}>URL:</span>
                <input
                  type="text"
                  className="flex-1 px-2 py-1 text-xs rounded focus:outline-none"
                  value={previewUrl || `http://localhost:${previewPort}`}
                  onChange={(e) => setPreviewUrl(e.target.value)}
                  placeholder="http://localhost:3000"
                  style={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    color: '#000'
                  }}
                />
                <button
                  onClick={refreshPreview}
                  className="p-1 rounded transition-all"
                  title="Refresh Preview"
                  style={{
                    background: 'rgba(102, 126, 234, 0.1)',
                    color: '#667eea'
                  }}
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {/* Preview Content */}
              <div className="flex-1 relative bg-white">
                {previewUrl ? (
                  <iframe
                    ref={iframeRef}
                    src={previewUrl}
                    className="absolute inset-0 w-full h-full border-0"
                    title="Live Preview"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: 'rgba(249, 250, 251, 0.95)' }}>
                    <Eye className="w-16 h-16 mb-4" style={{ color: '#667eea', opacity: 0.3 }} />
                    <h3 className="text-lg font-medium mb-2" style={{ color: '#4b5563' }}>No Preview Available</h3>
                    <p className="text-sm mb-4" style={{ color: '#6b7280' }}>Start your development server first</p>
                    <button
                      onClick={() => setCurrentTab(1)}
                      className="px-4 py-2 rounded-lg transition-all flex items-center gap-2"
                      style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: '#fff'
                      }}
                    >
                      <TerminalIcon className="w-4 h-4" />
                      Go to Terminal
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status Bar */}
          <div className="h-6 flex items-center justify-between px-3 text-xs" style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: '#f5f5f7'
          }}>
            <div className="flex items-center gap-4">
              <span>{selectedFile ? `${selectedFile.name}` : 'No file open'}</span>
              {selectedFile && (
                <>
                  <span style={{ opacity: 0.6 }}>|</span>
                  <span>{getLanguageFromFilename(selectedFile.name)}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              {currentTab === 1 && (
                <span style={{ color: terminalConnected ? '#22c55e' : '#ef4444' }}>
                  {terminalConnected ? '● Connected' : '○ Disconnected'}
                </span>
              )}
              <span>UTF-8</span>
              <span>LF</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Chat Panel */}
      <AIChatPanel 
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen(!isChatOpen)}
        projectId={projectId}
        currentFile={selectedFile}
      />

      {/* Close Confirmation Modal */}
      {showCloseConfirm && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100000 
        }}>
          <div 
            className="rounded-2xl p-6 max-w-md w-full mx-4"
            style={{
              background: 'rgba(30, 30, 30, 0.95)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
            }}
          >
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 rounded-full" style={{ background: 'rgba(239, 68, 68, 0.2)' }}>
                <X className="w-6 h-6" style={{ color: '#ef4444' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Close IDE?
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: '#a1a1a6' }}>
                  {isModified 
                    ? 'You have unsaved changes. Are you sure you want to close the IDE? Your changes will be lost.'
                    : 'Are you sure you want to close the IDE?'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={cancelClose}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all"
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#f5f5f7'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmClose}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: '#fff'
                }}
              >
                {isModified ? 'Close Anyway' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedCodeEditor;

