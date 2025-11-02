# IDE Multi-Terminal Implementation

## Overview

This document describes the comprehensive multi-terminal implementation for the EnhancedCodeEditor (IDE) component, allowing users to run multiple terminal instances within the same Docker container.

## Architecture

### Backend Infrastructure (Already Complete)

The backend multi-terminal infrastructure was previously implemented and supports:

1. **Terminal Session Model** (`server/models/TerminalSession.js`)
   - Tracks multiple terminal instances per session
   - Instance management methods: `addInstance()`, `closeInstance()`, `getActiveInstancesCount()`
   - Maximum 5 instances per session

2. **Docker Service** (`server/services/dockerService.js`)
   - `createTerminalInstance()` - Creates new exec instance in container
   - `startTerminalInstance()` - Starts exec and returns stream
   - `inspectExecInstance()` - Gets process info
   - All terminals run in the **same Docker container**

3. **Socket Service** (`server/services/socketService.js`)
   - Instance-based socket handling with `instanceId` parameter
   - Each terminal instance has unique socket connection
   - Automatic cleanup on disconnect
   - Max limit enforcement (5 instances per session)

### Frontend Implementation (New)

#### State Management

```javascript
// Multi-instance terminal states
const [terminalInstances, setTerminalInstances] = useState([]);
const [activeTerminalId, setActiveTerminalId] = useState(null);
const [terminalSessionId, setTerminalSessionId] = useState(null);
const [showTerminalCloseConfirm, setShowTerminalCloseConfirm] = useState(false);
const [instanceToClose, setInstanceToClose] = useState(null);

// Multi-instance terminal refs (Maps keyed by instanceId)
const terminalRefs = useRef(new Map());        // DOM elements
const xtermRefs = useRef(new Map());           // XTerm instances
const fitAddonRefs = useRef(new Map());        // FitAddon instances
const socketRefs = useRef(new Map());          // Socket connections
const inputBuffers = useRef(new Map());        // Input buffers

const MAX_TERMINAL_INSTANCES = 5;
```

#### Key Features

1. **Multiple Terminal Instances**
   - Each instance has unique `instanceId` (generated client-side)
   - All instances share the same `terminalSessionId` (same container)
   - Up to 5 concurrent terminals per IDE session

2. **Tab-Based UI**
   - Visual tabs showing all active terminals
   - Status indicator (connected/disconnected) per terminal
   - Close button on each tab
   - Active terminal highlighted

3. **Same Container Logic**
   - First terminal starts the session (creates container)
   - Additional terminals connect to existing session
   - All terminals share the same file system and processes

4. **Instance-Based Sockets**
   - Each terminal connects with `sessionId` + `instanceId`
   - Backend creates separate exec instance per terminal
   - Independent I/O streams for each terminal

5. **Close Confirmation**
   - Modal dialog before closing individual terminals
   - "Close All" button to terminate entire session
   - Cleanup of all resources on close

## Core Functions

### Terminal Lifecycle

#### 1. Start Terminal Session
```javascript
const handleStartTerminal = useCallback(async () => {
  // Creates container and first terminal instance
  const endpoint = userRole === 'admin' 
    ? `/api/admin/terminal/${projectId}/start`
    : `/api/student/terminal/${projectId}/start`;
  
  const res = await axios.post(endpoint);
  const sessionId = res.data.data.sessionId;
  setTerminalSessionId(sessionId);

  // Create first instance
  const instanceId = generateInstanceId();
  setTerminalInstances([{ id: instanceId, status: 'connecting', label: 'Terminal 1' }]);
  setActiveTerminalId(instanceId);

  // Initialize after DOM update
  setTimeout(() => {
    initializeTerminalInstance(instanceId, sessionId);
  }, 100);
}, [/*...*/]);
```

#### 2. Create New Terminal Instance
```javascript
const createNewTerminalInstance = useCallback(async () => {
  // Adds new terminal to existing session
  if (terminalInstances.length >= MAX_TERMINAL_INSTANCES) {
    toast.warning(`Maximum ${MAX_TERMINAL_INSTANCES} terminals allowed`);
    return;
  }

  const instanceId = generateInstanceId();
  setTerminalInstances(prev => [
    ...prev,
    { id: instanceId, status: 'connecting', label: `Terminal ${prev.length + 1}` }
  ]);
  setActiveTerminalId(instanceId);

  setTimeout(() => {
    initializeTerminalInstance(instanceId, terminalSessionId);
  }, 100);
}, [/*...*/]);
```

#### 3. Initialize Terminal Instance
```javascript
const initializeTerminalInstance = useCallback(async (instanceId, sessionId) => {
  // 1. Create XTerm instance
  const term = new XTerminal({
    cursorBlink: true,
    cursorStyle: 'bar',
    fontSize: 13,
    theme: { background: '#000000', foreground: '#ffffff' },
    convertEol: true,
  });

  const fitAddon = new FitAddon();
  term.loadAddon(fitAddon);
  term.open(terminalEl);
  fitAddon.fit();

  // 2. Store refs
  xtermRefs.current.set(instanceId, term);
  fitAddonRefs.current.set(instanceId, fitAddon);

  // 3. Connect socket with instanceId
  const socket = io('/terminal', {
    query: { sessionId, instanceId, token }
  });

  // 4. Setup event handlers
  socket.on('output', (data) => {
    const xterm = xtermRefs.current.get(instanceId);
    if (xterm) xterm.write(data);
  });

  term.onData((data) => {
    // Handle input with proper buffering
    socket.emit('terminal-input', processedData);
  });

  socketRefs.current.set(instanceId, socket);
}, [/*...*/]);
```

#### 4. Close Terminal Instance
```javascript
const confirmCloseTerminalInstance = useCallback(() => {
  const socket = socketRefs.current.get(instanceToClose);
  if (socket && socket.connected) {
    // Request backend to close exec instance
    socket.emit('close-instance', (response) => {
      if (response?.success) {
        console.log(`Instance ${instanceToClose} closed successfully`);
      }
    });
  } else {
    // Cleanup locally if socket not connected
    cleanupTerminalInstance(instanceToClose);
  }
}, [/*...*/]);
```

#### 5. Cleanup Instance
```javascript
const cleanupTerminalInstance = useCallback((instanceId) => {
  // 1. Disconnect socket
  const socket = socketRefs.current.get(instanceId);
  if (socket) {
    socket.disconnect();
    socketRefs.current.delete(instanceId);
  }
  
  // 2. Dispose xterm
  const xterm = xtermRefs.current.get(instanceId);
  if (xterm) {
    xterm.dispose();
    xtermRefs.current.delete(instanceId);
  }
  
  // 3. Clear other refs
  fitAddonRefs.current.delete(instanceId);
  inputBuffers.current.delete(instanceId);
  terminalRefs.current.delete(instanceId);
  
  // 4. Remove from state
  setTerminalInstances(prev => prev.filter(inst => inst.id !== instanceId));
  
  // 5. Update active terminal
  setActiveTerminalId(prev => {
    if (prev === instanceId) {
      const remaining = terminalInstances.filter(inst => inst.id !== instanceId);
      return remaining.length > 0 ? remaining[0].id : null;
    }
    return prev;
  });
}, [terminalInstances]);
```

## UI Components

### Terminal Toolbar
```javascript
<div className="h-9 flex items-center px-3 gap-2">
  <span className="text-xs">Terminals</span>
  
  {/* New Terminal Button (only if < max) */}
  {terminalInstances.length > 0 && terminalInstances.length < MAX_TERMINAL_INSTANCES && (
    <button onClick={createNewTerminalInstance}>
      <Plus className="w-3 h-3" />
      New ({terminalInstances.length}/{MAX_TERMINAL_INSTANCES})
    </button>
  )}
  
  {/* Close All Button */}
  <button 
    onClick={handleTerminateAllTerminals}
    disabled={terminalInstances.length === 0}
  >
    <X className="w-3 h-3" />
    Close All
  </button>
</div>
```

### Terminal Tabs
```javascript
<div className="flex items-center gap-1 px-2 py-1">
  {terminalInstances.map((instance) => (
    <div
      key={instance.id}
      onClick={() => setActiveTerminalId(instance.id)}
      style={{
        background: activeTerminalId === instance.id 
          ? 'rgba(102, 126, 234, 0.4)' 
          : 'rgba(255, 255, 255, 0.05)'
      }}
    >
      <TerminalIcon className="w-3 h-3" />
      <span>{instance.label}</span>
      <span>{instance.status === 'connected' ? '●' : '○'}</span>
      
      {/* Close instance button */}
      <button onClick={(e) => {
        e.stopPropagation();
        requestCloseTerminalInstance(instance.id);
      }}>
        <X className="w-3 h-3" />
      </button>
    </div>
  ))}
</div>
```

### Terminal Containers
```javascript
{terminalInstances.length === 0 ? (
  // Empty state with "Launch Terminal" button
  <div>
    <TerminalIcon />
    <p>No Active Terminals</p>
    <button onClick={handleStartTerminal}>Launch Terminal</button>
  </div>
) : (
  // Render all terminal DOM elements (show only active)
  <>
    {terminalInstances.map((instance) => (
      <div
        key={instance.id}
        ref={(el) => {
          if (el) terminalRefs.current.set(instance.id, el);
        }}
        style={{ 
          display: activeTerminalId === instance.id ? 'block' : 'none'
        }}
      />
    ))}
  </>
)}
```

### Close Confirmation Modal
```javascript
{showTerminalCloseConfirm && (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="rounded-2xl p-6">
      <h3>Close Terminal?</h3>
      <p>Any running processes will be terminated.</p>
      
      <button onClick={cancelCloseTerminalInstance}>Cancel</button>
      <button onClick={confirmCloseTerminalInstance}>Close Terminal</button>
    </div>
  </div>
)}
```

## Auto-Start Behavior

When user switches to Terminal tab:
```javascript
const handleTabChange = (event, newValue) => {
  setCurrentTab(newValue);
  
  // Auto-start terminal if none exist
  if (newValue === 1 && terminalInstances.length === 0 && !terminalSessionId) {
    setTimeout(() => {
      handleStartTerminal();
    }, 200);
  }
  
  // Refit active terminal
  if (newValue === 1 && activeTerminalId) {
    setTimeout(() => {
      // Resize logic...
    }, 150);
  }
};
```

## Resize Handling

Each terminal instance handles resize independently:
```javascript
useEffect(() => {
  if (!activeTerminalId) return;

  const handleResize = () => {
    const fitAddon = fitAddonRefs.current.get(activeTerminalId);
    const term = xtermRefs.current.get(activeTerminalId);
    const terminalEl = terminalRefs.current.get(activeTerminalId);
    const socket = socketRefs.current.get(activeTerminalId);
    
    if (fitAddon && term && terminalEl && socket) {
      const rect = terminalEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        fitAddon.fit();
        const { rows, cols } = term;
        socket.emit('resize', { rows, cols });
      }
    }
  };

  window.addEventListener('resize', handleResize);
  const timer = setTimeout(handleResize, 300);

  return () => {
    window.removeEventListener('resize', handleResize);
    clearTimeout(timer);
  };
}, [activeTerminalId]);
```

## Cleanup on Unmount

```javascript
useEffect(() => {
  return () => {
    terminalInstances.forEach(inst => {
      cleanupTerminalInstance(inst.id);
    });
  };
}, []); // eslint-disable-line react-hooks/exhaustive-deps
```

## Use Cases

### 1. Run Multiple Servers
```bash
# Terminal 1: Frontend dev server
npm start

# Terminal 2: Backend server
cd server && node server.js

# Terminal 3: Database
mongod --dbpath ./data

# Terminal 4: Build watcher
npm run watch

# Terminal 5: Testing
npm test -- --watch
```

### 2. Parallel Build/Test
```bash
# Terminal 1: Build project
npm run build

# Terminal 2: Run tests
npm test

# Terminal 3: Lint code
npm run lint

# Terminal 4: Monitor logs
tail -f app.log
```

### 3. Development Workflow
```bash
# Terminal 1: Git operations
git status
git add .
git commit -m "feature"

# Terminal 2: Package management
npm install axios
npm update

# Terminal 3: File operations
ls -la
cat package.json
grep -r "TODO" ./src
```

## Benefits

1. **Same Container Access** - All terminals see the same file system and processes
2. **Parallel Execution** - Run multiple commands simultaneously
3. **Isolated I/O** - Each terminal has independent input/output
4. **Visual Organization** - Tab UI makes it easy to switch between terminals
5. **Resource Efficient** - Shares container resources (memory, CPU)
6. **User-Friendly** - Close confirmation prevents accidental termination
7. **Scalable** - Max 5 instances prevents resource exhaustion

## Technical Details

### Instance ID Generation
```javascript
const generateInstanceId = () => {
  return `ide_term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};
// Example: "ide_term_1698765432123_k3j2h4g5d"
```

### Socket Connection
```javascript
const socket = io('/terminal', {
  query: { 
    sessionId: "6504a8b2c3d1e2f3a4b5c6d7",  // Session ID (container)
    instanceId: "ide_term_1698765432123_k3j2h4g5d",  // Instance ID (exec)
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."  // Auth token
  }
});
```

### Backend Exec Creation
```javascript
// Server side (automatically handled by socketService.js)
const exec = await container.exec({
  Cmd: ['/bin/bash'],
  AttachStdin: true,
  AttachStdout: true,
  AttachStderr: true,
  Tty: true,
  Env: ['TERM=xterm-256color', 'COLORTERM=truecolor']
});

const stream = await exec.start({
  hijack: true,
  stdin: true,
  Tty: true
});
```

## Testing Checklist

- [ ] Create first terminal (auto-starts on tab switch)
- [ ] Create additional terminals (up to 5)
- [ ] Switch between terminal tabs
- [ ] Run commands in multiple terminals simultaneously
- [ ] Close individual terminal with confirmation
- [ ] Close all terminals at once
- [ ] Verify all terminals use same container (shared filesystem)
- [ ] Test terminal resize on window resize
- [ ] Test terminal resize on tab switch
- [ ] Verify cleanup on IDE close
- [ ] Test max instance limit (5 terminals)
- [ ] Verify socket reconnection handling
- [ ] Test with both admin and student roles

## Comparison with Standalone Terminal Page

| Feature | IDE Multi-Terminal | Standalone Terminal Page |
|---------|-------------------|-------------------------|
| Max Instances | 5 | 5 |
| Same Container | ✅ Yes | ✅ Yes |
| Auto-Start | ✅ On tab switch | ❌ Manual |
| Tab UI | ✅ Compact tabs | ✅ Full tabs |
| Space | Limited (IDE panel) | Full screen |
| Use Case | Quick commands | Extended terminal work |
| File Access | Code editor nearby | Standalone view |
| Context | Integrated in IDE | Dedicated page |

## Future Enhancements

1. **Terminal Names** - Allow custom naming of terminals
2. **Split View** - Show multiple terminals side-by-side
3. **Terminal History** - Save command history per terminal
4. **Color Themes** - Customizable terminal colors
5. **Keybindings** - Keyboard shortcuts for tab switching
6. **Session Persistence** - Reconnect to terminals after IDE reload
7. **Terminal Search** - Search output in terminal history
8. **Copy/Paste** - Enhanced clipboard support

## Conclusion

The IDE multi-terminal implementation provides a powerful, user-friendly way to run multiple terminal sessions within the same Docker container. The architecture is robust, scalable, and maintains clean separation between backend and frontend concerns.
