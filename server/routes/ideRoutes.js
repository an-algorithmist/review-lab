const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { protect } = require('../middlewares/authMiddleware');
const Project = require('../models/Project');

// Get project file structure
router.get('/:id/files', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access (admin or project owner)
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    let files;
    let useHostFiles = false;
    
    if (session && session.backend === 'vm') {
      // Verify VM is still running
      const { exec } = require('child_process');
      const util = require('util');
      const execPromise = util.promisify(exec);
      
      try {
        const { stdout } = await execPromise(`virsh domstate ${session.vmDomain} 2>/dev/null || echo "not-found"`);
        const vmState = stdout.trim();
        
        if (vmState !== 'running') {
          console.log(`[IDE Routes] VM not running (state: ${vmState}), cleaning up stale session`);
          
          // Mark session as terminated
          session.status = 'terminated';
          session.endedAt = new Date();
          await session.save();
          
          // Fall back to host files
          useHostFiles = true;
        } else {
          // Read files from VM via SSH
          const vmService = require('../services/vmService');
          try {
            files = await getVMFileTree(session._id.toString(), '/workspace');
          } catch (vmError) {
            console.error('Error reading files from VM:', vmError);
            // Fall back to host files on SSH error
            useHostFiles = true;
          }
        }
      } catch (vmCheckError) {
        console.error('Error checking VM state:', vmCheckError);
        // Fall back to host files on verification error
        useHostFiles = true;
      }
    } else {
      useHostFiles = true;
    }
    
    if (useHostFiles) {
      // Read files from host (Docker or no session)
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      
      try {
        await fs.access(extractedPath);
      } catch (error) {
        return res.status(404).json({ message: 'Project files not found. Please upload project files first.' });
      }

      files = await getFileTree(extractedPath, extractedPath);
    }
    
    res.json({ files });
  } catch (error) {
    console.error('Error getting project files:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get specific file content
router.get('/:id/files/:filePath(*)', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    let content;
    let useHostFiles = false;
    
    if (session && session.backend === 'vm') {
      // Verify VM is still running
      const { exec } = require('child_process');
      const util = require('util');
      const execPromise = util.promisify(exec);
      
      try {
        const { stdout } = await execPromise(`virsh domstate ${session.vmDomain} 2>/dev/null || echo "not-found"`);
        const vmState = stdout.trim();
        
        if (vmState !== 'running') {
          console.log(`[IDE Routes] VM not running (state: ${vmState}), reading from host instead`);
          
          // Mark session as terminated
          session.status = 'terminated';
          session.endedAt = new Date();
          await session.save();
          
          useHostFiles = true;
        } else {
          // Read file from VM via SSH
          const vmService = require('../services/vmService');
          const conn = await vmService.getSSHConnection(session._id.toString());
          const vmFilePath = path.posix.join('/workspace', req.params.filePath);
          
          try {
            const catCmd = `cat "${vmFilePath}"`;
            content = await vmService.executeSSHCommand(conn, catCmd);
            return res.json({ content, path: req.params.filePath });
          } catch (vmError) {
            console.error('Error reading file from VM:', vmError);
            useHostFiles = true;
          }
        }
      } catch (vmCheckError) {
        console.error('Error checking VM state:', vmCheckError);
        useHostFiles = true;
      }
    } else {
      useHostFiles = true;
    }
    
    if (useHostFiles) {
      // Read file from host
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      const filePath = path.join(extractedPath, req.params.filePath);

      // Security check: ensure file is within project directory
      if (!filePath.startsWith(extractedPath)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      try {
        content = await fs.readFile(filePath, 'utf-8');
        res.json({ content, path: req.params.filePath });
      } catch (error) {
        if (error.code === 'ENOENT') {
          return res.status(404).json({ message: 'File not found' });
        }
        // Try reading as binary if UTF-8 fails
        try {
          const buffer = await fs.readFile(filePath);
          res.json({ 
            content: buffer.toString('base64'),
            isBinary: true,
            path: req.params.filePath 
          });
        } catch (binaryError) {
          throw error;
        }
      }
    }
  } catch (error) {
    console.error('Error reading file:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update specific file content
router.put('/:id/files/:filePath(*)', protect, async (req, res) => {
  try {
    const { content } = req.body;

    if (content === undefined) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    if (session && session.backend === 'vm') {
      // Write file to VM via SSH
      const vmService = require('../services/vmService');
      const conn = await vmService.getSSHConnection(session._id.toString());
      const vmFilePath = path.posix.join('/workspace', req.params.filePath);
      
      try {
        // Escape content for shell
        const escapedContent = content.replace(/'/g, "'\\''");
        const writeCmd = `printf '%s' '${escapedContent}' > "${vmFilePath}"`;
        await vmService.executeSSHCommand(conn, writeCmd);
        res.json({ success: true, message: 'File updated successfully in VM', path: req.params.filePath });
      } catch (vmError) {
        console.error('Error writing file to VM:', vmError);
        return res.status(500).json({ message: 'Failed to update file in VM', error: vmError.message });
      }
    } else {
      // Write file to host
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      const filePath = path.join(extractedPath, req.params.filePath);

      // Security check: ensure file is within project directory
      if (!filePath.startsWith(extractedPath)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Create backup before saving
      try {
        const backupDir = path.join(__dirname, '../../uploads/backups', project._id.toString());
        await fs.mkdir(backupDir, { recursive: true });
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(backupDir, `${path.basename(filePath)}.${timestamp}.bak`);
        
        try {
          await fs.copyFile(filePath, backupPath);
        } catch (err) {
          // File might not exist yet, that's okay
        }
      } catch (backupError) {
        console.error('Backup creation failed:', backupError);
        // Continue anyway
      }

      // Save the file
      await fs.writeFile(filePath, content, 'utf-8');

      // Update project's updatedAt
      project.updatedAt = Date.now();
      await project.save();

      res.json({ 
        message: 'File saved successfully',
        path: req.params.filePath,
        savedBy: req.user.role,
        savedAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error saving file:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new file
router.post('/:id/files/:filePath(*)', protect, async (req, res) => {
  try {
    const { content = '' } = req.body;

    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    if (session && session.backend === 'vm') {
      // Create file in VM via SSH
      const vmService = require('../services/vmService');
      const conn = await vmService.getSSHConnection(session._id.toString());
      const vmFilePath = path.posix.join('/workspace', req.params.filePath);
      
      try {
        console.log(`[IDE Routes] Creating file in VM: ${vmFilePath}`);
        
        // Create parent directories
        const vmDirPath = path.posix.dirname(vmFilePath);
        const mkdirCmd = `mkdir -p "${vmDirPath}"`;
        await vmService.executeSSHCommand(conn, mkdirCmd);
        
        // Create file with content
        const escapedContent = content.replace(/'/g, "'\\''");
        const writeCmd = `printf '%s' '${escapedContent}' > "${vmFilePath}"`;
        await vmService.executeSSHCommand(conn, writeCmd);
        
        console.log(`[IDE Routes] File created successfully in VM: ${vmFilePath}`);
        
        return res.status(201).json({ 
          success: true,
          message: 'File created successfully in VM',
          path: req.params.filePath,
          createdBy: req.user.role,
          createdAt: new Date()
        });
      } catch (vmError) {
        console.error('Error creating file in VM:', vmError);
        return res.status(500).json({ message: 'Failed to create file in VM', error: vmError.message });
      }
    } else {
      // Create file on host (Docker or no session)
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      const filePath = path.join(extractedPath, req.params.filePath);

      // Security check: ensure file is within project directory
      if (!filePath.startsWith(extractedPath)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Check if file already exists
      try {
        await fs.access(filePath);
        return res.status(409).json({ message: 'File already exists' });
      } catch {
        // File doesn't exist, continue
      }

      // Create parent directories if they don't exist
      await fs.mkdir(path.dirname(filePath), { recursive: true });

      // Create the file
      await fs.writeFile(filePath, content, 'utf-8');

      // Update project's updatedAt
      project.updatedAt = Date.now();
      await project.save();

      res.status(201).json({ 
        message: 'File created successfully',
        path: req.params.filePath,
        createdBy: req.user.role,
        createdAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error creating file:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new folder
router.post('/:id/folders/:folderPath(*)', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    if (session && session.backend === 'vm') {
      // Create folder in VM via SSH
      const vmService = require('../services/vmService');
      const conn = await vmService.getSSHConnection(session._id.toString());
      const vmFolderPath = path.posix.join('/workspace', req.params.folderPath);
      
      try {
        console.log(`[IDE Routes] Creating folder in VM: ${vmFolderPath}`);
        const mkdirCmd = `mkdir -p "${vmFolderPath}"`;
        await vmService.executeSSHCommand(conn, mkdirCmd);
        console.log(`[IDE Routes] Folder created successfully in VM: ${vmFolderPath}`);
        
        return res.status(201).json({ 
          success: true,
          message: 'Folder created successfully in VM',
          path: req.params.folderPath,
          createdBy: req.user.role,
          createdAt: new Date()
        });
      } catch (vmError) {
        console.error('Error creating folder in VM:', vmError);
        return res.status(500).json({ message: 'Failed to create folder in VM', error: vmError.message });
      }
    } else {
      // Create folder on host (Docker or no session)
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      const folderPath = path.join(extractedPath, req.params.folderPath);

      // Security check: ensure folder is within project directory
      if (!folderPath.startsWith(extractedPath)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Check if folder already exists
      try {
        await fs.access(folderPath);
        return res.status(409).json({ message: 'Folder already exists' });
      } catch {
        // Folder doesn't exist, continue
      }

      // Create the folder
      await fs.mkdir(folderPath, { recursive: true });

      // Update project's updatedAt
      project.updatedAt = Date.now();
      await project.save();

      res.status(201).json({ 
        message: 'Folder created successfully',
        path: req.params.folderPath,
        createdBy: req.user.role,
        createdAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error creating folder:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete file
router.delete('/:id/files/:filePath(*)', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    if (session && session.backend === 'vm') {
      // Delete file from VM via SSH
      const vmService = require('../services/vmService');
      const conn = await vmService.getSSHConnection(session._id.toString());
      const vmFilePath = path.posix.join('/workspace', req.params.filePath);
      
      try {
        console.log(`[IDE Routes] Deleting file from VM: ${vmFilePath}`);
        const rmCmd = `rm -f "${vmFilePath}"`;
        await vmService.executeSSHCommand(conn, rmCmd);
        console.log(`[IDE Routes] File deleted successfully from VM: ${vmFilePath}`);
        
        return res.json({ 
          success: true,
          message: 'File deleted successfully from VM',
          path: req.params.filePath,
          deletedBy: req.user.role,
          deletedAt: new Date()
        });
      } catch (vmError) {
        console.error('Error deleting file from VM:', vmError);
        return res.status(500).json({ message: 'Failed to delete file from VM', error: vmError.message });
      }
    } else {
      // Delete file from host (Docker or no session)
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      const filePath = path.join(extractedPath, req.params.filePath);

      // Security check: ensure file is within project directory
      if (!filePath.startsWith(extractedPath)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Create backup before deleting
      try {
        const backupDir = path.join(__dirname, '../../uploads/backups', project._id.toString(), 'deleted');
        await fs.mkdir(backupDir, { recursive: true });
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(backupDir, `${path.basename(filePath)}.${timestamp}.bak`);
        
        await fs.copyFile(filePath, backupPath);
      } catch (backupError) {
        console.error('Backup creation failed:', backupError);
        // Continue with deletion even if backup fails
      }

      // Delete the file
      await fs.unlink(filePath);

      // Update project's updatedAt
      project.updatedAt = Date.now();
      await project.save();

      res.json({ 
        message: 'File deleted successfully',
        path: req.params.filePath,
        deletedBy: req.user.role,
        deletedAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error deleting file:', error);
    if (error.code === 'ENOENT') {
      return res.status(404).json({ message: 'File not found' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete folder
router.delete('/:id/folders/:folderPath(*)', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user has access
    const isAdmin = req.user.role === 'admin';
    const isOwner = project.student.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if this project has an active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: project._id,
      status: 'active',
      $or: [
        { admin: req.user.id },
        { student: req.user.id }
      ]
    }).sort({ createdAt: -1 });

    if (session && session.backend === 'vm') {
      // Delete folder from VM via SSH
      const vmService = require('../services/vmService');
      const conn = await vmService.getSSHConnection(session._id.toString());
      const vmFolderPath = path.posix.join('/workspace', req.params.folderPath);
      
      try {
        console.log(`[IDE Routes] Deleting folder from VM: ${vmFolderPath}`);
        const rmCmd = `rm -rf "${vmFolderPath}"`;
        await vmService.executeSSHCommand(conn, rmCmd);
        console.log(`[IDE Routes] Folder deleted successfully from VM: ${vmFolderPath}`);
        
        return res.json({ 
          success: true,
          message: 'Folder deleted successfully from VM',
          path: req.params.folderPath,
          deletedBy: req.user.role,
          deletedAt: new Date()
        });
      } catch (vmError) {
        console.error('Error deleting folder from VM:', vmError);
        return res.status(500).json({ message: 'Failed to delete folder from VM', error: vmError.message });
      }
    } else {
      // Delete folder from host (Docker or no session)
      const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
      const folderPath = path.join(extractedPath, req.params.folderPath);

      // Security check: ensure folder is within project directory
      if (!folderPath.startsWith(extractedPath)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Prevent deleting root project folder
      if (folderPath === extractedPath) {
        return res.status(403).json({ message: 'Cannot delete root project folder' });
      }

      // Create backup before deleting
      try {
        const backupDir = path.join(__dirname, '../../uploads/backups', project._id.toString(), 'deleted-folders');
        await fs.mkdir(backupDir, { recursive: true });
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(backupDir, `${path.basename(folderPath)}.${timestamp}`);
        
        // Copy entire folder to backup
        await fs.cp(folderPath, backupPath, { recursive: true });
      } catch (backupError) {
        console.error('Backup creation failed:', backupError);
        // Continue with deletion even if backup fails
      }

      // Delete the folder recursively
      await fs.rm(folderPath, { recursive: true, force: true });

      // Update project's updatedAt
      project.updatedAt = Date.now();
      await project.save();

      res.json({ 
        message: 'Folder deleted successfully',
        path: req.params.folderPath,
        deletedBy: req.user.role,
        deletedAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error deleting folder:', error);
    if (error.code === 'ENOENT') {
      return res.status(404).json({ message: 'Folder not found' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Helper function to recursively get file tree
async function getFileTree(dirPath, basePath) {
  const items = [];
  
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.relative(basePath, fullPath);
      
      if (entry.isDirectory()) {
        // Skip node_modules and hidden directories
        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue;
        }
        
        // Recursively get files from subdirectory
        const children = await getFileTree(fullPath, basePath);
        
        items.push({
          name: entry.name,
          path: relativePath,
          type: 'directory',
          children: children,
          isExpanded: false // For UI state management
        });
      } else {
        // Only include text-based files (you can extend this list)
        const textExtensions = [
          '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp', '.h', '.hpp',
          '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.html', '.css',
          '.scss', '.less', '.json', '.xml', '.yaml', '.yml', '.md', '.txt',
          '.sql', '.sh', '.bash', '.tex', '.r', '.m', '.scala', '.pl', '.lua'
        ];
        
        const ext = path.extname(entry.name).toLowerCase();
        if (textExtensions.includes(ext) || !path.extname(entry.name)) {
          items.push({
            name: entry.name,
            path: relativePath,
            type: 'file',
            extension: ext,
            size: (await fs.stat(fullPath)).size
          });
        }
      }
    }
    
    // Sort: directories first, then files, both alphabetically
    return items.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  } catch (error) {
    console.error('Error reading directory:', error);
    return [];
  }
}

// Helper function to get file tree from VM via SSH
async function getVMFileTree(sessionId, vmPath) {
  const vmService = require('../services/vmService');
  
  // Get SSH connection
  const conn = await vmService.getSSHConnection(sessionId);
  
  console.log(`[IDE Routes] Fetching file tree from VM: ${vmPath}`);
  
  // First check if directory exists and is accessible
  const checkCmd = `test -d ${vmPath} && echo "EXISTS" || echo "NOT_FOUND"`;
  const checkResult = await vmService.executeSSHCommand(conn, checkCmd);
  console.log(`[IDE Routes] Directory check result: ${checkResult.trim()}`);
  
  if (checkResult.trim() !== 'EXISTS') {
    console.warn(`[IDE Routes] Directory ${vmPath} does not exist in VM`);
    return [];
  }
  
  // List directory contents for debugging
  const lsCmd = `ls -la ${vmPath} 2>&1 | head -20`;
  const lsOutput = await vmService.executeSSHCommand(conn, lsCmd);
  console.log(`[IDE Routes] Directory listing:\n${lsOutput}`);
  
  // Execute separate find commands for files and directories, excluding node_modules and hidden dirs
  const dirCmd = `cd ${vmPath} && find . -type d \\( -name node_modules -o -name '.*' \\) -prune -o -type d -print | head -1000`;
  const fileCmd = `cd ${vmPath} && find . -type d \\( -name node_modules -o -name '.*' \\) -prune -o -type f -print | head -1000`;
  
  const [dirOutput, fileOutput] = await Promise.all([
    vmService.executeSSHCommand(conn, dirCmd),
    vmService.executeSSHCommand(conn, fileCmd)
  ]);
  
  console.log(`[IDE Routes] Raw dirOutput length: ${dirOutput.length}, fileOutput length: ${fileOutput.length}`);
  
  // Parse directories
  const dirs = dirOutput.trim().split('\n')
    .filter(line => line && line !== '.' && line !== './')
    .map(line => line.startsWith('./') ? line.substring(2) : line)
    .filter(line => line && !line.includes('node_modules'));
  
  // Parse files  
  const files = fileOutput.trim().split('\n')
    .filter(line => line && line !== '.' && line !== './')
    .map(line => line.startsWith('./') ? line.substring(2) : line)
    .filter(line => line && !line.includes('node_modules'));
  
  console.log(`[IDE Routes] Found ${dirs.length} directories and ${files.length} files in VM (node_modules excluded)`);
  
  // Build tree structure
  const root = [];
  const dirMap = new Map();
  dirMap.set('.', root);
  
  // Create directory structure first
  dirs.sort((a, b) => {
    const depthA = a.split('/').length;
    const depthB = b.split('/').length;
    if (depthA !== depthB) return depthA - depthB;
    return a.localeCompare(b);
  });
  
  for (const dirPath of dirs) {
    // Skip if path contains node_modules or hidden directories (except at root)
    if (dirPath.includes('/node_modules') || 
        dirPath.includes('/.') || 
        dirPath === 'node_modules') {
      continue;
    }
    
    const parts = dirPath.split('/');
    const name = parts[parts.length - 1];
    const parentPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
    
    const parent = dirMap.get(parentPath) || root;
    
    // Skip hidden directories and node_modules at any level
    if (name.startsWith('.') || name === 'node_modules') {
      continue;
    }
    
    const node = {
      name,
      path: dirPath,
      type: 'directory',
      children: [],
      isExpanded: false
    };
    
    parent.push(node);
    dirMap.set(dirPath, node.children);
  }
  
  // Add files
  for (const filePath of files) {
    // Skip if path contains node_modules or hidden directories
    if (filePath.includes('/node_modules/') || 
        filePath.includes('/.')) {
      continue;
    }
    
    const parts = filePath.split('/');
    const name = parts[parts.length - 1];
    const parentPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
    
    const parent = dirMap.get(parentPath) || root;
    
    // Skip hidden files except common config files
    const allowedHiddenFiles = ['.env', '.gitignore', '.editorconfig', '.prettierrc', '.eslintrc'];
    if (name.startsWith('.') && !allowedHiddenFiles.includes(name)) {
      continue;
    }
    
    // Only include text-based files
    const textExtensions = [
      '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp', '.h', '.hpp',
      '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.html', '.css',
      '.scss', '.less', '.json', '.xml', '.yaml', '.yml', '.md', '.txt',
      '.sql', '.sh', '.bash', '.tex', '.r', '.m', '.scala', '.pl', '.lua',
      '.env', '.config', '.lock', '.toml', '.ini'
    ];
    
    const ext = path.extname(name).toLowerCase();
    if (textExtensions.includes(ext) || allowedHiddenFiles.includes(name) || !path.extname(name)) {
      parent.push({
        name,
        path: filePath,
        type: 'file',
        extension: ext
      });
    }
  }
  
  // Sort each level: directories first, then files, both alphabetically
  const sortLevel = (items) => {
    items.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
    
    // Recursively sort children
    for (const item of items) {
      if (item.type === 'directory' && item.children) {
        sortLevel(item.children);
      }
    }
  };
  
  sortLevel(root);
  
  console.log(`[IDE Routes] File tree built with ${root.length} root items`);
  return root;
}

module.exports = router;
