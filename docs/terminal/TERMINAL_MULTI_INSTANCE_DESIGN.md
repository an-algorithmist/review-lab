# Multiple Terminal Instances Design

## Overview
Allow users to open multiple terminal tabs connecting to the same Docker container, with independent shells and state.

## Architecture Changes

### 1. Database Schema Update (TerminalSession Model)
```javascript
// Add new field to track multiple terminal instances
{
  project: ObjectId,
  containerId: String,
  status: String,
  userRole: String,
  admin/student: ObjectId,
  instances: [{
    instanceId: String,        // Unique ID for this terminal instance
    socketId: String,          // Current socket connection
    shellPid: Number,          // Process ID of the shell in container
    createdAt: Date,
    lastActivity: Date,
    status: String             // 'active', 'disconnected', 'closed'
  }]
}
```

### 2. Backend Changes

#### A. Socket Service (`socketService.js`)
```javascript
// Change activeSessions structure
// OLD: sessionId → { socket, stream, container }
// NEW: instanceId → { socket, stream, container, sessionId }

const activeSessions = new Map(); // Now keyed by instanceId instead

// Connection handler should accept instanceId
terminal.on("connection", async (socket) => {
  const sessionId = socket.handshake.query.sessionId;
  const instanceId = socket.handshake.query.instanceId || uuidv4(); // Generate if not provided
  
  console.log(`New terminal instance ${instanceId} for session ${sessionId}`);
  
  // Multiple instances can now attach to same sessionId
  await setupTerminalSession(socket, sessionId, instanceId);
});

// Setup function creates new exec instance in container
const setupTerminalSession = async (socket, sessionId, instanceId) => {
  const container = await dockerService.getContainer(sessionId);
  
  // Create a NEW exec instance (new shell) in the same container
  const exec = await container.exec({
    Cmd: ['/bin/bash'],
    AttachStdin: true,
    AttachStdout: true,
    AttachStderr: true,
    Tty: true
  });
  
  const stream = await exec.start({
    hijack: true,
    stdin: true,
    Tty: true
  });
  
  // Store with instanceId as key
  activeSessions.set(instanceId, {
    socket,
    stream,
    container,
    sessionId,
    instanceId,
    shellPid: exec.pid
  });
  
  // Update DB with new instance
  await TerminalSession.findByIdAndUpdate(sessionId, {
    $push: {
      instances: {
        instanceId,
        socketId: socket.id,
        shellPid: exec.pid,
        createdAt: new Date(),
        status: 'active'
      }
    }
  });
};
```

#### B. Docker Service (`dockerService.js`)
```javascript
// Add method to create exec instance
const createTerminalInstance = async (containerId) => {
  const container = docker.getContainer(containerId);
  
  const exec = await container.exec({
    Cmd: ['/bin/bash'],
    AttachStdin: true,
    AttachStdout: true,
    AttachStderr: true,
    Tty: true,
    Env: ['TERM=xterm-256color']
  });
  
  return exec;
};

// Add method to terminate specific instance
const terminateInstance = async (sessionId, instanceId) => {
  const session = await TerminalSession.findById(sessionId);
  const instance = session.instances.find(i => i.instanceId === instanceId);
  
  if (instance && instance.shellPid) {
    const container = docker.getContainer(session.containerId);
    // Kill the specific shell process
    const killExec = await container.exec({
      Cmd: ['kill', '-9', instance.shellPid.toString()]
    });
    await killExec.start();
  }
  
  // Update DB
  await TerminalSession.findByIdAndUpdate(sessionId, {
    $set: {
      'instances.$[elem].status': 'closed',
      'instances.$[elem].closedAt': new Date()
    }
  }, {
    arrayFilters: [{ 'elem.instanceId': instanceId }]
  });
};
```

### 3. Frontend Changes

#### A. EnhancedCodeEditor Component
```javascript
const EnhancedCodeEditor = ({ projectId, onClose, userRole }) => {
  // Change to array of terminal instances
  const [terminalInstances, setTerminalInstances] = useState([
    { id: uuidv4(), name: 'Terminal 1', active: true }
  ]);
  const [activeTerminalId, setActiveTerminalId] = useState(terminalInstances[0].id);
  
  // Store refs for multiple terminals
  const terminalRefs = useRef(new Map());
  const xtermRefs = useRef(new Map());
  const socketRefs = useRef(new Map());
  
  // Create new terminal instance
  const createNewTerminal = () => {
    const newId = uuidv4();
    const newTerminal = {
      id: newId,
      name: `Terminal ${terminalInstances.length + 1}`,
      active: true
    };
    
    setTerminalInstances([...terminalInstances, newTerminal]);
    setActiveTerminalId(newId);
    
    // Initialize the new terminal after state update
    setTimeout(() => initializeTerminal(newId), 100);
  };
  
  // Close terminal with confirmation
  const closeTerminal = (terminalId) => {
    // Show confirmation dialog
    setTerminalToClose(terminalId);
    setShowTerminalCloseConfirm(true);
  };
  
  const confirmCloseTerminal = async () => {
    const terminalId = terminalToClose;
    
    // Cleanup socket and XTerm for this instance
    const socket = socketRefs.current.get(terminalId);
    const xterm = xtermRefs.current.get(terminalId);
    
    if (socket) {
      socket.emit('close-instance', { instanceId: terminalId });
      socket.disconnect();
      socketRefs.current.delete(terminalId);
    }
    
    if (xterm) {
      xterm.dispose();
      xtermRefs.current.delete(terminalId);
    }
    
    // Remove from state
    const remaining = terminalInstances.filter(t => t.id !== terminalId);
    setTerminalInstances(remaining);
    
    // Set active to first remaining terminal
    if (remaining.length > 0) {
      setActiveTerminalId(remaining[0].id);
    }
    
    setShowTerminalCloseConfirm(false);
  };
  
  // Modified initializeTerminal to accept instanceId
  const initializeTerminal = async (instanceId) => {
    // Create XTerm instance for this terminal
    const xterm = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      theme: { background: '#1e1e1e' }
    });
    
    const fitAddon = new FitAddon();
    xterm.loadAddon(fitAddon);
    
    // Mount to specific container
    const container = terminalRefs.current.get(instanceId);
    xterm.open(container);
    fitAddon.fit();
    
    xtermRefs.current.set(instanceId, xterm);
    
    // Create socket connection with instanceId
    const token = localStorage.getItem('token');
    const socket = io(`${SERVER_URL}/terminal`, {
      query: {
        token,
        sessionId: terminalSessionId,
        instanceId: instanceId  // Pass the instance ID
      }
    });
    
    socketRefs.current.set(instanceId, socket);
    
    // Socket event handlers...
    socket.on('connected', () => {
      xterm.writeln('Terminal instance connected!');
    });
    
    // ... rest of socket handlers
  };
  
  return (
    <Box>
      {/* Terminal Tab Section */}
      {currentTab === 1 && (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Terminal Tabs Header */}
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            backgroundColor: 'rgba(0,0,0,0.3)',
            padding: '4px 8px',
            gap: 1
          }}>
            {/* Terminal Instance Tabs */}
            {terminalInstances.map(terminal => (
              <Box
                key={terminal.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '6px 12px',
                  backgroundColor: terminal.id === activeTerminalId 
                    ? 'rgba(102, 126, 234, 0.2)' 
                    : 'transparent',
                  borderRadius: '6px 6px 0 0',
                  cursor: 'pointer',
                  border: terminal.id === activeTerminalId 
                    ? '1px solid rgba(102, 126, 234, 0.5)' 
                    : '1px solid transparent',
                  borderBottom: 'none',
                  '&:hover': {
                    backgroundColor: 'rgba(102, 126, 234, 0.1)'
                  }
                }}
                onClick={() => setActiveTerminalId(terminal.id)}
              >
                <Terminal size={16} style={{ marginRight: 8 }} />
                <Typography variant="body2">{terminal.name}</Typography>
                {terminalInstances.length > 1 && (
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTerminal(terminal.id);
                    }}
                    sx={{ ml: 1, p: 0.5 }}
                  >
                    <X size={14} />
                  </IconButton>
                )}
              </Box>
            ))}
            
            {/* New Terminal Button */}
            <IconButton
              size="small"
              onClick={createNewTerminal}
              sx={{
                ml: 'auto',
                color: '#667eea',
                '&:hover': {
                  backgroundColor: 'rgba(102, 126, 234, 0.1)'
                }
              }}
              title="New Terminal"
            >
              <Plus size={18} />
            </IconButton>
          </Box>
          
          {/* Terminal Instances */}
          {terminalInstances.map(terminal => (
            <Box
              key={terminal.id}
              ref={(el) => terminalRefs.current.set(terminal.id, el)}
              sx={{
                flex: 1,
                display: terminal.id === activeTerminalId ? 'block' : 'none',
                backgroundColor: '#1e1e1e'
              }}
            />
          ))}
        </Box>
      )}
      
      {/* Close Terminal Confirmation Dialog */}
      {showTerminalCloseConfirm && (
        <Dialog open={showTerminalCloseConfirm} onClose={() => setShowTerminalCloseConfirm(false)}>
          <DialogTitle>Close Terminal?</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to close this terminal instance? 
              Any running processes will be terminated.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowTerminalCloseConfirm(false)}>Cancel</Button>
            <Button onClick={confirmCloseTerminal} color="error" variant="contained">
              Close Terminal
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
};
```

### 4. Key Benefits

1. **Multiple Independent Shells**: Each terminal instance runs its own shell process
2. **Same Container**: All instances share the same filesystem and running processes
3. **Isolated Sessions**: Different working directories, environment variables per instance
4. **Efficient**: No need to create new containers
5. **Clean Cleanup**: Each instance can be closed independently

### 5. Implementation Steps

1. Update `TerminalSession` model to include `instances` array
2. Modify `socketService.js` to use `instanceId` as Map key
3. Update `dockerService.js` with `createTerminalInstance` method
4. Add frontend UI for terminal tabs with + button
5. Implement close confirmation dialog
6. Add socket event `close-instance` handler

### 6. Example User Flow

```
1. User opens IDE → First terminal instance auto-created
2. User clicks "+" button → New terminal instance created in same container
3. User has Terminal 1 (running `npm start`) and Terminal 2 (running `git status`)
4. User closes Terminal 2 → Confirmation dialog appears
5. User confirms → Terminal 2 closed, Terminal 1 continues running
6. User opens Terminal 3 → New instance created
```

## Security Considerations

- Limit max number of terminal instances per session (e.g., 5)
- Track resource usage per instance
- Implement timeout for inactive instances
- Proper cleanup on container termination
