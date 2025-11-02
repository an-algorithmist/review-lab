# Multi-Instance Terminal Backend Implementation

## Overview
Backend implementation for supporting multiple terminal instances within the same Docker container. Each instance runs as an independent shell process using Docker's exec API.

## Architecture Changes

### 1. Database Layer (`TerminalSession.js`)
**New Schema Structure:**
```javascript
instances: [{
  instanceId: String (UUID),
  socketId: String,
  status: 'active' | 'closed',
  createdAt: Date,
  lastActivity: Date,
  closedAt: Date
}]
```

**New Methods:**
- `addInstance(instanceId, socketId)` - Registers new terminal instance
- `updateInstanceActivity(instanceId)` - Updates last activity timestamp
- `closeInstance(instanceId)` - Marks instance as closed
- `getActiveInstancesCount()` - Returns count of active instances

### 2. Docker Service (`dockerService.js`)
**New Methods:**

#### `createTerminalInstance(containerId)`
Creates a new exec instance in the running container with:
- Interactive TTY shell (`/bin/bash`)
- Attached stdin/stdout/stderr
- Returns exec instance object

#### `startTerminalInstance(exec)`
Starts the exec instance and returns the hijacked stream for bidirectional communication.

#### `inspectExecInstance(execId)`
Gets process information:
- Running status
- Exit code
- Process ID (PID)

#### `getDockerClient()`
Returns the Docker client instance for direct access when needed (e.g., resize operations).

### 3. Socket Service (`socketService.js`)
**Major Refactoring:**

#### Map Structure Change
- **Before:** `activeSessions` Map (sessionId → session data)
- **After:** `activeInstances` Map (instanceId → instance data)

#### Instance Data Structure
```javascript
{
  socket: Socket,
  sessionId: String,
  containerId: String,
  execId: String,
  stream: Duplex,
  setupInProgress: Boolean
}
```

#### Connection Handler Updates
1. **Instance ID Handling:**
   - Accepts `instanceId` from query parameters
   - Generates new UUID if not provided
   
2. **Instance Limit Check:**
   - Enforces `MAX_INSTANCES_PER_SESSION = 5`
   - Returns error code `MAX_INSTANCES_REACHED`

3. **Authorization:**
   - Verifies session ownership (admin or student)
   - Checks session status is 'active'

#### New Socket Events

**Disconnect Handler:**
- Cleans up specific instance resources
- Updates instance status in database
- Auto-terminates session when last instance closes

**close-instance Event:**
- Explicit close request from client
- Includes callback for confirmation
- Updates database and cleans up resources

#### Setup Function Refactor
**Before:** `setupTerminalSession(socket, sessionId, setupInstanceId)`
- Attached to main container process
- Single stream per session

**After:** `setupTerminalInstance(socket, session, instanceId)`
- Creates exec instance in container
- Independent stream per instance
- Registers instance in database

### 4. Resource Cleanup
**Enhanced `cleanupInstanceResources(instanceId, reason)`:**
- Removes all stream listeners (data, end, error)
- Ends stream gracefully
- Removes instance from activeInstances Map
- Logs cleanup reason for debugging

## Socket Communication Flow

### Creating New Instance
```
Client                          Server
  |                               |
  |----(instanceId, sessionId)--->|
  |                               |
  |                         Check auth
  |                         Check limits
  |                    Create exec instance
  |                    Start exec stream
  |                    Register in DB
  |                               |
  |<----('connected' event)-------|
  |     { instanceId, sessionId } |
```

### Terminal I/O
```
Client                          Server
  |                               |
  |----('terminal-input', data)-->|
  |                         Write to stream
  |                               |
  |<---('output', chunk)----------|
  |                    Read from stream
```

### Closing Instance
```
Client                          Server
  |                               |
  |----('close-instance')-------->|
  |                         Cleanup resources
  |                         Update DB
  |                         Check remaining instances
  |<----(callback: success)------|
  |                               |
  |----('disconnect')------------>|
  |                         Final cleanup
```

## Error Handling

### Connection Errors
- Session not found → Disconnect with error
- Session inactive → Disconnect with error
- Unauthorized user → Disconnect with error
- Max instances reached → Disconnect with `MAX_INSTANCES_REACHED` code

### Runtime Errors
- Stream end → Auto-cleanup, emit 'terminated'
- Stream error → Auto-cleanup, emit 'error'
- Setup error → Cleanup partial resources, disconnect

### Resize Errors
- Uses `docker.getExec(execId).resize()` for exec instances
- Catches and emits error without disconnecting

## Database Consistency

### Instance Lifecycle
1. **Creation:** Added to `instances` array with status='active'
2. **Activity:** `lastActivity` updated periodically
3. **Close:** Status changed to 'closed', `closedAt` set
4. **Session Termination:** When `getActiveInstancesCount() === 0`

### Cleanup Guarantees
- Disconnect handler always calls `closeInstance()`
- Database updated even if stream already cleaned
- Session marked terminated only after last instance closes

## Configuration

### Constants
```javascript
MAX_INSTANCES_PER_SESSION = 5
```

### Environment Variables
- `DOCKER_SOCKET` - Docker socket path
- `DOCKER_HOST` - Docker host URL (TCP)

## Testing Checklist
- [ ] Create first instance in new session
- [ ] Create second instance in same session
- [ ] Verify independent shells (different PIDs)
- [ ] Test max instances limit (6th should fail)
- [ ] Close one instance, verify others remain
- [ ] Close all instances, verify session termination
- [ ] Test resize on individual instances
- [ ] Test stream error handling
- [ ] Verify database consistency after operations

## Next Steps
1. Frontend UI implementation in `EnhancedCodeEditor.js`
2. Terminal tabs with "+" button
3. Close confirmation dialog
4. End-to-end testing with real containers

## Migration Notes
- Existing single-terminal sessions still work
- instanceId auto-generated if not provided
- Backend maintains backward compatibility
- Old `activeSessions` Map replaced with `activeInstances`
