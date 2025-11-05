# Preview Not Working - Troubleshooting Guide

## Your Current Issue

Based on the logs, the port proxy system is working correctly:
```
[PortProxy] Client connected to cf7b99c1-c87d-46d7-ab9f-05a2e180bb7c port 5173
[PortProxy] VM socket error: connect ECONNREFUSED 192.168.122.80:5173
```

**Translation**: The preview is trying to connect to your VM at `192.168.122.80:5173`, but **connection is refused**.

## Why This Happens

The `ECONNREFUSED` error means one of two things:
1. **No server is running on port 5173 inside the VM**
2. **The server is running but bound to `127.0.0.1` (localhost only) instead of `0.0.0.0` (all interfaces)**

For VM-based development, servers MUST bind to `0.0.0.0` to accept connections from outside the VM.

## Solution 1: Quick Test (Verify Proxy Works)

Run this in your VM terminal to test if the proxy system works:

```bash
cd /workspace
python3 -m http.server 5173 --bind 0.0.0.0
```

Then check the preview tab. If you see a file listing, **the proxy works!** The issue is with how you're starting your dev server.

## Solution 2: Start Your Dev Server Correctly

### For Vite Projects (React/Vue/Svelte)

**Option A**: Use the helper script
```bash
cd /workspace/Dashboard-main/client  # or your project directory
bash /home/devuser/start-dev-server.sh
```

**Option B**: Manual command
```bash
cd /workspace/Dashboard-main/client
npm run dev -- --host 0.0.0.0 --port 5173
```

**Option C**: Fix `vite.config.js` permanently
```javascript
// vite.config.js
export default {
  server: {
    host: '0.0.0.0',  // CRITICAL: Makes server accessible from outside VM
    port: 5173,
    strictPort: true
  }
}
```

Then just run: `npm run dev`

### For Create React App
```bash
HOST=0.0.0.0 PORT=3000 npm start
```

### For Next.js
```bash
npm run dev -- -H 0.0.0.0 -p 3001
```

### For Node.js/Express
```javascript
// server.js
app.listen(3000, '0.0.0.0', () => {
  console.log('Server running on 0.0.0.0:3000');
});
```

## Diagnostic Commands

### Check if server is running in VM
```bash
# Check specific port
ss -tulpn | grep :5173

# Check all listening ports
ss -tulpn

# Check running Node processes
ps aux | grep node
```

### Check port mapping
The IDE Preview tab should show: `Port 5173 → localhost:50000`

### Test from host machine
```bash
# On your laptop (not in VM)
curl http://localhost:50000
```

## Port Mapping Reference

| VM Port | Host Port | Typical Use |
|---------|-----------|-------------|
| 5173    | 50000     | Vite dev server |
| 3000    | 50001     | React/Node apps |
| 3001    | 50002     | Next.js dev |
| 8000    | 50003     | Django/Flask |
| 8080    | 50004     | Alternative port |
| 4200    | 50005     | Angular dev |
| 5000    | 50006     | Flask default |

## Common Mistakes

### ❌ Wrong: Binding to localhost only
```bash
npm run dev  # Often defaults to 127.0.0.1
```

### ✅ Right: Binding to all interfaces
```bash
npm run dev -- --host 0.0.0.0 --port 5173
```

### ❌ Wrong: Config without host
```javascript
// vite.config.js
export default {
  server: {
    port: 5173
  }
}
```

### ✅ Right: Config with host
```javascript
// vite.config.js
export default {
  server: {
    host: '0.0.0.0',  // THIS IS CRITICAL
    port: 5173
  }
}
```

## Understanding the Architecture

```
┌─────────────────────┐
│   Your Browser      │
│   (IDE Preview)     │
└──────────┬──────────┘
           │
           │ http://localhost:50000
           ▼
┌─────────────────────┐
│   Host Machine      │
│   Port Proxy        │
│   50000 → VM:5173   │
└──────────┬──────────┘
           │
           │ Forward to VM
           ▼
┌─────────────────────┐
│   VM (192.168...)   │
│   Dev Server        │
│   0.0.0.0:5173 ✓    │ Accessible from outside
│   127.0.0.1:5173 ✗  │ NOT accessible from outside
└─────────────────────┘
```

## Still Not Working?

### Use the diagnostic endpoint
In your browser (while logged in), visit:
```
http://localhost:5000/api/ide/[SESSION_ID]/diagnostic/ports
```

Replace `[SESSION_ID]` with your terminal session ID from the IDE URL.

This will show:
- Which ports are listening inside the VM
- Active processes
- Port proxy mappings
- Helpful tips

### Enable verbose logging
In your VM terminal:
```bash
# For Vite
DEBUG=vite:* npm run dev -- --host 0.0.0.0

# For Node/Express
DEBUG=* node server.js
```

## Quick Reference Card

**Copy this to your VM** (`~/cheatsheet.txt`):

```
APEX VM Dev Server Quick Start
================================

1. For Vite/React:
   npm run dev -- --host 0.0.0.0 --port 5173

2. For CRA:
   HOST=0.0.0.0 PORT=3000 npm start

3. For Next.js:
   npm run dev -- -H 0.0.0.0 -p 3001

4. Test proxy works:
   python3 -m http.server 5173 --bind 0.0.0.0

5. Check if server is running:
   ss -tulpn | grep :5173

REMEMBER: Always use --host 0.0.0.0 or host: '0.0.0.0'
```

## Need More Help?

1. Check if the VM is running: Terminal should be connected
2. Check if files are in VM: `ls -la /workspace`
3. Check if dependencies installed: `ls node_modules`
4. Run the test server command to verify proxy works
5. Check server logs for binding address


