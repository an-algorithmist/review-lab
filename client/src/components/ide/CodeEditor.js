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
} from '@material-ui/core';
import {
  Save as SaveIcon,
  Close as CloseIcon,
  FolderOpen as FolderIcon,
  Code as CodeIcon,
  Terminal as TerminalIcon,
  Visibility as PreviewIcon,
  PlayArrow as RunIcon,
  GetApp as InstallIcon,
  Stop as StopIcon,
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
  editorContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#1e1e1e',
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

const CodeEditor = ({ projectId, onClose, userRole }) => {
  const classes = useStyles();
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isModified, setIsModified] = useState(false);

  useEffect(() => {
    loadProjectFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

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
    if (!selectedFile) return;

    try {
      setSaving(true);
      await axios.put(`/api/projects/${projectId}/files/${encodeURIComponent(selectedFile.path)}`, {
        content: fileContent,
      });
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
    // Ctrl+S or Cmd+S to save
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

  const renderFileTree = (fileList) => {
    return fileList.map((file, index) => (
      <Box
        key={index}
        className={`${classes.fileItem} ${selectedFile?.path === file.path ? classes.fileItemActive : ''}`}
        onClick={() => loadFileContent(file)}
      >
        <CodeIcon className={classes.fileIcon} />
        <Typography variant="body2">{file.name}</Typography>
      </Box>
    ));
  };

  return (
    <Box className={classes.root}>
      <AppBar position="static" className={classes.appBar} elevation={0}>
        <Toolbar className={classes.toolbar}>
          <Box className={classes.titleSection}>
            <CodeIcon />
            <Typography variant="h6">
              Code Editor {userRole === 'admin' ? '(Admin)' : '(Student)'}
            </Typography>
            {selectedFile && (
              <>
                <Typography variant="body2" style={{ color: '#858585' }}>|</Typography>
                <Typography variant="body2">{selectedFile.name}</Typography>
                {isModified && (
                  <Chip
                    label="Unsaved"
                    size="small"
                    className={classes.unsavedChip}
                  />
                )}
              </>
            )}
          </Box>
          <Box>
            {selectedFile && (
              <Tooltip title="Save (Ctrl+S)">
                <IconButton
                  color="inherit"
                  onClick={saveFile}
                  disabled={saving || !isModified}
                >
                  {saving ? <CircularProgress size={24} color="inherit" /> : <SaveIcon />}
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title="Close Editor">
              <IconButton color="inherit" onClick={onClose}>
                <CloseIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Box className={classes.splitContainer}>
        <Split
          sizes={[20, 80]}
          minSize={150}
          expandToMin={false}
          gutterSize={4}
          gutterAlign="center"
          snapOffset={30}
          dragInterval={1}
          direction="horizontal"
          cursor="col-resize"
          style={{ display: 'flex', flex: 1 }}
        >
          <Box className={classes.fileExplorer}>
            <Box style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
              <FolderIcon style={{ marginRight: '8px' }} />
              <Typography variant="subtitle2" style={{ fontWeight: 600 }}>
                PROJECT FILES
              </Typography>
            </Box>
            {loading && files.length === 0 ? (
              <Box style={{ textAlign: 'center', padding: '20px' }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              renderFileTree(files)
            )}
          </Box>

          <Box className={classes.editorContainer}>
            {selectedFile ? (
              <>
                <Editor
                  height="100%"
                  defaultLanguage={getLanguageFromFilename(selectedFile.name)}
                  language={getLanguageFromFilename(selectedFile.name)}
                  theme="vs-dark"
                  value={fileContent}
                  onChange={handleEditorChange}
                  loading={<CircularProgress />}
                  options={{
                    fontSize: 14,
                    minimap: { enabled: true },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    wordWrap: 'on',
                    formatOnPaste: true,
                    formatOnType: true,
                  }}
                />
                <Box className={classes.statusBar}>
                  <Typography variant="caption">
                    {getLanguageFromFilename(selectedFile.name).toUpperCase()} • Line {fileContent.split('\n').length} • UTF-8
                  </Typography>
                  <Typography variant="caption">
                    {isModified ? 'Modified' : 'Saved'}
                  </Typography>
                </Box>
              </>
            ) : (
              <Box className={classes.noFileSelected}>
                <CodeIcon style={{ fontSize: 64, marginBottom: 16 }} />
                <Typography variant="h6">No File Selected</Typography>
                <Typography variant="body2">Select a file from the explorer to start editing</Typography>
              </Box>
            )}
          </Box>
        </Split>
      </Box>
    </Box>
  );
};

export default CodeEditor;
