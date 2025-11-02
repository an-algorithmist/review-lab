# IDE VS Code-like Layout

## Overview
The IDE has been redesigned with a professional VS Code-like layout that provides a compact, efficient, and familiar development experience.

## Key Features

### 1. **Compact Top Header**
- **Height**: 10px (reduced from 48px)
- **Color**: #1e1e1e (VS Code dark theme)
- **Content**:
  - Close button (top-right)
  - File name display
  - Modified indicator (●)

### 2. **Collapsible Sidebar**
- **Collapsed Width**: 64px
- **Expanded Width**: 264px
- **Features**:
  - Explorer header with toggle button (ChevronRight/ChevronDown icon)
  - File list with icons
  - Selection highlighting
  - File size display
- **Toggle**: Click the chevron icon to expand/collapse

### 3. **Compact Tab Bar**
- **Height**: 9px (reduced from ~48px)
- **Tabs**: Editor | Terminal | Preview
- **Active Tab**: Blue bottom border (#007acc)
- **Layout**: Horizontal tabs at the top
- **Actions**: Save button integrated in tab bar (only visible on Editor tab)

### 4. **Editor Area**
- **Full Monaco Editor** with VS Code theme
- **Features**:
  - Syntax highlighting
  - IntelliSense and autocomplete
  - Code formatting
  - Bracket matching and colorization
  - Line numbers and folding
  - Minimap
- **Options**:
  - Font: Fira Code with ligatures
  - Font size: 14px
  - Word wrap: On
  - Automatic layout adjustment

### 5. **Terminal Section**
- **Toolbar**: Install | Run | Stop | Close buttons
- **Status Indicators**:
  - Connecting: Yellow with spinner
  - Connected: Green dot
  - Disconnected: Red with reconnect button
- **Features**:
  - Full xterm.js terminal
  - Dependency installation
  - Project execution
  - Process management

### 6. **Preview Section**
- **URL Bar**: Enter preview URL
- **Refresh Button**: Reload preview
- **Iframe Display**: Sandboxed preview
- **Empty State**: Shows helper message with "Go to Terminal" button

### 7. **Status Bar**
- **Height**: 6px
- **Color**: #007acc (VS Code blue)
- **Left Side**:
  - File name
  - Language (e.g., JavaScript, Python)
  - Encoding (UTF-8)
- **Right Side**:
  - Connection status
  - Terminal state

## Color Scheme

The IDE uses the VS Code dark theme color palette:

- **Background**: #1e1e1e (main background)
- **Secondary**: #252526 (sidebar background)
- **Border**: #2d2d30 (separators)
- **Hover**: #37373d (hover states)
- **Active**: #007acc (active elements, blue)
- **Text**: White/Light gray

## Screen Space Optimization

### Before
- Header: 48px
- Tabs: ~48px (large with icons)
- Total Top Area: ~96px

### After
- Header: 10px
- Tabs: 9px
- Total Top Area: ~19px

**Space Saved**: ~77px (80% reduction) - More screen real estate for actual code!

## Future Features (Planned)

### Multi-File Tabs
- State variables are already declared:
  - `openTabs`: Array of open files
  - `activeTabIndex`: Currently active tab
- Will allow multiple files to be open simultaneously
- Tab switching between open files
- Close individual file tabs

### Expandable Folder Tree
- State variable declared: `expandedFolders`
- Will support nested folder structures
- Expand/collapse folder navigation
- Better organization for large projects

## Usage Tips

1. **Toggle Sidebar**: Click the chevron icon in the Explorer header to save horizontal space
2. **Switch Views**: Use the compact tabs at the top to switch between Editor, Terminal, and Preview
3. **Save Changes**: The save button appears in the tab bar when on the Editor tab
4. **Monitor Status**: Check the bottom status bar for file info and connection status
5. **Terminal Actions**: Use the toolbar buttons (Install, Run, Stop, Close) instead of manual commands

## Technical Implementation

### Components
- **Monaco Editor**: `@monaco-editor/react` for code editing
- **xterm.js**: Terminal emulation with FitAddon
- **Socket.io**: Real-time terminal connection
- **Lucide Icons**: Modern icon set for UI elements

### State Management
- Local React state for UI controls
- Redux for terminal connection state
- Real-time updates via WebSocket

### Responsive Design
- Automatic layout adjustment
- Terminal fit on resize
- Monaco editor auto-layout
- Flexible container sizing

## Browser Support
- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support

## Performance
- Lazy loading of Monaco Editor
- Efficient terminal rendering
- Optimized re-renders
- Minimal bundle size impact

## Keyboard Shortcuts (Monaco Editor)
- **Ctrl/Cmd + S**: Save file
- **Ctrl/Cmd + F**: Find
- **Ctrl/Cmd + H**: Replace
- **Ctrl/Cmd + /**: Toggle comment
- **Alt + Up/Down**: Move line up/down
- **Shift + Alt + Up/Down**: Copy line up/down
- **Ctrl/Cmd + D**: Select next occurrence

## Comparison with VS Code

| Feature | VS Code | Our IDE |
|---------|---------|---------|
| Activity Bar | ✅ | ⚠️ (Planned) |
| Sidebar | ✅ | ✅ |
| Editor Area | ✅ | ✅ |
| Tab Bar | ✅ | ✅ |
| Terminal Panel | ✅ | ✅ |
| Status Bar | ✅ | ✅ |
| Multi-file Tabs | ✅ | ⚠️ (Planned) |
| Folder Tree | ✅ | ⚠️ (Planned) |
| Extensions | ✅ | ❌ |
| Git Integration | ✅ | ❌ |

**Legend**:
- ✅ Implemented
- ⚠️ Planned/In Progress
- ❌ Not Planned

## Conclusion

The new VS Code-like layout provides a professional, efficient, and familiar development experience. The compact design maximizes screen space for actual code while maintaining all essential functionality. Future updates will add multi-file tab support and expandable folder trees for an even better development workflow.
