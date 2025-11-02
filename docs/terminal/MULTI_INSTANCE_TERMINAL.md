# Multi-Instance Terminal Feature

## Overview
The APEX platform now supports multiple independent terminal instances within a single Docker container. Users can create up to 5 concurrent terminal sessions, each running in its own shell process, enabling parallel command execution and improved workflow efficiency.

## ✨ Features

### 🔹 Multiple Terminal Instances
- Create up to **5 independent terminal instances** per session
- Each instance runs in its own bash shell process
- Independent command history and state per instance
- Real-time status indicators (connecting/connected)

### 🔹 Tab-Based Interface
- Clean, intuitive tab interface for managing multiple terminals
- Click tabs to switch between instances
- Visual status badges showing connection state
- Easy identification with numbered labels

### 🔹 Instance Management
- **New Terminal Button**: Create additional instances with one click
- **Close Confirmation**: Prompts before closing to prevent accidental termination
- **Individual Close**: Close specific instances without affecting others
- **Terminate All**: Single button to close all terminals and end session

### 🔹 Resource Management
- Automatic cleanup on disconnect
- Session persists until all instances are closed
- Proper stream management to prevent memory leaks
- Instance limit enforcement (MAX: 5)

## 🏗️ Architecture

### Backend Components

#### 1. Database Model (`TerminalSession.js`)
```javascript
instances: [{
  instanceId: String,    // Unique identifier
  socketId: String,      // Socket connection ID
  status: String,        // 'active' | 'closed'
  createdAt: Date,
  lastActivity: Date,
  closedAt: Date
}]
```

**Methods:**
- `addInstance(instanceId, socketId)` - Register new instance
- `updateInstanceActivity(instanceId)` - Update last activity timestamp
- `closeInstance(instanceId)` - Mark instance as closed
- `getActiveInstancesCount()` - Get active instance count

#### 2. Docker Service (`dockerService.js`)
**New Methods:**
- `createTerminalInstance(containerId)` - Creates exec instance with /bin/bash
- `startTerminalInstance(exec)` - Starts exec and returns stream
- `inspectExecInstance(execId)` - Gets process info (PID, status)
- `getDockerClient()` - Returns Docker client for direct operations

#### 3. Socket Service (`socketService.js`)
**Key Changes:**
- Map structure changed from `sessionId` → `instanceId` keying
- `MAX_INSTANCES_PER_SESSION = 5` limit enforced
- Instance-specific event handlers
- Auto-terminate session when last instance closes

**Socket Events:**
- `connect` - Connection established
- `connected` - Instance ready (with instanceId, sessionId)
- `output` - Terminal output data
- `terminal-input` - User input to terminal
- `resize` - Terminal resize request
- `close-instance` - Explicit close request (with callback)
- `disconnect` - Socket disconnection
- `error` - Error occurred
- `terminated` - Instance terminated

### Frontend Components

#### Terminal.js Updates
**State Management:**
```javascript
terminalInstances: [{
  id: String,
  status: 'connecting' | 'connected',
  label: String  // e.g., "Terminal 1"
}]
activeTerminalId: String
```

**Key Functions:**
- `initTerminalInstance(instanceId, sessionId)` - Initialize XTerm and socket
- `createNewTerminal()` - Create new terminal instance
- `requestCloseTerminal(instanceId)` - Show close confirmation
- `confirmCloseTerminal()` - Execute close after confirmation
- `cleanupInstanceResources(instanceId)` - Cleanup specific instance

**UI Components:**
1. **Terminal Tabs** - Tab bar with status badges and close buttons
2. **Terminal Views** - XTerm containers for each instance
3. **Close Confirmation Modal** - Confirmation dialog before closing
4. **New Terminal Button** - Shows count (e.g., "New Terminal (2/5)")

## 🚀 Usage

### Starting a Terminal Session
1. Click **"Launch Terminal"** button
2. First terminal instance is created automatically
3. Docker container starts with development environment

### Creating Additional Terminals
1. Click **"New Terminal (X/5)"** button
2. New tab appears with "connecting" status
3. Terminal initializes and status changes to "connected"
4. Can create up to 5 instances total

### Switching Between Terminals
- Click on any terminal tab to switch view
- Active terminal has black background
- Inactive terminals have gray background

### Closing a Terminal
1. Click the **X** button on terminal tab
2. Confirmation modal appears
3. Click **"Close Terminal"** to confirm or **"Cancel"** to abort
4. Instance is cleaned up and removed from list

### Terminating All Terminals
1. Click **"Terminate All"** button
2. All instances are closed simultaneously
3. Docker container is terminated
4. Session ends

## 🔧 Technical Details

### Connection Flow
```
Client Request
    ↓
Socket Connect (with instanceId, sessionId)
    ↓
Auth Verification
    ↓
Instance Limit Check
    ↓
Create Exec Instance in Container
    ↓
Start Exec Stream
    ↓
Register in Database
    ↓
Connected Event (instanceId confirmed)
```

### Input/Output Flow
```
User Types → Local Echo → Buffer
    ↓ (on Enter)
Socket Emit 'terminal-input' → Server
    ↓
Write to Exec Stream
    ↓
Container Process Executes
    ↓
Output from Stream → Socket Emit 'output'
    ↓
XTerm Write → Display to User
```

### Cleanup Flow
```
User Closes Tab / Disconnect Event
    ↓
Emit 'close-instance' (if explicit close)
    ↓
Server Cleanup:
  - Remove stream listeners
  - End stream
  - Remove from activeInstances Map
  - Mark instance as closed in DB
    ↓
Client Cleanup:
  - Dispose XTerm instance
  - Disconnect socket
  - Remove from terminalInstances array
  - Update active terminal if needed
```

## 🛡️ Safety Features

### Instance Limit
- Hard limit of 5 instances per session
- Server-side enforcement
- Client shows count in UI
- "New Terminal" button disabled at limit

### Close Confirmation
- Modal dialog before closing terminal
- Prevents accidental closure
- Warns about process termination
- Can be cancelled

### Automatic Cleanup
- Disconnect handler ensures cleanup
- Session auto-terminates when last instance closes
- No orphaned resources
- Database consistency maintained

### Error Handling
- Connection errors display in terminal
- Socket errors trigger cleanup
- Setup errors cleanup partial resources
- Resize errors don't disconnect

## 📊 Configuration

### Constants (socketService.js)
```javascript
MAX_INSTANCES_PER_SESSION = 5
```

### Constants (Terminal.js)
```javascript
MAX_INSTANCES = 5
```

### Socket Query Parameters
```javascript
{
  token: String,        // JWT auth token
  sessionId: String,    // Terminal session ID
  instanceId: String    // Unique instance ID
}
```

## 🧪 Testing Checklist

- [x] Create first instance on session start
- [ ] Create second instance with "New Terminal" button
- [ ] Verify both instances have independent shells
- [ ] Switch between tabs and verify input goes to correct terminal
- [ ] Test max instances limit (6th should fail)
- [ ] Close one instance, verify others remain active
- [ ] Test close confirmation (Cancel)
- [ ] Test close confirmation (Confirm)
- [ ] Close all instances, verify session terminates
- [ ] Test resize on individual instances
- [ ] Test disconnect/reconnect scenarios
- [ ] Verify database instance tracking
- [ ] Check for memory leaks with repeated create/close
- [ ] Test error handling (network interruption)
- [ ] Verify cleanup on browser tab close

## 🐛 Debugging

### Client Logs
```javascript
[Client] Instance ${instanceId} socket connected
[Client Output] Instance ${instanceId} received ${length} chars
[Client Input] Instance ${instanceId} Enter pressed
[Client Cleanup] Cleaning up instance ${instanceId}
```

### Server Logs
```javascript
[Terminal Connection] Socket ${socketId} connected for session ${sessionId}, instance ${instanceId}
[Terminal] Instance ${instanceId} exec instance created
[Terminal] Instance ${instanceId} stream started
[Terminal Disconnect] Socket ${socketId} disconnected. Instance: ${instanceId}
```

### Useful Browser Console Commands
```javascript
// View active instances
terminalInstances

// View instance refs
terminalRefs.current
socketRefs.current
xtermRefs.current

// Check session state
sessionId
isActive
```

## 🔮 Future Enhancements

1. **Instance Naming**: Allow custom names for terminals
2. **Persistent History**: Save command history across reconnects
3. **Split View**: Display multiple terminals side-by-side
4. **Terminal Sharing**: Allow multiple users to share instances
5. **Process Management**: Show running processes per instance
6. **Resource Monitoring**: CPU/Memory usage per terminal
7. **Keyboard Shortcuts**: Quick switching with Ctrl+1, Ctrl+2, etc.
8. **Drag-and-Drop**: Reorder terminal tabs
9. **Terminal Themes**: Customizable color schemes per instance
10. **Auto-reconnect**: Reconnect to instances after network interruption

## 📝 Notes

- Each instance runs `/bin/bash` in the same container
- All instances share the same filesystem (project directory)
- Environment variables are inherited from container
- Working directory is /workspace for all instances
- Instance IDs are client-generated UUIDs
- Session remains active until all instances close
- Resize events are instance-specific (exec resize API)

## 🤝 Contributing

When modifying this feature:

1. **Backend Changes**: Update `socketService.js`, `dockerService.js`, or `TerminalSession.js`
2. **Frontend Changes**: Update `Terminal.js` component
3. **Testing**: Verify all instances work independently
4. **Logging**: Maintain consistent log format with instanceId
5. **Cleanup**: Ensure all resources are properly disposed
6. **Documentation**: Update this README with new features

## 📄 Related Files

### Server
- `/server/models/TerminalSession.js` - Database schema
- `/server/services/dockerService.js` - Docker operations
- `/server/services/socketService.js` - WebSocket handling

### Client
- `/client/src/components/terminal/Terminal.js` - Main component
- `/client/src/redux/actions/terminalActions.js` - Redux actions
- `/client/src/redux/reducers/terminalReducer.js` - Redux state

### Documentation
- `/MULTI_INSTANCE_BACKEND.md` - Backend implementation details
- `/MULTI_INSTANCE_TERMINAL.md` - This file

---

**Feature Status**: ✅ Implemented (Backend + Frontend)
**Branch**: `adv-feat`
**Last Updated**: October 31, 2025
