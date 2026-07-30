import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  File,
  Plus,
  FilePlus,
  FolderPlus,
  Trash2,
  Edit2,
  Copy,
  Move,
  Upload,
  Download,
  Archive,
  Search,
  FileText,
  FileJson,
  FileType,
  Image,
  Database,
  Settings,
  Palette,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { Terminal as XTerminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import io from 'socket.io-client';
import '@xterm/xterm/css/xterm.css';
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

// Helper to get file type icon
const getFileIcon = (filename) => {
  if (!filename) return { icon: File, color: '#a1a1a6' };
  
  const ext = filename.split('.').pop().toLowerCase();
  
  // Icon mappings with colors
  const iconMap = {
    // JavaScript/TypeScript
    js: { icon: FileCode, color: '#F7DF1E' },
    jsx: { icon: FileCode, color: '#61DAFB' },
    ts: { icon: FileCode, color: '#3178C6' },
    tsx: { icon: FileCode, color: '#3178C6' },
    
    // Python
    py: { icon: FileCode, color: '#3776AB' },
    
    // Web
    html: { icon: FileCode, color: '#E34F26' },
    css: { icon: FileCode, color: '#1572B6' },
    scss: { icon: FileCode, color: '#CC6699' },
    less: { icon: FileCode, color: '#1D365D' },
    
    // Data
    json: { icon: FileJson, color: '#FFA000' },
    xml: { icon: FileType, color: '#0060AC' },
    yaml: { icon: FileType, color: '#CB171E' },
    yml: { icon: FileType, color: '#CB171E' },
    
    // Documents
    md: { icon: FileText, color: '#083FA1' },
    txt: { icon: FileText, color: '#a1a1a6' },
    tex: { icon: FileText, color: '#008080' },
    
    // Images
    png: { icon: Image, color: '#FF6B6B' },
    jpg: { icon: Image, color: '#FF6B6B' },
    jpeg: { icon: Image, color: '#FF6B6B' },
    gif: { icon: Image, color: '#FF6B6B' },
    svg: { icon: Image, color: '#FFB86C' },
    webp: { icon: Image, color: '#FF6B6B' },
    
    // Database
    sql: { icon: Database, color: '#00758F' },
    db: { icon: Database, color: '#00758F' },
    
    // Config
    env: { icon: Settings, color: '#ECD53F' },
    config: { icon: Settings, color: '#6B7280' },
    ini: { icon: Settings, color: '#6B7280' },
    toml: { icon: Settings, color: '#6B7280' },
    
    // Shell
    sh: { icon: TerminalIcon, color: '#89E051' },
    bash: { icon: TerminalIcon, color: '#89E051' },
  };
  
  return iconMap[ext] || { icon: File, color: '#a1a1a6' };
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
  
  // Multi-instance terminal states
  const [terminalInstances, setTerminalInstances] = useState([]);
  const [activeTerminalId, setActiveTerminalId] = useState(null);
  const [terminalSessionId, setTerminalSessionId] = useState(null);
  const [showTerminalCloseConfirm, setShowTerminalCloseConfirm] = useState(false);
  const [instanceToClose, setInstanceToClose] = useState(null);
  const [isStartingTerminal, setIsStartingTerminal] = useState(false);
  
  // Multi-instance terminal refs (Maps keyed by instanceId)
  const terminalRefs = useRef(new Map());
  const xtermRefs = useRef(new Map());
  const fitAddonRefs = useRef(new Map());
  const socketRefs = useRef(new Map());
  
  const MAX_TERMINAL_INSTANCES = 5;
  
  // Preview states
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewDisplayUrl, setPreviewDisplayUrl] = useState('');
  const [previewPort, setPreviewPort] = useState('5173');
  const [containerPorts, setContainerPorts] = useState([]);
  const [loadingPorts, setLoadingPorts] = useState(false);
  const iframeRef = useRef(null);

  // AI Chat states
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Close confirmation state
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  // Theme selection state
  const [editorTheme, setEditorTheme] = useState(() => {
    return localStorage.getItem('monacoEditorTheme') || 'vs-dark';
  });
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);
  const themeDropdownRef = useRef(null);

  // File/Folder operations states
  const [showCreateFileModal, setShowCreateFileModal] = useState(false);
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [currentFolder, setCurrentFolder] = useState('');
  const [itemToDelete, setItemToDelete] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  
  // New file operations states
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [itemToRename, setItemToRename] = useState(null);
  const [newName, setNewName] = useState('');
  
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [itemToMove, setItemToMove] = useState(null);
  const [itemToCopy, setItemToCopy] = useState(null);
  const [destinationPath, setDestinationPath] = useState('');
  
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTarget, setUploadTarget] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFiles, setFilteredFiles] = useState([]);
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadProjectFiles(true); // Show toast on initial load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Close theme dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (themeDropdownRef.current && !themeDropdownRef.current.contains(event.target)) {
        setShowThemeDropdown(false);
      }
    };

    if (showThemeDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showThemeDropdown]);

  // Note: Terminal cleanup is handled in separate useEffect near terminal functions

  const loadProjectFiles = async (showToast = false) => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/projects/${projectId}/files`);
      const filesData = res.data.files || [];
      console.log('[IDE] Loaded files: %d root items', filesData.length);
      // Log first level paths for debugging
      filesData.forEach(item => {
        console.log('[IDE] Root item:', item.name, 'type:', item.type, 'path:', item.path);
      });
      setFiles(filesData);
      if (showToast) {
        toast.success('Project files loaded');
      }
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

  // Create new file
  const handleCreateFile = async () => {
    if (!newFileName.trim()) {
      toast.error('Please enter a file name');
      return;
    }

    const targetFolder = currentFolder; // Capture current folder before clearing
    
    try {
      const filePath = targetFolder ? `${targetFolder}/${newFileName}` : newFileName;
      await axios.post(`/api/projects/${projectId}/files/${encodeURIComponent(filePath)}`, {
        content: ''
      });
      
      toast.success('File created successfully');
      
      setShowCreateFileModal(false);
      setNewFileName('');
      setCurrentFolder('');
      
      // Load files first, THEN expand folders
      await loadProjectFiles(); 
      
      // Expand all parent folders to make the new file visible
      if (targetFolder) {
        const folderParts = targetFolder.split('/');
        const foldersToExpand = [];
        for (let i = 0; i < folderParts.length; i++) {
          foldersToExpand.push(folderParts.slice(0, i + 1).join('/'));
        }
        console.log('[IDE] Expanding folders:', foldersToExpand);
        setExpandedFolders(prev => {
          const newSet = new Set(prev);
          foldersToExpand.forEach(folder => newSet.add(folder));
          console.log('[IDE] Expanded folders now:', Array.from(newSet));
          return newSet;
        });
      }
    } catch (error) {
      console.error('Error creating file:', error);
      toast.error(error.response?.data?.message || 'Failed to create file');
    }
  };

  // Create new folder
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      toast.error('Please enter a folder name');
      return;
    }

    const targetFolder = currentFolder; // Capture current folder before clearing
    
    try {
      const folderPath = targetFolder ? `${targetFolder}/${newFolderName}` : newFolderName;
      await axios.post(`/api/projects/${projectId}/folders/${encodeURIComponent(folderPath)}`);
      
      toast.success('Folder created successfully');
      
      setShowCreateFolderModal(false);
      setNewFolderName('');
      setCurrentFolder('');
      
      // Load files first, THEN expand folders
      await loadProjectFiles();
      
      // Expand all parent folders including the newly created one
      const folderParts = folderPath.split('/');
      const foldersToExpand = [];
      for (let i = 0; i < folderParts.length; i++) {
        foldersToExpand.push(folderParts.slice(0, i + 1).join('/'));
      }
      console.log('[IDE] Expanding folders:', foldersToExpand);
      setExpandedFolders(prev => {
        const newSet = new Set(prev);
        foldersToExpand.forEach(folder => newSet.add(folder));
        console.log('[IDE] Expanded folders now:', Array.from(newSet));
        return newSet;
      });
    } catch (error) {
      console.error('Error creating folder:', error);
      toast.error(error.response?.data?.message || 'Failed to create folder');
    }
  };

  // Delete file or folder
  const handleDelete = async () => {
    if (!itemToDelete) return;

    try {
      const endpoint = itemToDelete.type === 'directory'
        ? `/api/projects/${projectId}/folders/${encodeURIComponent(itemToDelete.path)}`
        : `/api/projects/${projectId}/files/${encodeURIComponent(itemToDelete.path)}`;
      
      await axios.delete(endpoint);
      
      toast.success(`${itemToDelete.type === 'directory' ? 'Folder' : 'File'} deleted successfully`);
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      
      // If deleted file is currently open, clear it
      if (selectedFile && selectedFile.path === itemToDelete.path) {
        setSelectedFile(null);
        setFileContent('');
        setOriginalContent('');
      }
      
      loadProjectFiles();
    } catch (error) {
      console.error('Error deleting item:', error);
      toast.error(error.response?.data?.message || 'Failed to delete item');
    }
  };

  // Rename file or folder
  const handleRename = async () => {
    if (!itemToRename || !newName.trim()) {
      toast.error('Please enter a valid name');
      return;
    }

    try {
      const res = await axios.patch(`/api/projects/${projectId}/rename`, {
        oldPath: itemToRename.path,
        newName: newName.trim(),
        type: itemToRename.type
      });

      toast.success('Renamed successfully');
      setShowRenameModal(false);
      setItemToRename(null);
      setNewName('');
      
      // If renamed file is currently open, update the selected file
      if (selectedFile && selectedFile.path === itemToRename.path) {
        setSelectedFile({
          ...selectedFile,
          name: newName.trim(),
          path: res.data.newPath
        });
      }
      
      loadProjectFiles();
    } catch (error) {
      console.error('Error renaming item:', error);
      toast.error(error.response?.data?.message || 'Failed to rename item');
    }
  };

  // Move file or folder
  const handleMove = async () => {
    if (!itemToMove || !destinationPath.trim()) {
      toast.error('Please enter a destination path');
      return;
    }

    try {
      const fileName = itemToMove.name;
      const destPath = destinationPath.trim() === '/' || !destinationPath.trim() 
        ? fileName 
        : `${destinationPath.trim()}/${fileName}`;

      await axios.patch(`/api/projects/${projectId}/move`, {
        sourcePath: itemToMove.path,
        destinationPath: destPath
      });

      toast.success('Moved successfully');
      setShowMoveModal(false);
      setItemToMove(null);
      setDestinationPath('');
      
      // If moved file is currently open, clear it
      if (selectedFile && selectedFile.path === itemToMove.path) {
        setSelectedFile(null);
        setFileContent('');
        setOriginalContent('');
      }
      
      loadProjectFiles();
    } catch (error) {
      console.error('Error moving item:', error);
      toast.error(error.response?.data?.message || 'Failed to move item');
    }
  };

  // Copy file or folder
  const handleCopy = async () => {
    if (!itemToCopy || !destinationPath.trim()) {
      toast.error('Please enter a destination path');
      return;
    }

    try {
      const fileName = itemToCopy.name;
      const destPath = destinationPath.trim() === '/' || !destinationPath.trim() 
        ? `${fileName}_copy` 
        : `${destinationPath.trim()}/${fileName}`;

      await axios.post(`/api/projects/${projectId}/copy`, {
        sourcePath: itemToCopy.path,
        destinationPath: destPath
      });

      toast.success('Copied successfully');
      setShowCopyModal(false);
      setItemToCopy(null);
      setDestinationPath('');
      loadProjectFiles();
    } catch (error) {
      console.error('Error copying item:', error);
      toast.error(error.response?.data?.message || 'Failed to copy item');
    }
  };

  // Upload files
  const handleUpload = async () => {
    if (!selectedFiles || selectedFiles.length === 0) {
      toast.error('Please select files to upload');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      
      for (const file of selectedFiles) {
        formData.append('files', file);
      }
      
      formData.append('targetPath', uploadTarget);

      const res = await axios.post(`/api/projects/${projectId}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success(res.data.message || 'Files uploaded successfully');
      setShowUploadModal(false);
      setSelectedFiles([]);
      setUploadTarget('');
      loadProjectFiles();
    } catch (error) {
      console.error('Error uploading files:', error);
      toast.error(error.response?.data?.message || 'Failed to upload files');
    } finally {
      setUploading(false);
    }
  };

  // Download single file
  const handleDownloadFile = async (file) => {
    try {
      const res = await axios.get(`/api/projects/${projectId}/download/${encodeURIComponent(file.path)}`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('File downloaded successfully');
    } catch (error) {
      console.error('Error downloading file:', error);
      toast.error(error.response?.data?.message || 'Failed to download file');
    }
  };

  // Download entire project as ZIP
  const handleDownloadProject = async () => {
    try {
      const res = await axios.get(`/api/projects/${projectId}/download-zip`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `project_${projectId}_${Date.now()}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Project downloaded successfully');
    } catch (error) {
      console.error('Error downloading project:', error);
      toast.error(error.response?.data?.message || 'Failed to download project');
    }
  };

  // Search files
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredFiles([]);
      return;
    }

    const searchInFiles = (fileList, query) => {
      const results = [];
      const lowerQuery = query.toLowerCase();

      const traverse = (items) => {
        for (const item of items) {
          if (item.name.toLowerCase().includes(lowerQuery)) {
            results.push(item);
          }
          if (item.type === 'directory' && item.children) {
            traverse(item.children);
          }
        }
      };

      traverse(fileList);
      return results;
    };

    setFilteredFiles(searchInFiles(files, searchQuery));
  }, [searchQuery, files]);

  // Open context menu
  const handleContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      item: item
    });
  };

  // Close context menu
  useEffect(() => {
    const closeContextMenu = () => setContextMenu(null);
    window.addEventListener('click', closeContextMenu);
    return () => window.removeEventListener('click', closeContextMenu);
  }, []);

  // Helper: Generate unique instance ID
  const generateInstanceId = () => {
    return `ide_term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  // Helper: Cleanup specific terminal instance
  const cleanupTerminalInstance = useCallback((instanceId) => {
    console.log(`[IDE Terminal] Cleaning up instance ${instanceId}...`);
    
    // Disconnect socket
    const socket = socketRefs.current.get(instanceId);
    if (socket) {
      socket.disconnect();
      socketRefs.current.delete(instanceId);
      console.log(`[IDE Terminal] Socket disconnected for ${instanceId}`);
    }
    
    // Dispose xterm
    const xterm = xtermRefs.current.get(instanceId);
    if (xterm) {
      try {
        xterm.dispose();
        xtermRefs.current.delete(instanceId);
        console.log(`[IDE Terminal] XTerm disposed for ${instanceId}`);
      } catch (error) {
        console.error(`[IDE Terminal] Error disposing xterm for ${instanceId}:`, error);
      }
    }
    
    // Clear other refs
    fitAddonRefs.current.delete(instanceId);
    terminalRefs.current.delete(instanceId);
    
    // Update state: remove instance and switch active terminal if needed
    setTerminalInstances(prev => {
      const newInstances = prev.filter(inst => inst.id !== instanceId);
      console.log(`[IDE Terminal] Instances after cleanup: ${newInstances.length}`);
      return newInstances;
    });
    
    // Update active terminal if the closed one was active
    setActiveTerminalId(prev => {
      if (prev === instanceId) {
        // Get remaining instances from state
        setTerminalInstances(current => {
          const remaining = current.filter(inst => inst.id !== instanceId);
          const newActiveId = remaining.length > 0 ? remaining[0].id : null;
          console.log(`[IDE Terminal] Switching active terminal from ${instanceId} to ${newActiveId}`);
          // Return current to avoid modifying state here
          return current;
        });
        
        // Use a more reliable way to get the next terminal
        const remainingIds = Array.from(xtermRefs.current.keys()).filter(id => id !== instanceId);
        const newActiveId = remainingIds.length > 0 ? remainingIds[0] : null;
        console.log(`[IDE Terminal] New active terminal: ${newActiveId}`);
        return newActiveId;
      }
      return prev;
    });
    
    console.log(`[IDE Terminal] Cleanup complete for ${instanceId}`);
    toast.success('Terminal closed');
  }, []);

  // Initialize a single terminal instance
  const initializeTerminalInstance = useCallback(async (instanceId, sessionId) => {
    console.log(`[IDE Terminal Init] Initializing instance ${instanceId} for session: ${sessionId}`);

    // Prevent re-initialization
    if (xtermRefs.current.has(instanceId) || socketRefs.current.has(instanceId)) {
      console.warn(`[IDE Terminal Init] Instance ${instanceId} already initialized`);
      return;
    }

    try {
      const terminalEl = terminalRefs.current.get(instanceId);
      if (!terminalEl) {
        console.error(`[IDE Terminal Init] Terminal DOM element not found for ${instanceId}`);
        return;
      }
      
      // Initialize xterm
      const term = new XTerminal({
        cursorBlink: true,
        cursorStyle: 'bar',
        fontSize: 13,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: '#000000',
          foreground: '#ffffff',
        },
        convertEol: true,
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      
      term.open(terminalEl);
      
      try {
        fitAddon.fit();
      } catch (fitError) {
        console.error(`[IDE Terminal Init] Fit error for ${instanceId}:`, fitError);
      }

      // Store refs
      xtermRefs.current.set(instanceId, term);
      fitAddonRefs.current.set(instanceId, fitAddon);

      term.writeln('\x1b[36mConnecting to terminal session...\x1b[0m');

      // Get fresh token (in case it expired)
      let token = localStorage.getItem('token');
      const refreshToken = localStorage.getItem('refreshToken');
      
      // Validate token isn't expired
      try {
        const tokenPayload = JSON.parse(atob(token.split('.')[1]));
        const expiresAt = tokenPayload.exp * 1000; // Convert to milliseconds
        const now = Date.now();
        
        if (expiresAt < now) {
          console.warn(`[IDE Terminal Init] Token expired at ${new Date(expiresAt).toISOString()}, attempting refresh...`);
          term.writeln('\x1b[33mToken expired, refreshing...\x1b[0m');
          
          if (!refreshToken) {
            console.error(`[IDE Terminal Init] No refresh token available`);
            term.writeln('\x1b[31mSession expired. Please refresh the page and log in again.\x1b[0m');
            toast.error('Your session has expired. Please refresh the page (F5) and log in again.');
            cleanupTerminalInstance(instanceId);
            return;
          }
          
          // Try to refresh token
          try {
            const refreshRes = await axios.post('/api/auth/refresh', { refreshToken });
            if (refreshRes.data.success && refreshRes.data.token) {
              token = refreshRes.data.token;
              localStorage.setItem('token', token);
              if (refreshRes.data.refreshToken) {
                localStorage.setItem('refreshToken', refreshRes.data.refreshToken);
              }
              term.writeln('\x1b[32mToken refreshed successfully\x1b[0m');
              console.log(`[IDE Terminal Init] Token refreshed successfully`);
            } else {
              throw new Error('Token refresh failed');
            }
          } catch (refreshError) {
            console.error(`[IDE Terminal Init] Token refresh failed:`, refreshError);
            term.writeln('\x1b[31mSession expired. Please refresh the page (F5) and log in again.\x1b[0m');
            toast.error('Your session has expired. Please refresh the page (F5) and log in again.');
            cleanupTerminalInstance(instanceId);
            return;
          }
        } else {
          const minutesLeft = Math.floor((expiresAt - now) / 60000);
          console.log(`[IDE Terminal Init] Token valid for ${minutesLeft} more minutes`);
        }
      } catch (tokenError) {
        console.error(`[IDE Terminal Init] Error validating token:`, tokenError);
        // Token might be malformed, but let's try anyway
      }

      // Connect to socket with instanceId
      const socket = io('/terminal', {
        auth: {
          sessionId,
          instanceId,
          token
        },
        reconnection: false, // Don't auto-reconnect with potentially stale token
        timeout: 10000 // 10 second timeout
      });

      socket.on('connect', () => {
        console.log(`[IDE Terminal Socket] Instance ${instanceId} connected`);
        setTerminalInstances(prev =>
          prev.map(inst => inst.id === instanceId ? { ...inst, status: 'connected' } : inst)
        );
      });

      socket.on('connect_error', (error) => {
        console.error(`[IDE Terminal Socket] Instance ${instanceId} connection error:`, error);
        const xterm = xtermRefs.current.get(instanceId);
        if (xterm) {
          xterm.writeln('\r\n\x1b[31mConnection failed. Your session may have expired.\x1b[0m');
          xterm.writeln('\x1b[33mPlease refresh the page and log in again.\x1b[0m');
        }
        toast.error('Terminal connection failed. Please refresh and log in again.');
        cleanupTerminalInstance(instanceId);
      });

      socket.on('connected', (data) => {
        console.log(`[IDE Terminal Socket] Instance ${instanceId} session connected:`, data);
        const xterm = xtermRefs.current.get(instanceId);
        if (xterm) {
          xterm.writeln('\x1b[32mTerminal ready!\x1b[0m');
        }
        
        // Clear loading state
        setIsStartingTerminal(false);
        
        // Get initial prompt
        setTimeout(() => {
          if (socket.connected) {
            socket.emit('terminal-input', '\n');
          }
        }, 200);
      });

      socket.on('output', (data) => {
        const timestamp = new Date().toLocaleTimeString();
        console.log(`[IDE Terminal ${timestamp}] Instance ${instanceId} - Received output: ${data.length} bytes`);
        const xterm = xtermRefs.current.get(instanceId);
        if (xterm) {
          try {
            xterm.write(data);
          } catch (error) {
            console.error(`[IDE Terminal Socket] Error writing to ${instanceId}:`, error);
          }
        }
      });

      socket.on('error', (data) => {
        console.error(`[IDE Terminal Socket] Instance ${instanceId} error:`, data);
        const xterm = xtermRefs.current.get(instanceId);
        if (xterm) {
          xterm.write(`\r\n\x1b[31mError: ${data.message}\x1b[0m\r\n`);
        }
        toast.error(data.message);
      });

      socket.on('terminated', (data) => {
        console.log(`[IDE Terminal Socket] Instance ${instanceId} terminated:`, data);
        const xterm = xtermRefs.current.get(instanceId);
        if (xterm) {
          xterm.write(`\r\n\x1b[33m${data.message}\x1b[0m\r\n`);
        }
        cleanupTerminalInstance(instanceId);
      });

      socket.on('disconnect', () => {
        console.log(`[IDE Terminal Socket] Instance ${instanceId} disconnected`);
        setTerminalInstances(prev =>
          prev.map(inst => inst.id === instanceId ? { ...inst, status: 'disconnected' } : inst)
        );
      });

      // Handle terminal input - NO client-side echo (server echoes back)
      term.onData((data) => {
        if (!socket || !socket.connected) {
          console.warn(`[IDE Terminal Input] Instance ${instanceId} - socket not connected`);
          return;
        }

        const timestamp = new Date().toLocaleTimeString();
        
        // Send ALL input to server without local echo
        // The server will echo back appropriately
        console.log(`[IDE Terminal ${timestamp}] Instance ${instanceId} - Sending ${data.length} bytes (code: ${data.charCodeAt(0)})`);
        socket.emit('terminal-input', data);
      });

      socketRefs.current.set(instanceId, socket);

      // Handle resize
      const handleResize = () => {
        try {
          const fitAddon = fitAddonRefs.current.get(instanceId);
          const term = xtermRefs.current.get(instanceId);
          const terminalEl = terminalRefs.current.get(instanceId);
          const socket = socketRefs.current.get(instanceId);
          
          if (fitAddon && term && terminalEl && socket) {
            const rect = terminalEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              fitAddon.fit();
              const { rows, cols } = term;
              if (rows > 0 && cols > 0) {
                socket.emit('resize', { rows, cols });
              }
            }
          }
        } catch (error) {
          console.error(`[IDE Terminal] Resize error for ${instanceId}:`, error);
        }
      };
      
      window.addEventListener('resize', handleResize);
      setTimeout(handleResize, 200);
      
      console.log(`[IDE Terminal Init] Instance ${instanceId} initialization complete`);
    } catch (error) {
      console.error(`[IDE Terminal Init] Error initializing ${instanceId}:`, error);
      cleanupTerminalInstance(instanceId);
      toast.error('Failed to initialize terminal instance');
    }
  }, [cleanupTerminalInstance]);

  // Start terminal session (creates first terminal)
  const handleStartTerminal = useCallback(async () => {
    if (terminalInstances.length > 0 || terminalSessionId || isStartingTerminal) {
      console.log('[IDE Terminal] Session already active or starting');
      return;
    }

    try {
      console.log('[IDE Terminal] Starting terminal session...');
      setIsStartingTerminal(true);
      
      const startTime = Date.now();
      console.log(`[IDE Terminal Timing] Start time: ${new Date(startTime).toISOString()}`);
      
      const endpoint = userRole === 'admin' 
        ? `/api/admin/terminal/${projectId}/start`
        : `/api/student/terminal/${projectId}/start`;
      
      console.log(`[IDE Terminal Timing] Sending request to ${endpoint}...`);
      const res = await axios.post(endpoint);
      const requestTime = Date.now() - startTime;
      console.log(`[IDE Terminal Timing] Request completed in ${requestTime}ms`);
      
      const sessionId = res.data.data.sessionId;
      console.log('[IDE Terminal] Session ID received:', sessionId);
      setTerminalSessionId(sessionId);

      // Create first terminal instance
      const instanceId = generateInstanceId();
      setTerminalInstances([{ id: instanceId, status: 'connecting', label: 'Terminal 1' }]);
      setActiveTerminalId(instanceId);

      // Initialize after DOM update
      setTimeout(() => {
        console.log(`[IDE Terminal Timing] Initializing terminal instance after ${Date.now() - startTime}ms`);
        initializeTerminalInstance(instanceId, sessionId);
      }, 100);

      toast.success('Terminal session started');
    } catch (error) {
      console.error('[IDE Terminal] Error starting session:', error);
      toast.error(error.response?.data?.message || 'Failed to start terminal session');
      setIsStartingTerminal(false);
    }
  }, [terminalInstances, terminalSessionId, isStartingTerminal, projectId, userRole, initializeTerminalInstance]);

  // Create another shell in the same VM session.
  const createNewTerminalInstance = useCallback(async () => {
    if (terminalInstances.length >= MAX_TERMINAL_INSTANCES) {
      toast.warning(`Maximum ${MAX_TERMINAL_INSTANCES} terminals allowed`);
      return;
    }

    if (!terminalSessionId) {
      toast.error('No active terminal session');
      return;
    }

    const instanceId = generateInstanceId();
    console.log(`[IDE Terminal] Creating new instance: ${instanceId}`);

    setTerminalInstances(prev => [
      ...prev,
      { id: instanceId, status: 'connecting', label: `Terminal ${prev.length + 1}` }
    ]);
    setActiveTerminalId(instanceId);

    // Initialize after DOM update
    setTimeout(() => {
      initializeTerminalInstance(instanceId, terminalSessionId);
    }, 100);
  }, [terminalInstances, terminalSessionId, initializeTerminalInstance]);

  // Request to close terminal instance
  const requestCloseTerminalInstance = useCallback((instanceId) => {
    console.log(`[IDE Terminal] Requesting to close instance ${instanceId}`);
    setInstanceToClose(instanceId);
    setShowTerminalCloseConfirm(true);
  }, []);

  // Confirm and close terminal instance
  const confirmCloseTerminalInstance = useCallback(() => {
    if (!instanceToClose) return;

    console.log(`[IDE Terminal] Closing instance ${instanceToClose}`);
    const socket = socketRefs.current.get(instanceToClose);
    if (socket && socket.connected) {
      // Emit close event to server
      socket.emit('close-instance', (response) => {
        if (response?.success) {
          console.log(`[IDE Terminal] Server confirmed instance ${instanceToClose} closed`);
        }
      });
    }
    
    // Always cleanup the instance from frontend immediately
    cleanupTerminalInstance(instanceToClose);

    setShowTerminalCloseConfirm(false);
    setInstanceToClose(null);
  }, [instanceToClose, cleanupTerminalInstance]);

  // Cancel close
  const cancelCloseTerminalInstance = useCallback(() => {
    setShowTerminalCloseConfirm(false);
    setInstanceToClose(null);
  }, []);

  // Terminate entire terminal session (all instances)
  const handleTerminateAllTerminals = useCallback(async () => {
    if (terminalInstances.length === 0) {
      toast.error('No active terminals');
      return;
    }

    console.log('[IDE Terminal] Terminating all terminals...');
    
    // Cleanup all instances
    terminalInstances.forEach(inst => {
      cleanupTerminalInstance(inst.id);
    });

    // Terminate session on backend
    if (terminalSessionId) {
      try {
        const endpoint = userRole === 'admin' 
          ? `/api/admin/terminal/${terminalSessionId}/terminate`
          : `/api/student/terminal/${terminalSessionId}/terminate`;
        await axios.post(endpoint);
      } catch (error) {
        console.error('[IDE Terminal] Error terminating session:', error);
      }
    }

    setTerminalInstances([]);
    setActiveTerminalId(null);
    setTerminalSessionId(null);
    toast.success('All terminals terminated');
  }, [terminalInstances, terminalSessionId, userRole, cleanupTerminalInstance]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      terminalInstances.forEach(inst => {
        cleanupTerminalInstance(inst.id);
      });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle resize for active terminal
  useEffect(() => {
    if (!activeTerminalId) return;

    const handleResize = () => {
      const fitAddon = fitAddonRefs.current.get(activeTerminalId);
      const term = xtermRefs.current.get(activeTerminalId);
      const terminalEl = terminalRefs.current.get(activeTerminalId);
      const socket = socketRefs.current.get(activeTerminalId);
      
      if (fitAddon && term && terminalEl && socket) {
        try {
          const rect = terminalEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            fitAddon.fit();
            const { rows, cols } = term;
            if (rows > 0 && cols > 0) {
              socket.emit('resize', { rows, cols });
            }
          }
        } catch (error) {
          console.error('[IDE Terminal] Resize error:', error);
        }
      }
    };

    window.addEventListener('resize', handleResize);
    // Initial resize
    const timer = setTimeout(handleResize, 300);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, [activeTerminalId]);

  const requestPreviewAccess = useCallback(async (port = previewPort) => {
    if (!terminalSessionId) return;
    const response = await axios.post(`/api/preview/${terminalSessionId}/${port}/access`);
    setPreviewUrl(response.data.data.url);
    setPreviewDisplayUrl(response.data.data.displayUrl);
  }, [previewPort, terminalSessionId]);

  // Fetch allowed preview ports
  const fetchContainerPorts = useCallback(async () => {
    if (!terminalSessionId) return;
    
    setLoadingPorts(true);
    try {
      const endpoint = userRole === 'admin'
        ? `/api/admin/terminal/${terminalSessionId}/ports`
        : `/api/student/terminal/${terminalSessionId}/ports`;
      
      const res = await axios.get(endpoint);
      if (res.data.success) {
        setContainerPorts(res.data.data.ports);
        if (res.data.data.ports.includes(Number(previewPort))) {
          await requestPreviewAccess(previewPort);
        }
      }
    } catch (error) {
      console.error('[Preview] Error fetching ports:', error);
    } finally {
      setLoadingPorts(false);
    }
  }, [previewPort, requestPreviewAccess, terminalSessionId, userRole]);

  // Fetch ports when terminal session is created
  useEffect(() => {
    if (terminalSessionId && currentTab === 2) {
      fetchContainerPorts();
    }
  }, [terminalSessionId, currentTab, fetchContainerPorts]);

  const refreshPreview = async () => {
    try {
      await requestPreviewAccess(previewPort);
      toast.success('Preview refreshed');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Preview server is unavailable');
    }
  };

  // Preview URLs are issued by the authenticated gateway.
  const buildPreviewUrl = useCallback(() => {
    return previewUrl;
  }, [previewUrl]);

  const handleCloseIDE = () => {
    // Check if there are unsaved changes
    if (isModified) {
      setShowCloseConfirm(true);
    } else {
      // Cleanup all terminals and close
      handleTerminateAllTerminals();
      onClose();
    }
  };

  const confirmClose = () => {
    handleTerminateAllTerminals();
    setShowCloseConfirm(false);
    onClose();
  };

  const cancelClose = () => {
    setShowCloseConfirm(false);
  };

  // Handle tab change
  const handleTabChange = (event, newValue) => {
    console.log('[Tab Change] Switching to tab:', newValue);
    setCurrentTab(newValue);
    
    // Auto-start terminal when switching to terminal tab (if no terminals exist)
    if (newValue === 1 && terminalInstances.length === 0 && !terminalSessionId) {
      console.log('[Tab Change] Auto-starting terminal...');
      setTimeout(() => {
        handleStartTerminal();
      }, 200);
    }
    
    // Refit active terminal when switching back to terminal tab
    if (newValue === 1 && activeTerminalId) {
      console.log('[Tab Change] Refitting active terminal...');
      setTimeout(() => {
        const fitAddon = fitAddonRefs.current.get(activeTerminalId);
        const term = xtermRefs.current.get(activeTerminalId);
        const terminalEl = terminalRefs.current.get(activeTerminalId);
        const socket = socketRefs.current.get(activeTerminalId);
        
        if (fitAddon && term && terminalEl && socket) {
          try {
            const rect = terminalEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              fitAddon.fit();
              const { rows, cols } = term;
              if (rows > 0 && cols > 0) {
                socket.emit('resize', { rows, cols });
              }
            }
          } catch (error) {
            console.error('[Tab Change] Resize error:', error);
          }
        }
      }, 150);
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
              onContextMenu={(e) => handleContextMenu(e, item)}
            >
              <div 
                className="flex items-center gap-2 flex-1"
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
              {/* Action buttons - visible on hover */}
              <div className="hidden group-hover:flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentFolder(item.path);
                    setShowCreateFileModal(true);
                  }}
                  className="p-1 rounded hover:bg-blue-500/20"
                  title="New File"
                >
                  <FilePlus className="w-3 h-3 text-blue-400" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentFolder(item.path);
                    setShowCreateFolderModal(true);
                  }}
                  className="p-1 rounded hover:bg-green-500/20"
                  title="New Folder"
                >
                  <FolderPlus className="w-3 h-3 text-green-400" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setItemToDelete(item);
                    setShowDeleteConfirm(true);
                  }}
                  className="p-1 rounded hover:bg-red-500/20"
                  title="Delete Folder"
                >
                  <Trash2 className="w-3 h-3 text-red-400" />
                </button>
              </div>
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
        const { icon: FileIcon, color: iconColor } = getFileIcon(item.name);
        
        return (
          <div
            key={`${item.path}-${index}`}
            className={`group flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
              selectedFile?.path === item.path
                ? 'bg-[#37373d] text-white'
                : 'text-gray-400 hover:bg-[#2a2d2e]'
            }`}
            style={{ paddingLeft: `${paddingLeft + 20}px` }}
            onContextMenu={(e) => handleContextMenu(e, item)}
          >
            <div 
              className="flex items-center gap-2 flex-1"
              onClick={() => loadFileContent(item)}
            >
              <FileIcon className="w-4 h-4 flex-shrink-0" style={{ color: iconColor }} />
              <span className="text-xs flex-1 truncate">{item.name}</span>
              {isModified && selectedFile?.path === item.path && (
                <span className="text-orange-400">●</span>
              )}
            </div>
            {/* Action buttons - visible on hover */}
            <div className="hidden group-hover:flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadFile(item);
                }}
                className="p-1 rounded hover:bg-blue-500/20"
                title="Download File"
              >
                <Download className="w-3 h-3 text-blue-400" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setItemToRename(item);
                  setNewName(item.name);
                  setShowRenameModal(true);
                }}
                className="p-1 rounded hover:bg-yellow-500/20"
                title="Rename File"
              >
                <Edit2 className="w-3 h-3 text-yellow-400" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setItemToDelete(item);
                  setShowDeleteConfirm(true);
                }}
                className="p-1 rounded hover:bg-red-500/20"
                title="Delete File"
              >
                <Trash2 className="w-3 h-3 text-red-400" />
              </button>
            </div>
          </div>
        );
      }
    });
  };

  return (
    <div className="fixed inset-0 h-screen flex flex-col ide-shell" style={{ zIndex: 99999 }}>
      <style>{`
        /* Custom scrollbar with gradient for editor */
        .editor-scroll::-webkit-scrollbar {
          width: 10px;
          height: 10px;
        }
        
        .editor-scroll::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.3);
          border-radius: 10px;
        }
        
        .editor-scroll::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, #111315, #0f766e, #14b8a6);
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .editor-scroll::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(135deg, #0f766e, #14b8a6, #ccfbf1);
        }
        
        .editor-scroll::-webkit-scrollbar-corner {
          background: rgba(0, 0, 0, 0.3);
        }
        
        /* Firefox scrollbar */
        .editor-scroll {
          scrollbar-width: thin;
          scrollbar-color: #14b8a6 rgba(0, 0, 0, 0.3);
        }
        
        /* Monaco Editor scrollbars */
        .monaco-scrollable-element > .scrollbar {
          background: rgba(0, 0, 0, 0.3) !important;
        }
        
        .monaco-scrollable-element > .scrollbar > .slider {
          background: linear-gradient(135deg, #111315, #0f766e, #14b8a6) !important;
          border-radius: 10px !important;
        }
        
        .monaco-scrollable-element > .scrollbar > .slider:hover {
          background: linear-gradient(135deg, #0f766e, #14b8a6, #ccfbf1) !important;
        }
      `}</style>
      
      {/* Top Header Bar - Landing Page Style */}
      <div className="h-10 flex items-center justify-between px-4" style={{
        background: 'linear-gradient(135deg, #111315 0%, #0f766e 50%, #14b8a6 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 4px 12px rgba(15, 118, 110, 0.3)'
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
        <div className="flex items-center gap-2">
          {/* Theme Selector */}
          <div className="relative" ref={themeDropdownRef}>
            <button
              onClick={() => setShowThemeDropdown(!showThemeDropdown)}
              className="p-1.5 rounded-lg transition-all hover:bg-white/10 flex items-center gap-1.5"
              title="Select Editor Theme"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#f5f5f7',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">
                {editorTheme === 'vs-dark' ? 'Dark' : 
                 editorTheme === 'vs' ? 'Light' :
                 editorTheme === 'hc-black' ? 'HC Dark' :
                 editorTheme === 'hc-light' ? 'HC Light' : 'Theme'}
              </span>
              <ChevronDown className="w-3 h-3" />
            </button>
            
            {showThemeDropdown && (
              <div 
                className="absolute right-0 mt-2 rounded-xl shadow-xl py-2 min-w-[180px] z-50"
                style={{
                  background: 'rgba(0, 0, 0, 0.95)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
                }}
              >
                {[
                  { value: 'vs-dark', label: 'Dark (Default)' },
                  { value: 'vs', label: 'Light' },
                  { value: 'hc-black', label: 'High Contrast Dark' },
                  { value: 'hc-light', label: 'High Contrast Light' }
                ].map((theme) => (
                  <button
                    key={theme.value}
                    onClick={() => {
                      setEditorTheme(theme.value);
                      localStorage.setItem('monacoEditorTheme', theme.value);
                      setShowThemeDropdown(false);
                      toast.success(`Theme changed to ${theme.label}`);
                    }}
                    className="w-full px-4 py-2 text-left text-xs transition-all flex items-center justify-between hover:bg-white/10"
                    style={{
                      color: editorTheme === theme.value ? '#14b8a6' : '#f5f5f7',
                      background: editorTheme === theme.value ? 'rgba(15, 118, 110, 0.2)' : 'transparent'
                    }}
                  >
                    <span>{theme.label}</span>
                    {editorTheme === theme.value && (
                      <Check className="w-3.5 h-3.5" style={{ color: '#14b8a6' }} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <button
            onClick={handleCloseIDE}
            className="p-1 rounded-lg transition-all hover:bg-red-500/20"
            title="Close IDE"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#f5f5f7',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main IDE Container */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div 
          className={`transition-all duration-300 ${
            sidebarCollapsed ? 'w-12' : 'w-64'
          } flex flex-col`}
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRight: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
          }}
        >
          {/* Sidebar Header */}
          <div className="h-9 flex items-center justify-between px-3" style={{
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2 flex-1">
                <span className="text-xs uppercase font-semibold tracking-wide" style={{ color: '#a1a1a6' }}>
                  Explorer
                </span>
                <div className="flex items-center gap-1 ml-auto">
                  <button
                    onClick={() => {
                      setCurrentFolder('');
                      setShowCreateFileModal(true);
                    }}
                    className="p-1 rounded hover:bg-blue-500/20"
                    title="New File"
                  >
                    <FilePlus className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                  <button
                    onClick={() => {
                      setCurrentFolder('');
                      setShowCreateFolderModal(true);
                    }}
                    className="p-1 rounded hover:bg-green-500/20"
                    title="New Folder"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-green-400" />
                  </button>
                  <button
                    onClick={() => {
                      setUploadTarget('');
                      setShowUploadModal(true);
                    }}
                    className="p-1 rounded hover:bg-indigo-500/20"
                    title="Upload Files"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-400" />
                  </button>
                  <button
                    onClick={handleDownloadProject}
                    className="p-1 rounded hover:bg-cyan-500/20"
                    title="Download Project as ZIP"
                  >
                    <Archive className="w-3.5 h-3.5 text-cyan-400" />
                  </button>
                  <button
                    onClick={loadProjectFiles}
                    className="p-1 rounded hover:bg-purple-500/20"
                    title="Refresh"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-purple-400" />
                  </button>
                </div>
              </div>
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
          
          {/* Search Bar */}
          {!sidebarCollapsed && (
            <div className="px-2 py-2" style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#a1a1a6' }} />
                <input
                  type="text"
                  placeholder="Search files..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded"
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#f5f5f7',
                    outline: 'none'
                  }}
                />
              </div>
            </div>
          )}

          {/* File Tree */}
          {!sidebarCollapsed && (
            <div className="flex-1 overflow-y-auto p-2 editor-scroll">
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#0f766e' }} />
                </div>
              ) : searchQuery.trim() ? (
                <div className="space-y-1">
                  {filteredFiles.length > 0 ? (
                    <>
                      <div className="text-xs px-2 py-1" style={{ color: '#a1a1a6' }}>
                        {filteredFiles.length} result{filteredFiles.length !== 1 ? 's' : ''} found
                      </div>
                      {filteredFiles.map((item, index) => {
                        const { icon: FileIcon, color: iconColor } = item.type === 'directory' 
                          ? { icon: FolderOpen, color: '#0f766e' }
                          : getFileIcon(item.name);
                        
                        return (
                          <div
                            key={`search-${item.path}-${index}`}
                            className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
                              selectedFile?.path === item.path
                                ? 'bg-[#37373d] text-white'
                                : 'text-gray-400 hover:bg-[#2a2d2e]'
                            }`}
                            onClick={() => item.type === 'file' ? loadFileContent(item) : toggleFolder(item.path)}
                          >
                            <FileIcon className="w-4 h-4 flex-shrink-0" style={{ color: iconColor }} />
                            <span className="text-xs flex-1 truncate">{item.path}</span>
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    <div className="text-xs text-center py-8" style={{ color: '#a1a1a6' }}>
                      No files found matching "{searchQuery}"
                    </div>
                  )}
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
            background: 'rgba(255, 255, 255, 0.03)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
          }}>
            <div className="flex items-center h-full">
              {/* Editor Tab */}
              <button
                onClick={() => setCurrentTab(0)}
                className="h-full px-4 text-xs font-medium transition-all"
                style={{
                  background: currentTab === 0 
                    ? 'linear-gradient(135deg, rgba(10, 10, 64, 0.5) 0%, rgba(15, 118, 110, 0.3) 50%, rgba(20, 184, 166, 0.2) 100%)'
                    : 'rgba(255, 255, 255, 0.03)',
                  color: currentTab === 0 ? '#f5f5f7' : '#a1a1a6',
                  borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                  borderTop: currentTab === 0 ? '2px solid #0f766e' : 'none'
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
                  background: currentTab === 1 
                    ? 'linear-gradient(135deg, rgba(10, 10, 64, 0.5) 0%, rgba(15, 118, 110, 0.3) 50%, rgba(20, 184, 166, 0.2) 100%)'
                    : 'rgba(255, 255, 255, 0.03)',
                  color: currentTab === 1 ? '#f5f5f7' : '#a1a1a6',
                  borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                  borderTop: currentTab === 1 ? '2px solid #0f766e' : 'none'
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
                  background: currentTab === 2 
                    ? 'linear-gradient(135deg, rgba(10, 10, 64, 0.5) 0%, rgba(15, 118, 110, 0.3) 50%, rgba(20, 184, 166, 0.2) 100%)'
                    : 'rgba(255, 255, 255, 0.03)',
                  color: currentTab === 2 ? '#f5f5f7' : '#a1a1a6',
                  borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                  borderTop: currentTab === 2 ? '2px solid #0f766e' : 'none'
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
                    <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#0f766e' }} />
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
                  theme={editorTheme}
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
                  <FileCode className="w-16 h-16 mb-4" style={{ color: '#0f766e', opacity: 0.3 }} />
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
                <div className="flex items-center gap-2">
                  <span className="text-xs" style={{ color: '#a1a1a6' }}>Terminals</span>
                  {terminalInstances.length > 0 && terminalInstances.length < MAX_TERMINAL_INSTANCES && (
                    <button
                      className="px-2 py-1 text-xs rounded transition-all flex items-center gap-1.5 hover:bg-white/10"
                      onClick={createNewTerminalInstance}
                      title="Add new terminal in the same VM"
                      style={{
                        background: 'rgba(15, 118, 110, 0.3)',
                        border: '1px solid rgba(15, 118, 110, 0.5)',
                        color: '#f5f5f7'
                      }}
                    >
                      <Plus className="w-3 h-3" />
                      New ({terminalInstances.length}/{MAX_TERMINAL_INSTANCES})
                    </button>
                  )}
                </div>
                <div className="flex-1"></div>
                <button
                  className="px-2 py-1 text-xs rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                  onClick={handleTerminateAllTerminals}
                  disabled={terminalInstances.length === 0}
                  title="Terminate All Terminals"
                  style={{
                    background: 'rgba(249, 115, 22, 0.3)',
                    border: '1px solid rgba(249, 115, 22, 0.5)',
                    color: '#f5f5f7'
                  }}
                >
                  <X className="w-3 h-3" />
                  Close All
                </button>
              </div>

              {/* Terminal Tabs */}
              {terminalInstances.length > 0 && (
                <div className="flex items-center gap-1 px-2 py-1" style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                  overflowX: 'auto'
                }}>
                  {terminalInstances.map((instance) => (
                    <div
                      key={instance.id}
                      className="flex items-center gap-2 px-3 py-1 rounded cursor-pointer transition-all text-xs"
                      style={{
                        background: activeTerminalId === instance.id 
                          ? 'rgba(15, 118, 110, 0.4)'
                          : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${activeTerminalId === instance.id ? 'rgba(15, 118, 110, 0.6)' : 'rgba(255, 255, 255, 0.1)'}`,
                        color: '#f5f5f7'
                      }}
                      onClick={() => setActiveTerminalId(instance.id)}
                    >
                      <TerminalIcon className="w-3 h-3" />
                      <span>{instance.label}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        instance.status === 'connected'
                          ? 'bg-green-500/30 text-green-300'
                          : 'bg-yellow-500/30 text-yellow-300'
                      }`}>
                        {instance.status === 'connected' ? '●' : '○'}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          requestCloseTerminalInstance(instance.id);
                        }}
                        className="ml-1 p-0.5 hover:bg-red-500/50 rounded transition-colors"
                        title="Close this terminal"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Terminal Container */}
              <div className="flex-1 relative">
                {terminalInstances.length === 0 ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: '#000' }}>
                    <TerminalIcon className="w-16 h-16 mb-4" style={{ color: '#0f766e', opacity: 0.3 }} />
                    <p className="text-base mb-4" style={{ color: '#f5f5f7' }}>
                      {isStartingTerminal ? 'Starting Terminal...' : 'No Active Terminals'}
                    </p>
                    <button
                      onClick={handleStartTerminal}
                      disabled={isStartingTerminal}
                      className="px-4 py-2 rounded-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        background: 'linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)',
                        color: '#f5f5f7'
                      }}
                    >
                      {isStartingTerminal ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <TerminalIcon className="w-4 h-4" />
                          Launch Terminal
                        </>
                      )}
                    </button>
                    <p className="text-xs mt-3" style={{ color: '#a1a1a6' }}>
                      {isStartingTerminal 
                        ? 'Initializing VM and preparing workspace...' 
                        : 'Run multiple terminals in the same VM'
                      }
                    </p>
                  </div>
                ) : (
                  <>
                    {terminalInstances.map((instance) => (
                      <div
                        key={instance.id}
                        ref={(el) => {
                          if (el) terminalRefs.current.set(instance.id, el);
                        }}
                        className="absolute inset-0 bg-black"
                        style={{ 
                          display: activeTerminalId === instance.id ? 'block' : 'none'
                        }}
                      />
                    ))}
                  </>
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
                <span className="text-xs font-medium" style={{ color: '#6b7280' }}>Port:</span>
                <select
                  value={previewPort}
                  onChange={(e) => {
                    const port = e.target.value;
                    setPreviewPort(port);
                    setPreviewUrl('');
                    setPreviewDisplayUrl('');
                    requestPreviewAccess(port).catch((error) => {
                      toast.error(error.response?.data?.message || 'Preview server is unavailable');
                    });
                  }}
                  className="px-2 py-1 text-xs rounded focus:outline-none"
                  style={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    color: '#000'
                  }}
                >
                  <option value="5173">Vite (5173)</option>
                  <option value="5174">Vite Alt (5174)</option>
                  <option value="3000">React/Next (3000)</option>
                  <option value="3001">Express (3001)</option>
                  <option value="4200">Angular (4200)</option>
                  <option value="5000">Flask (5000)</option>
                  <option value="8000">Django (8000)</option>
                  <option value="8080">Spring Boot (8080)</option>
                  <option value="8081">Alt Server (8081)</option>
                  <option value="9000">Other (9000)</option>
                </select>
                
                <span className="text-xs font-medium" style={{ color: '#6b7280' }}>URL:</span>
                <input
                  type="text"
                  className="flex-1 px-2 py-1 text-xs rounded focus:outline-none"
                  value={previewDisplayUrl}
                  readOnly
                  placeholder="Start a VM terminal to open a preview"
                  style={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    color: '#000'
                  }}
                />
                
                <button
                  onClick={fetchContainerPorts}
                  disabled={!terminalSessionId || loadingPorts}
                  className="p-1 rounded transition-all disabled:opacity-50"
                  title="Detect Ports"
                  style={{
                    background: 'rgba(34, 197, 94, 0.1)',
                    color: '#22c55e'
                  }}
                >
                  {loadingPorts ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                </button>
                
                <button
                  onClick={refreshPreview}
                  className="p-1 rounded transition-all"
                  title="Refresh Preview"
                  style={{
                    background: 'rgba(15, 118, 110, 0.1)',
                    color: '#0f766e'
                  }}
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {/* Preview Content */}
              <div className="flex-1 relative bg-white">
                {(previewUrl || buildPreviewUrl()) ? (
                  <iframe
                    ref={iframeRef}
                    src={previewUrl || buildPreviewUrl()}
                    className="absolute inset-0 w-full h-full border-0"
                    title="Live Preview"
                    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: 'rgba(249, 250, 251, 0.95)' }}>
                    <Eye className="w-16 h-16 mb-4" style={{ color: '#0f766e', opacity: 0.3 }} />
                    <h3 className="text-lg font-medium mb-2" style={{ color: '#4b5563' }}>No Preview Available</h3>
                    <p className="text-sm mb-4" style={{ color: '#6b7280' }}>Start your development server in the terminal</p>
                    <div className="text-xs mb-4 px-4 py-2 rounded" style={{ background: 'rgba(15, 118, 110, 0.1)', color: '#0f766e' }}>
                      <p className="mb-1">Example commands:</p>
                      <code className="block">npm run dev</code>
                      <code className="block">npm start</code>
                      <code className="block">python -m http.server 8000</code>
                    </div>
                    <button
                      onClick={() => setCurrentTab(1)}
                      className="px-4 py-2 rounded-lg transition-all flex items-center gap-2"
                      style={{
                        background: 'linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)',
                        color: '#fff'
                      }}
                    >
                      <TerminalIcon className="w-4 h-4" />
                      Go to Terminal
                    </button>
                    <p className="text-xs mt-4" style={{ color: '#9ca3af' }}>
                      {containerPorts.includes(Number(previewPort))
                        ? `Port ${previewPort} is available through the secure gateway`
                        : 'Waiting for server...'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status Bar */}
          <div className="h-6 flex items-center justify-between px-3 text-xs" style={{
            background: 'linear-gradient(135deg, #111315 0%, #0f766e 50%, #14b8a6 100%)',
            color: '#f5f5f7',
            boxShadow: '0 -4px 12px rgba(15, 118, 110, 0.2)'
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
              {currentTab === 1 && terminalInstances.length > 0 && (
                <span style={{ color: '#22c55e' }}>
                  ● {terminalInstances.length} Terminal{terminalInstances.length > 1 ? 's' : ''}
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

      {/* Terminal Close Confirmation Modal */}
      {showTerminalCloseConfirm && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100001 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(249, 115, 22, 0.2)' }}>
                <TerminalIcon className="w-6 h-6" style={{ color: '#f97316' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Close Terminal?
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: '#a1a1a6' }}>
                  Are you sure you want to close this terminal? Any running processes will be terminated.
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={cancelCloseTerminalInstance}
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
                onClick={confirmCloseTerminalInstance}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                  color: '#fff'
                }}
              >
                Close Terminal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create File Modal */}
      {showCreateFileModal && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(59, 130, 246, 0.2)' }}>
                <FilePlus className="w-6 h-6" style={{ color: '#3b82f6' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Create New File
                </h3>
                <p className="text-sm mb-4" style={{ color: '#a1a1a6' }}>
                  {currentFolder ? `In: ${currentFolder}` : 'In project root'}
                </p>
                <input
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleCreateFile()}
                  placeholder="filename.ext"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f5f5f7'
                  }}
                />
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowCreateFileModal(false);
                  setNewFileName('');
                  setCurrentFolder('');
                }}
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
                onClick={handleCreateFile}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  color: '#fff'
                }}
              >
                Create File
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Folder Modal */}
      {showCreateFolderModal && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(34, 197, 94, 0.2)' }}>
                <FolderPlus className="w-6 h-6" style={{ color: '#22c55e' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Create New Folder
                </h3>
                <p className="text-sm mb-4" style={{ color: '#a1a1a6' }}>
                  {currentFolder ? `In: ${currentFolder}` : 'In project root'}
                </p>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleCreateFolder()}
                  placeholder="folder-name"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f5f5f7'
                  }}
                />
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowCreateFolderModal(false);
                  setNewFolderName('');
                  setCurrentFolder('');
                }}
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
                onClick={handleCreateFolder}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                  color: '#fff'
                }}
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && itemToDelete && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
                <Trash2 className="w-6 h-6" style={{ color: '#ef4444' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Delete {itemToDelete.type === 'directory' ? 'Folder' : 'File'}?
                </h3>
                <p className="text-sm leading-relaxed mb-2" style={{ color: '#a1a1a6' }}>
                  Are you sure you want to delete <strong style={{ color: '#f5f5f7' }}>{itemToDelete.name}</strong>?
                </p>
                {itemToDelete.type === 'directory' && (
                  <p className="text-xs leading-relaxed" style={{ color: '#f97316' }}>
                    ⚠️ This will delete all files and folders inside it.
                  </p>
                )}
                <p className="text-xs mt-2" style={{ color: '#6b7280' }}>
                  A backup will be created before deletion.
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setItemToDelete(null);
                }}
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
                onClick={handleDelete}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: '#fff'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {showRenameModal && itemToRename && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(234, 179, 8, 0.2)' }}>
                <Edit2 className="w-6 h-6" style={{ color: '#eab308' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Rename {itemToRename.type === 'directory' ? 'Folder' : 'File'}
                </h3>
                <p className="text-sm mb-4" style={{ color: '#a1a1a6' }}>
                  Current: {itemToRename.name}
                </p>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleRename()}
                  placeholder="Enter new name"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f5f5f7'
                  }}
                />
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowRenameModal(false);
                  setItemToRename(null);
                  setNewName('');
                }}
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
                onClick={handleRename}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
                  color: '#fff'
                }}
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move Modal */}
      {showMoveModal && itemToMove && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(168, 85, 247, 0.2)' }}>
                <Move className="w-6 h-6" style={{ color: '#a855f7' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Move {itemToMove.type === 'directory' ? 'Folder' : 'File'}
                </h3>
                <p className="text-sm mb-4" style={{ color: '#a1a1a6' }}>
                  Moving: {itemToMove.name}
                </p>
                <input
                  type="text"
                  value={destinationPath}
                  onChange={(e) => setDestinationPath(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleMove()}
                  placeholder="Destination path (e.g., folder/subfolder)"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f5f5f7'
                  }}
                />
                <p className="text-xs mt-2" style={{ color: '#6b7280' }}>
                  Leave empty for root, or use "/" for root
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowMoveModal(false);
                  setItemToMove(null);
                  setDestinationPath('');
                }}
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
                onClick={handleMove}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                  color: '#fff'
                }}
              >
                Move
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Copy Modal */}
      {showCopyModal && itemToCopy && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(6, 182, 212, 0.2)' }}>
                <Copy className="w-6 h-6" style={{ color: '#06b6d4' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Copy {itemToCopy.type === 'directory' ? 'Folder' : 'File'}
                </h3>
                <p className="text-sm mb-4" style={{ color: '#a1a1a6' }}>
                  Copying: {itemToCopy.name}
                </p>
                <input
                  type="text"
                  value={destinationPath}
                  onChange={(e) => setDestinationPath(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleCopy()}
                  placeholder="Destination path (e.g., folder/subfolder)"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#f5f5f7'
                  }}
                />
                <p className="text-xs mt-2" style={{ color: '#6b7280' }}>
                  Leave empty to copy to root with "_copy" suffix
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowCopyModal(false);
                  setItemToCopy(null);
                  setDestinationPath('');
                }}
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
                onClick={handleCopy}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                  color: '#fff'
                }}
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ 
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 100002 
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
              <div className="p-3 rounded-full" style={{ background: 'rgba(99, 102, 241, 0.2)' }}>
                <Upload className="w-6 h-6" style={{ color: '#6366f1' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2" style={{ color: '#f5f5f7' }}>
                  Upload Files
                </h3>
                <p className="text-sm mb-4" style={{ color: '#a1a1a6' }}>
                  {uploadTarget ? `Upload to: ${uploadTarget}` : 'Upload to project root'}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-4 py-3 rounded-lg border-2 border-dashed transition-all hover:border-indigo-500"
                  style={{
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    background: 'rgba(255, 255, 255, 0.05)',
                    color: '#a1a1a6'
                  }}
                >
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-8 h-8" style={{ color: '#6366f1' }} />
                    <span className="text-sm">Click to select files</span>
                  </div>
                </button>
                {selectedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-semibold" style={{ color: '#a1a1a6' }}>
                      Selected files ({selectedFiles.length}):
                    </p>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {selectedFiles.map((file, idx) => (
                        <div key={idx} className="text-xs px-2 py-1 rounded" style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: '#f5f5f7'
                        }}>
                          {file.name} ({(file.size / 1024).toFixed(2)} KB)
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedFiles([]);
                  setUploadTarget('');
                }}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all"
                disabled={uploading}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#f5f5f7'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading || selectedFiles.length === 0}
                className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  color: '#fff'
                }}
              >
                {uploading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </div>
                ) : (
                  'Upload'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed rounded-lg shadow-xl py-1"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
            background: 'rgba(30, 30, 30, 0.98)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            zIndex: 100003,
            minWidth: '220px'
          }}
        >
          {contextMenu.item.type === 'directory' ? (
            <>
              <button
                onClick={() => {
                  setCurrentFolder(contextMenu.item.path);
                  setShowCreateFileModal(true);
                  setContextMenu(null);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
                style={{ color: '#f5f5f7' }}
              >
                <FilePlus className="w-4 h-4 text-blue-400" />
                New File
              </button>
              <button
                onClick={() => {
                  setCurrentFolder(contextMenu.item.path);
                  setShowCreateFolderModal(true);
                  setContextMenu(null);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
                style={{ color: '#f5f5f7' }}
              >
                <FolderPlus className="w-4 h-4 text-green-400" />
                New Folder
              </button>
              <button
                onClick={() => {
                  setUploadTarget(contextMenu.item.path);
                  setShowUploadModal(true);
                  setContextMenu(null);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
                style={{ color: '#f5f5f7' }}
              >
                <Upload className="w-4 h-4 text-indigo-400" />
                Upload Files Here
              </button>
              <div className="h-px bg-white/10 my-1" />
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  handleDownloadFile(contextMenu.item);
                  setContextMenu(null);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
                style={{ color: '#f5f5f7' }}
              >
                <Download className="w-4 h-4 text-blue-400" />
                Download
              </button>
              <div className="h-px bg-white/10 my-1" />
            </>
          )}
          <button
            onClick={() => {
              setItemToRename(contextMenu.item);
              setNewName(contextMenu.item.name);
              setShowRenameModal(true);
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
            style={{ color: '#f5f5f7' }}
          >
            <Edit2 className="w-4 h-4 text-yellow-400" />
            Rename
          </button>
          <button
            onClick={() => {
              setItemToMove(contextMenu.item);
              setDestinationPath('');
              setShowMoveModal(true);
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
            style={{ color: '#f5f5f7' }}
          >
            <Move className="w-4 h-4 text-purple-400" />
            Move
          </button>
          <button
            onClick={() => {
              setItemToCopy(contextMenu.item);
              setDestinationPath('');
              setShowCopyModal(true);
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3"
            style={{ color: '#f5f5f7' }}
          >
            <Copy className="w-4 h-4 text-cyan-400" />
            Copy
          </button>
          <div className="h-px bg-white/10 my-1" />
          <button
            onClick={() => {
              setItemToDelete(contextMenu.item);
              setShowDeleteConfirm(true);
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-red-500/10 flex items-center gap-3"
            style={{ color: '#ef4444' }}
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

export default EnhancedCodeEditor;
