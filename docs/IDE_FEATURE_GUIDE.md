# Web-Based IDE Feature

## Overview

APEX now includes a powerful web-based IDE (Integrated Development Environment) that allows both students and administrators to edit project files directly in the browser. The IDE is built using Monaco Editor (the same editor that powers VS Code) and provides a professional code editing experience.

## Features

### 🎨 Professional Code Editor
- **Syntax Highlighting**: Support for 30+ programming languages
- **IntelliSense**: Auto-completion and intelligent code suggestions
- **Multiple Themes**: VS Dark theme (more coming soon)
- **Line Numbers**: Easy navigation with line numbers
- **Minimap**: Quick document overview
- **Word Wrap**: Automatic line wrapping
- **Format on Paste/Type**: Automatic code formatting

### 📁 File Explorer
- **Tree View**: Browse all project files in a tree structure
- **File Filtering**: Only shows editable text files
- **Quick Selection**: Click any file to open it instantly
- **Visual Indicators**: Active file highlighting

### 💾 Auto-Save & Backup
- **Manual Save**: Save with Ctrl+S (Cmd+S on Mac) or click the Save button
- **Modified Indicator**: Visual indicator when file has unsaved changes
- **Automatic Backups**: Every save creates a timestamped backup
- **Save Status**: Real-time save status in the status bar

### 🔐 Security Features
- **Access Control**: Only project owner and admins can edit
- **Path Validation**: Prevents directory traversal attacks
- **Automatic Backups**: All changes are backed up before saving
- **Audit Trail**: Tracks who saved what and when

## Supported File Types

The IDE supports the following file types:

### Programming Languages
- **JavaScript/TypeScript**: `.js`, `.jsx`, `.ts`, `.tsx`
- **Python**: `.py`
- **Java**: `.java`
- **C/C++**: `.c`, `.cpp`, `.h`, `.hpp`
- **C#**: `.cs`
- **PHP**: `.php`
- **Ruby**: `.rb`
- **Go**: `.go`
- **Rust**: `.rs`
- **Swift**: `.swift`
- **Kotlin**: `.kt`

### Web Technologies
- **HTML**: `.html`
- **CSS**: `.css`, `.scss`, `.less`
- **JSON**: `.json`
- **XML**: `.xml`

### Configuration & Documentation
- **YAML**: `.yaml`, `.yml`
- **Markdown**: `.md`
- **Text**: `.txt`
- **Shell Scripts**: `.sh`, `.bash`

### Academic & Data
- **LaTeX**: `.tex`
- **SQL**: `.sql`
- **R**: `.r`
- **MATLAB**: `.m`
- **Scala**: `.scala`
- **Perl**: `.pl`
- **Lua**: `.lua`

## How to Use

### For Students

1. **Navigate to Your Project**
   - Go to your project detail page
   - Click the "Open in IDE" button (blue button with code icon)

2. **Select a File**
   - Use the file explorer on the left to browse your project files
   - Click on any file to open it in the editor

3. **Edit the File**
   - Make your changes in the editor
   - The editor provides syntax highlighting and auto-completion

4. **Save Your Changes**
   - Press `Ctrl+S` (Windows/Linux) or `Cmd+S` (Mac)
   - Or click the Save button in the toolbar
   - You'll see a success message when the file is saved

5. **Close the IDE**
   - Click the X button in the top-right corner
   - Or press `Escape` (if implemented)

### For Administrators

1. **Navigate to Project Details**
   - Go to the admin project detail page
   - Click the "Open in IDE" button in the Actions section

2. **Edit and Review Code**
   - Browse all project files
   - Make corrections or improvements
   - Add comments or documentation

3. **Save Changes**
   - Same save options as students
   - Changes are attributed to admin role

## Keyboard Shortcuts

| Action | Windows/Linux | Mac |
|--------|--------------|-----|
| Save File | `Ctrl+S` | `Cmd+S` |
| Find | `Ctrl+F` | `Cmd+F` |
| Replace | `Ctrl+H` | `Cmd+H` |
| Go to Line | `Ctrl+G` | `Cmd+G` |
| Comment Line | `Ctrl+/` | `Cmd+/` |
| Undo | `Ctrl+Z` | `Cmd+Z` |
| Redo | `Ctrl+Y` | `Cmd+Shift+Z` |

## API Endpoints

### Get Project Files
```http
GET /api/projects/:id/files
```

**Response:**
```json
{
  "files": [
    {
      "name": "Main.java",
      "path": "src/Main.java",
      "extension": ".java",
      "size": 1024
    }
  ]
}
```

### Get File Content
```http
GET /api/projects/:id/files/:filePath
```

**Response:**
```json
{
  "content": "public class Main { ... }",
  "path": "src/Main.java"
}
```

### Save File Content
```http
PUT /api/projects/:id/files/:filePath
Content-Type: application/json

{
  "content": "updated file content"
}
```

**Response:**
```json
{
  "message": "File saved successfully",
  "path": "src/Main.java",
  "savedBy": "student",
  "savedAt": "2025-01-27T10:30:00.000Z"
}
```

## Technical Details

### Frontend Components

#### CodeEditor Component
- **Location**: `/client/src/components/ide/CodeEditor.js`
- **Technology**: Monaco Editor, React Split
- **Features**: File explorer, code editor, save functionality

### Backend Routes

#### IDE Routes
- **Location**: `/server/routes/ideRoutes.js`
- **Middleware**: Authentication required (`protect`)
- **Security**: Role-based access control, path validation

### File Structure

```
client/src/components/ide/
  └── CodeEditor.js          # Main IDE component

server/
  ├── routes/
  │   └── ideRoutes.js       # IDE API endpoints
  └── uploads/
      ├── extracted/         # Extracted project files
      └── backups/           # Automatic file backups
```

## Security Considerations

1. **Authentication Required**: All IDE operations require valid JWT token
2. **Access Control**: Only project owner and admins can edit
3. **Path Validation**: Prevents accessing files outside project directory
4. **Automatic Backups**: Every save creates a backup with timestamp
5. **Audit Trail**: Logs who made changes and when

## Backup System

Every time a file is saved:
1. A backup is created in `/uploads/backups/:projectId/`
2. Backup filename format: `originalname.YYYY-MM-DDTHH-mm-ss-SSS.bak`
3. Original file is then updated with new content
4. Backups never expire (manual cleanup may be needed)

Example backup path:
```
/uploads/backups/507f1f77bcf86cd799439011/Main.java.2025-01-27T10-30-00-000.bak
```

## Troubleshooting

### File Not Found Error
- **Cause**: Project files not extracted yet
- **Solution**: Make sure the project ZIP file was uploaded and extracted

### Permission Denied
- **Cause**: User doesn't have access to this project
- **Solution**: Only project owner and admins can use IDE

### Save Failed
- **Cause**: Server error or network issue
- **Solution**: Check network connection, try again

### Binary File Warning
- **Cause**: Trying to open non-text file
- **Solution**: IDE only supports text-based files

## Future Enhancements

### Planned Features
- [ ] Multiple file tabs
- [ ] Search across all files
- [ ] Git integration
- [ ] Collaborative editing (real-time)
- [ ] Code formatting (Prettier integration)
- [ ] Linting (ESLint, Pylint, etc.)
- [ ] Terminal integration within IDE
- [ ] File creation and deletion
- [ ] Folder management
- [ ] Find and replace across files
- [ ] Light theme option
- [ ] Custom keyboard shortcuts
- [ ] Code snippets
- [ ] Debugging support

### Possible Integrations
- GitHub/GitLab sync
- Code review tools
- Automated testing
- AI code suggestions
- Plagiarism detection

## Performance Optimization

### Current Optimizations
- Lazy loading of Monaco Editor
- Virtual scrolling for large files
- Debounced save operations
- Automatic layout adjustments

### Best Practices
- Don't open very large files (>1MB)
- Close IDE when not in use
- Save frequently to avoid data loss
- Use modern browsers (Chrome, Edge, Firefox)

## Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Fully Supported |
| Edge | 90+ | ✅ Fully Supported |
| Firefox | 88+ | ✅ Fully Supported |
| Safari | 14+ | ⚠️ Partial Support |
| Opera | 76+ | ✅ Fully Supported |

## Dependencies

### Client
- `monaco-editor`: ^0.44.0 - Core editor engine
- `@monaco-editor/react`: ^4.6.0 - React wrapper
- `react-split`: ^2.0.14 - Resizable split panels

### Server
- `fs/promises`: Built-in - File system operations
- `path`: Built-in - Path manipulation

## License & Credits

- Monaco Editor: MIT License (Microsoft)
- React Split: MIT License
- APEX IDE Feature: ISC License

---

**Version**: 1.0.0  
**Last Updated**: January 2025  
**Status**: ✅ Production Ready
