import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Box,
  IconButton,
  Typography,
  Toolbar,
  AppBar,
  Tooltip,
  Chip,
  CircularProgress,
  Tabs,
  Tab,
  Button,
  ButtonGroup,
  Paper,
} from '@material-ui/core';
import {
  Save as SaveIcon,
  Close as CloseIcon,
  FolderOpen as FolderIcon,
  Code as CodeIcon,
  Computer as TerminalIcon,
  Visibility as PreviewIcon,
  PlayArrow as RunIcon,
  GetApp as InstallIcon,
  Stop as StopIcon,
  Refresh as RefreshIcon,
} from '@material-ui/icons';
import { makeStyles } from '@material-ui/core/styles';
import toast from 'react-hot-toast';
import axios from 'axios';
import Split from 'react-split';
import { Terminal as XTerminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import io from 'socket.io-client';
import 'xterm/css/xterm.css';

const useStyles = makeStyles((theme) => ({
  root: {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#1e1e1e',
  },
  appBar: {
    backgroundColor: '#2d2d30',
  },
  toolbar: {
    minHeight: '48px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
  },
  tabsContainer: {
    backgroundColor: '#2d2d30',
    borderBottom: '1px solid #3e3e42',
  },
  tab: {
    color: '#cccccc',
    minHeight: '40px',
    textTransform: 'none',
    '&.Mui-selected': {
      color: '#fff',
    },
  },
  splitContainer: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
  },
  fileExplorer: {
    backgroundColor: '#252526',
    color: '#cccccc',
    padding: theme.spacing(2),
    overflowY: 'auto',
    borderRight: '1px solid #3e3e42',
  },
  mainPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#1e1e1e',
  },
  editorContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#1e1e1e',
  },
  terminalContainer: {
    flex: 1,
    backgroundColor: '#000',
    padding: theme.spacing(2),
    display: 'flex',
    flexDirection: 'column',
  },
  terminalToolbar: {
    display: 'flex',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2),
    flexWrap: 'wrap',
  },
  quickActionButton: {
    textTransform: 'none',
    backgroundColor: '#007acc',
    color: '#fff',
    '&:hover': {
      backgroundColor: '#005a9e',
    },
  },
  terminal: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#fff',
    display: 'flex',
    flexDirection: 'column',
  },
  previewToolbar: {
    backgroundColor: '#f3f3f3',
    padding: theme.spacing(1),
    borderBottom: '1px solid #ddd',
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  previewFrame: {
    flex: 1,
    border: 'none',
    width: '100%',
    backgroundColor: '#fff',
  },
  fileItem: {
    padding: theme.spacing(1),
    cursor: 'pointer',
    borderRadius: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    '&:hover': {
      backgroundColor: '#37373d',
    },
  },
  fileItemActive: {
    backgroundColor: '#094771',
    '&:hover': {
      backgroundColor: '#0e639c',
    },
  },
  folderItem: {
    paddingLeft: theme.spacing(2),
  },
  fileIcon: {
    fontSize: '16px',
  },
  noFileSelected: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#858585',
  },
  statusBar: {
    backgroundColor: '#007acc',
    color: '#fff',
    padding: theme.spacing(0.5, 2),
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
  },
  unsavedChip: {
    backgroundColor: '#f48771',
    color: '#fff',
    height: '20px',
  },
  urlBar: {
    flex: 1,
    padding: theme.spacing(0.5, 1),
    backgroundColor: '#fff',
    border: '1px solid #ddd',
    borderRadius: theme.spacing(0.5),
    fontFamily: 'monospace',
    fontSize: '14px',
  },
}));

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
  const classes = useStyles();
  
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
    if (terminalConnected) return;

    try {
      // Start terminal session
      const res = await axios.post(`/api/admin/terminal/${projectId}/start`);
      const sessionId = res.data.data.sessionId;
      setTerminalSessionId(sessionId);

      // Initialize xterm
      const term = new XTerminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: '#000000',
          foreground: '#ffffff',
        },
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(terminalRef.current);
      fitAddon.fit();

      xtermRef.current = term;
      fitAddonRef.current = fitAddon;

      // Connect to socket - use /terminal namespace with token
      const token = localStorage.getItem('token');
      const socket = io('/terminal', {
        query: { 
          sessionId,
          token
        },
      });

      socket.on('connect', () => {
        console.log('Terminal socket connected');
        setTerminalConnected(true);
        toast.success('Terminal connected');
      });

      socket.on('connected', (data) => {
        console.log('Terminal session connected:', data);
      });

      socket.on('output', (data) => {
        term.write(data);
      });

      socket.on('error', (data) => {
        console.error('Terminal error:', data);
        term.write(`\r\n\x1b[31mError: ${data.message}\x1b[0m\r\n`);
        toast.error(data.message);
      });

      socket.on('terminated', (data) => {
        console.log('Terminal terminated:', data);
        term.write(`\r\n\x1b[33m${data.message}\x1b[0m\r\n`);
        cleanupTerminal();
      });

      socket.on('disconnect', () => {
        console.log('Terminal socket disconnected');
        setTerminalConnected(false);
      });

      term.onData((data) => {
        socket.emit('input', data);
      });

      socketRef.current = socket;

      // Handle resize
      const handleResize = () => {
        if (fitAddon && term) {
          fitAddon.fit();
          const { rows, cols } = term;
          socket.emit('resize', { rows, cols });
        }
      };
      window.addEventListener('resize', handleResize);
      
      // Initial resize
      setTimeout(handleResize, 100);
    } catch (error) {
      console.error('Error initializing terminal:', error);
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
      axios.post(`/api/admin/terminal/${terminalSessionId}/terminate`).catch(console.error);
    }
    setTerminalConnected(false);
    setTerminalSessionId(null);
  };

  const handleTerminalCommand = (command) => {
    if (!terminalConnected) {
      toast.error('Terminal not connected');
      return;
    }
    if (xtermRef.current) {
      // Send command through socket
      socketRef.current.emit('terminal-input', command + '\r');
    }
  };

  // Quick action commands
  const handleInstallDependencies = () => {
    // Detect package manager and install
    const hasPackageJson = files.some(f => f.name === 'package.json');
    const hasRequirements = files.some(f => f.name === 'requirements.txt');
    
    if (hasPackageJson) {
      handleTerminalCommand('npm install');
      toast.info('Installing npm packages...');
    } else if (hasRequirements) {
      handleTerminalCommand('pip install -r requirements.txt');
      toast.info('Installing Python packages...');
    } else {
      toast.error('No package.json or requirements.txt found');
    }
  };

  const handleStartServer = () => {
    const hasPackageJson = files.some(f => f.name === 'package.json');
    
    if (hasPackageJson) {
      handleTerminalCommand('npm start');
      toast.info('Starting development server...');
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
    toast.info('Stopping server...');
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
    setCurrentTab(newValue);
    
    // Initialize terminal when switching to terminal tab
    if (newValue === 1 && !terminalConnected) {
      setTimeout(initializeTerminal, 100);
    }
  };

  const renderFileTree = (fileList) => {
    return fileList.map((file, index) => (
      <Box
        key={index}
        className={`${classes.fileItem} ${
          selectedFile?.path === file.path ? classes.fileItemActive : ''
        }`}
        onClick={() => loadFileContent(file)}
      >
        <CodeIcon className={classes.fileIcon} />
        <Typography variant="body2">{file.name}</Typography>
        <Typography variant="caption" style={{ marginLeft: 'auto', color: '#858585' }}>
          {(file.size / 1024).toFixed(1)} KB
        </Typography>
      </Box>
    ));
  };

  return (
    <Box className={classes.root}>
      {/* App Bar */}
      <AppBar position="static" className={classes.appBar} elevation={0}>
        <Toolbar className={classes.toolbar}>
          <Box className={classes.titleSection}>
            <FolderIcon />
            <Typography variant="h6">Project IDE</Typography>
            {isModified && (
              <Chip
                label="Modified"
                size="small"
                className={classes.unsavedChip}
              />
            )}
          </Box>
          <Box>
            <Tooltip title="Save (Ctrl+S)">
              <IconButton
                color="inherit"
                onClick={saveFile}
                disabled={!selectedFile || saving || !isModified}
              >
                {saving ? <CircularProgress size={24} color="inherit" /> : <SaveIcon />}
              </IconButton>
            </Tooltip>
            <Tooltip title="Close">
              <IconButton color="inherit" onClick={onClose}>
                <CloseIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Tabs */}
      <Box className={classes.tabsContainer}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab icon={<CodeIcon />} label="Editor" className={classes.tab} />
          <Tab icon={<TerminalIcon />} label="Terminal" className={classes.tab} />
          <Tab icon={<PreviewIcon />} label="Preview" className={classes.tab} />
        </Tabs>
      </Box>

      {/* Main Content */}
      <Box className={classes.splitContainer}>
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
          className={classes.splitContainer}
        >
          {/* File Explorer */}
          <Box className={classes.fileExplorer}>
            <Typography variant="subtitle1" style={{ marginBottom: '16px', fontWeight: 'bold' }}>
              Files
            </Typography>
            {loading ? (
              <CircularProgress size={24} style={{ color: '#007acc' }} />
            ) : (
              renderFileTree(files)
            )}
          </Box>

          {/* Main Panel */}
          <Box className={classes.mainPanel}>
            {/* Editor Tab */}
            {currentTab === 0 && (
              <Box className={classes.editorContainer}>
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
                        minimap: { enabled: true },
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                        automaticLayout: true,
                      }}
                    />
                    <Box className={classes.statusBar}>
                      <Typography variant="caption">
                        {selectedFile.name} | UTF-8 | {getLanguageFromFilename(selectedFile.name)}
                      </Typography>
                      <Typography variant="caption">
                        {isModified ? 'Modified' : 'Saved'}
                      </Typography>
                    </Box>
                  </>
                ) : (
                  <Box className={classes.noFileSelected}>
                    <FolderIcon style={{ fontSize: 64, marginBottom: 16 }} />
                    <Typography variant="h6">No file selected</Typography>
                    <Typography variant="body2">
                      Select a file from the explorer to start editing
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* Terminal Tab */}
            {currentTab === 1 && (
              <Box className={classes.terminalContainer}>
                <Box className={classes.terminalToolbar}>
                  <Typography variant="subtitle1" style={{ color: '#fff', marginRight: 'auto' }}>
                    Integrated Terminal
                  </Typography>
                  <ButtonGroup size="small">
                    <Button
                      className={classes.quickActionButton}
                      startIcon={<InstallIcon />}
                      onClick={handleInstallDependencies}
                      disabled={!terminalConnected}
                    >
                      Install Packages
                    </Button>
                    <Button
                      className={classes.quickActionButton}
                      startIcon={<RunIcon />}
                      onClick={handleStartServer}
                      disabled={!terminalConnected}
                    >
                      Start Server
                    </Button>
                    <Button
                      className={classes.quickActionButton}
                      startIcon={<StopIcon />}
                      onClick={handleStopServer}
                      disabled={!terminalConnected}
                    >
                      Stop
                    </Button>
                  </ButtonGroup>
                </Box>
                <Paper className={classes.terminal} ref={terminalRef} elevation={0} />
                {!terminalConnected && (
                  <Box style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
                    <CircularProgress style={{ color: '#007acc' }} />
                    <Typography variant="body2" style={{ color: '#858585', marginTop: 8 }}>
                      Connecting to terminal...
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* Preview Tab */}
            {currentTab === 2 && (
              <Box className={classes.previewContainer}>
                <Box className={classes.previewToolbar}>
                  <Typography variant="body2" style={{ marginRight: 8 }}>
                    Preview:
                  </Typography>
                  <input
                    type="text"
                    className={classes.urlBar}
                    value={previewUrl || `http://localhost:${previewPort}`}
                    onChange={(e) => setPreviewUrl(e.target.value)}
                    placeholder="http://localhost:3000"
                  />
                  <Tooltip title="Refresh">
                    <IconButton size="small" onClick={refreshPreview}>
                      <RefreshIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
                {previewUrl ? (
                  <iframe
                    ref={iframeRef}
                    src={previewUrl}
                    className={classes.previewFrame}
                    title="Live Preview"
                  />
                ) : (
                  <Box className={classes.noFileSelected}>
                    <PreviewIcon style={{ fontSize: 64, marginBottom: 16 }} />
                    <Typography variant="h6">No Preview Available</Typography>
                    <Typography variant="body2">
                      Start your development server first using the Terminal tab
                    </Typography>
                    <Button
                      variant="contained"
                      color="primary"
                      style={{ marginTop: 16 }}
                      onClick={() => setCurrentTab(1)}
                    >
                      Go to Terminal
                    </Button>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </Split>
      </Box>
    </Box>
  );
};

export default EnhancedCodeEditor;
