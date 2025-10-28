import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Save, 
  X, 
  FolderOpen, 
  Code, 
  Terminal as TerminalIcon, 
  Eye, 
  Play, 
  Download, 
  StopCircle, 
  RefreshCw,
  Loader2,
  FileCode
} from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import Split from 'react-split';
import { Terminal as XTerminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import io from 'socket.io-client';
import 'xterm/css/xterm.css';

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

      xtermRef.current = term;
      fitAddonRef.current = fitAddon;
      
      console.log('[Terminal Init] XTerminal stored in refs');
      console.log('[Terminal Init] Terminal element children:', terminalRef.current.children.length);

      xtermRef.current = term;
      fitAddonRef.current = fitAddon;
      
      console.log('[Terminal Init] XTerminal stored in refs');
      console.log('[Terminal Init] Terminal element children:', terminalRef.current.children.length);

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
      });

      socket.on('output', (data) => {
        console.log('[Terminal Socket] Received output:', data.substring(0, 50));
        term.write(data);
      });

      socket.on('error', (data) => {
        console.error('[Terminal Socket] Error:', data);
        term.write(`\r\n\x1b[31mError: ${data.message}\x1b[0m\r\n`);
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
        if (!socket.connected) {
          console.warn('[Terminal Input] Input received but socket is not connected');
          return;
        }

        const code = data.charCodeAt(0);
        const timestamp = new Date().toLocaleTimeString();

        if (data === "\r") {
          // Enter key - send buffered command
          console.log(`[Terminal Input ${timestamp}] Enter pressed. Sending buffer: "${inputBuffer.current}\\n"`);
          socket.emit('terminal-input', inputBuffer.current + "\n");
          // Local echo for Enter
          term.write("\r\n");
          inputBuffer.current = ""; // Clear buffer
        } else if (data === "\x7F") {
          // Backspace (DEL)
          if (inputBuffer.current.length > 0) {
            console.log(`[Terminal Input ${timestamp}] Backspace pressed`);
            // Local echo for Backspace
            term.write("\b \b");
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
          term.write(data);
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

  const handleTerminalCommand = (command) => {
    if (!terminalConnected || !socketRef.current || !socketRef.current.connected) {
      toast.error('Terminal not connected');
      return;
    }
    // Echo command locally
    if (xtermRef.current) {
      xtermRef.current.write(command + '\r\n');
    }
    // Send command with newline
    socketRef.current.emit('terminal-input', command + '\n');
  };

  // Quick action commands
  const handleInstallDependencies = () => {
    // Detect package manager and install
    const hasPackageJson = files.some(f => f.name === 'package.json');
    const hasRequirements = files.some(f => f.name === 'requirements.txt');
    
    if (hasPackageJson) {
      handleTerminalCommand('npm install');
      toast.success('Installing npm packages...');
    } else if (hasRequirements) {
      handleTerminalCommand('pip install -r requirements.txt');
      toast.success('Installing Python packages...');
    } else {
      toast.error('No package.json or requirements.txt found');
    }
  };

  const handleStartServer = () => {
    const hasPackageJson = files.some(f => f.name === 'package.json');
    
    if (hasPackageJson) {
      handleTerminalCommand('npm start');
      toast.success('Starting development server...');
      // Set preview URL after a delay
      setTimeout(() => {
        setPreviewUrl(`/api/proxy/${projectId}/${previewPort}`);
      }, 3000);
    } else {
      toast.error('No package.json found');
    }
  };

  const handleStopServer = () => {
    handleTerminalCommand('\x03'); // Ctrl+C
    toast.success('Stopping server...');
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
      console.log('[Tab Change] Initializing terminal in 100ms...');
      setTimeout(initializeTerminal, 100);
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

  const renderFileTree = (fileList) => {
    return fileList.map((file, index) => (
      <div
        key={index}
        className={`p-3 cursor-pointer rounded-lg mb-2 flex items-center gap-3 transition-all duration-200 ${
          selectedFile?.path === file.path 
            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
            : 'hover:bg-gray-700'
        }`}
        onClick={() => loadFileContent(file)}
      >
        <FileCode className="w-4 h-4 flex-shrink-0" />
        <span className="text-sm flex-1 truncate">{file.name}</span>
        <span className="text-xs text-gray-400">
          {(file.size / 1024).toFixed(1)} KB
        </span>
      </div>
    ));
  };

  return (
    <div className="fixed inset-0 z-50 h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 border-b border-gray-700">
        <div className="h-12 px-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <FolderOpen className="w-5 h-5 text-blue-400" />
            <h1 className="text-lg font-semibold text-white">Project IDE</h1>
            {isModified && (
              <span className="px-3 py-1 text-xs font-medium bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-full shadow-lg">
                Modified • Unsaved Changes
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={saveFile}
              disabled={!selectedFile || saving || !isModified}
              className={`px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 ${
                !selectedFile || saving || !isModified
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:shadow-lg hover:scale-105'
              }`}
              title="Save (Ctrl+S)"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              <span className="text-sm font-medium">Save</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-red-600 to-pink-600 text-white hover:shadow-lg hover:scale-105 transition-all duration-200 flex items-center gap-2"
              title="Close IDE"
            >
              <X className="w-5 h-5" />
              <span className="text-sm font-medium">Close</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="flex">
          <button
            className={`px-6 py-3 flex items-center gap-2 font-medium transition-all duration-200 ${
              currentTab === 0
                ? 'text-white border-b-2 border-blue-500 bg-gray-900'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
            onClick={() => handleTabChange(null, 0)}
          >
            <Code className="w-4 h-4" />
            <span>Editor</span>
          </button>
          <button
            className={`px-6 py-3 flex items-center gap-2 font-medium transition-all duration-200 ${
              currentTab === 1
                ? 'text-white border-b-2 border-blue-500 bg-gray-900'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
            onClick={() => handleTabChange(null, 1)}
          >
            <TerminalIcon className="w-4 h-4" />
            <span>Terminal</span>
          </button>
          <button
            className={`px-6 py-3 flex items-center gap-2 font-medium transition-all duration-200 ${
              currentTab === 2
                ? 'text-white border-b-2 border-blue-500 bg-gray-900'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
            onClick={() => handleTabChange(null, 2)}
          >
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <Split
          sizes={[20, 80]}
          minSize={150}
          expandToMin={false}
          gutterSize={5}
          gutterAlign="center"
          snapOffset={30}
          dragInterval={1}
          direction="horizontal"
          cursor="col-resize"
          className="flex flex-1"
        >
          {/* File Explorer */}
          <div className="bg-gray-800 text-gray-300 p-4 overflow-y-auto border-r border-gray-700">
            <h2 className="text-sm font-bold mb-4 text-white">Files</h2>
            {loading ? (
              <div className="flex justify-center">
                <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
              </div>
            ) : (
              renderFileTree(files)
            )}
          </div>

          {/* Main Panel */}
          <div className="flex-1 flex flex-col bg-gray-900">
            {/* Editor Tab */}
            <div className="flex-1 flex flex-col" style={{ display: currentTab === 0 ? 'flex' : 'none' }}>
              {selectedFile ? (
                <>
                  <Editor
                    height="100%"
                    language={getLanguageFromFilename(selectedFile.name)}
                    value={fileContent}
                    onChange={handleEditorChange}
                    theme="vs-dark"
                      options={{
                        fontSize: 14,
                        fontFamily: 'Fira Code, Menlo, Monaco, "Courier New", monospace',
                        fontLigatures: true,
                        minimap: { enabled: true },
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                        automaticLayout: true,
                        // IntelliSense and autocomplete
                        suggestOnTriggerCharacters: true,
                        quickSuggestions: {
                          other: true,
                          comments: true,
                          strings: true
                        },
                        parameterHints: {
                          enabled: true
                        },
                        suggestSelection: 'recentlyUsed',
                        tabCompletion: 'on',
                        wordBasedSuggestions: true,
                        // Code formatting
                        formatOnPaste: true,
                        formatOnType: true,
                        autoClosingBrackets: 'always',
                        autoClosingQuotes: 'always',
                        autoClosingOvertype: 'always',
                        autoIndent: 'full',
                        // Code navigation
                        definitionLinkOpensInPeek: false,
                        gotoLocation: {
                          multipleReferences: 'goto',
                          multipleDefinitions: 'goto',
                          multipleDeclarations: 'goto',
                          multipleImplementations: 'goto'
                        },
                        // Editor appearance
                        lineNumbers: 'on',
                        renderLineHighlight: 'all',
                        renderWhitespace: 'selection',
                        cursorBlinking: 'smooth',
                        cursorSmoothCaretAnimation: true,
                        smoothScrolling: true,
                        // Bracket matching
                        matchBrackets: 'always',
                        bracketPairColorization: {
                          enabled: true
                        },
                        // Code folding
                        folding: true,
                        foldingStrategy: 'indentation',
                        showFoldingControls: 'always',
                        // Snippets
                        snippetSuggestions: 'top',
                        tabSize: 2,
                        insertSpaces: true,
                        detectIndentation: true,
                      }}
                    />
                    <div className="bg-blue-600 text-white px-4 py-2 flex justify-between text-xs">
                      <span>
                        {selectedFile.name} | UTF-8 | {getLanguageFromFilename(selectedFile.name)}
                      </span>
                      <span>
                        {isModified ? '● Modified' : '✓ Saved'}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                    <FolderOpen className="w-16 h-16 mb-4" />
                    <h3 className="text-xl font-semibold mb-2">No file selected</h3>
                    <p className="text-sm">
                      Select a file from the explorer to start editing
                    </p>
                  </div>
                )}
              </div>

            {/* Terminal Tab */}
            <div className="flex-1 flex flex-col bg-black p-4" style={{ display: currentTab === 1 ? 'flex' : 'none' }}>
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <h3 className="text-white font-semibold mr-auto">Integrated Terminal</h3>
                  <div className="flex gap-2">
                    <button
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm"
                      onClick={handleInstallDependencies}
                      disabled={!terminalConnected}
                    >
                      <Download className="w-4 h-4" />
                      Install Packages
                    </button>
                    <button
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm"
                      onClick={handleStartServer}
                      disabled={!terminalConnected}
                    >
                      <Play className="w-4 h-4" />
                      Start Server
                    </button>
                    <button
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm"
                      onClick={handleStopServer}
                      disabled={!terminalConnected}
                    >
                      <StopCircle className="w-4 h-4" />
                      Stop Process
                    </button>
                    <button
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm"
                      onClick={handleTerminateTerminal}
                      disabled={!terminalConnected}
                    >
                      <X className="w-4 h-4" />
                      Close Terminal
                    </button>
                  </div>
                </div>
                
                {/* Terminal Container - Always render to preserve instance */}
                <div 
                  className="flex-1 bg-black rounded-lg" 
                  ref={terminalRef}
                  style={{ display: terminalConnected || manuallyClosedTerminal ? 'block' : 'none' }}
                  onTransitionEnd={() => {
                    console.log('[Terminal Container] Transition ended');
                    console.log('[Terminal Container] Display:', window.getComputedStyle(terminalRef.current).display);
                  }}
                />
                
                {/* Loading State */}
                {!terminalConnected && !manuallyClosedTerminal && (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-2" />
                    <p className="text-gray-400 text-sm">
                      Connecting to terminal...
                    </p>
                    <p className="text-gray-500 text-xs mt-2">
                      Debug: terminalRef={terminalRef.current ? 'exists' : 'null'}
                    </p>
                  </div>
                )}
                
                {/* Reconnect State */}
                {manuallyClosedTerminal && !terminalConnected && (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <TerminalIcon className="w-16 h-16 text-gray-500 mb-4" />
                    <p className="text-gray-400 text-lg mb-4">Terminal Closed</p>
                    <button
                      onClick={handleReconnectTerminal}
                      className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg hover:scale-105 transition-all duration-200 flex items-center gap-2"
                    >
                      <RefreshCw className="w-5 h-5" />
                      Reconnect Terminal
                    </button>
                  </div>
                )}
            </div>

            {/* Preview Tab */}
            <div className="flex-1 flex flex-col bg-white" style={{ display: currentTab === 2 ? 'flex' : 'none' }}>
              <div className="bg-gray-100 p-2 border-b border-gray-300 flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">Preview:</span>
                  <input
                    type="text"
                    className="flex-1 px-3 py-1 bg-white border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={previewUrl || `http://localhost:${previewPort}`}
                    onChange={(e) => setPreviewUrl(e.target.value)}
                    placeholder="http://localhost:3000"
                  />
                  <button
                    onClick={refreshPreview}
                    className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
                    title="Refresh"
                  >
                    <RefreshCw className="w-4 h-4 text-gray-700" />
                  </button>
                </div>
                {previewUrl ? (
                  <iframe
                    ref={iframeRef}
                    src={previewUrl}
                    className="flex-1 border-0 w-full bg-white"
                    title="Live Preview"
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                    <Eye className="w-16 h-16 mb-4" />
                    <h3 className="text-xl font-semibold mb-2">No Preview Available</h3>
                    <p className="text-sm mb-4">
                      Start your development server first using the Terminal tab
                    </p>
                    <button
                      onClick={() => setCurrentTab(1)}
                      className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200"
                    >
                      Go to Terminal
                    </button>
                  </div>
                )}
              </div>
          </div>
        </Split>
      </div>
    </div>
  );
};

export default EnhancedCodeEditor;
