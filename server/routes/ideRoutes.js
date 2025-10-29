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

    const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
    
    // Check if extracted folder exists
    try {
      await fs.access(extractedPath);
    } catch (error) {
      return res.status(404).json({ message: 'Project files not found. Please upload project files first.' });
    }

    const files = await getFileTree(extractedPath, extractedPath);
    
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

    const extractedPath = path.join(__dirname, '../../uploads/extracted', project._id.toString());
    const filePath = path.join(extractedPath, req.params.filePath);

    // Security check: ensure file is within project directory
    if (!filePath.startsWith(extractedPath)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    try {
      const content = await fs.readFile(filePath, 'utf-8');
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
  } catch (error) {
    console.error('Error saving file:', error);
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

module.exports = router;
