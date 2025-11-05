# VM Development Server Guide

## Problem
When running development servers inside a VM, they need to bind to `0.0.0.0` (all network interfaces) instead of `127.0.0.1` (localhost only) to be accessible from the host machine.

## Port Mapping
The system automatically sets up port proxies:
- VM port `5173` → Host port `50000` (Vite)
- VM port `3000` → Host port `50001` (React/Node)
- VM port `3001` → Host port `50002` (Next.js dev)
- VM port `8000` → Host port `50003` (Django/Flask)
- VM port `8080` → Host port `50004` (Alternative)
- VM port `4200` → Host port `50005` (Angular)
- VM port `5000` → Host port `50006` (Flask)

## Starting Dev Servers

### Vite (React/Vue/Svelte)
```bash
npm run dev -- --host 0.0.0.0 --port 5173
# OR
vite --host 0.0.0.0 --port 5173
```

**Vite Config** (`vite.config.js`):
```javascript
export default {
  server: {
    host: '0.0.0.0',
    port: 5173
  }
}
```

### Create React App
```bash
HOST=0.0.0.0 PORT=3000 npm start
```

### Next.js
```bash
npm run dev -- -H 0.0.0.0 -p 3001
```

**Next.js Config** (`next.config.js`):
```javascript
module.exports = {
  server: {
    host: '0.0.0.0',
    port: 3001
  }
}
```

### Node.js/Express
```javascript
const express = require('express');
const app = express();

// Listen on all interfaces
app.listen(3000, '0.0.0.0', () => {
  console.log('Server running on 0.0.0.0:3000');
});
```

### Python Flask
```python
app.run(host='0.0.0.0', port=5000)
```

### Python Django
```bash
python manage.py runserver 0.0.0.0:8000
```

### Angular
```bash
ng serve --host 0.0.0.0 --port 4200
```

## Troubleshooting

### Check if server is running
```bash
# Inside VM terminal
ss -tulpn | grep :5173
# OR
netstat -tulpn | grep :5173
```

### Check if server is accessible from host
```bash
# On your host machine
curl http://localhost:50000
```

### Verify port proxy is active
The IDE should show: "Port 5173 → localhost:50000"

### Common Issues

1. **ECONNREFUSED**: Server not running or wrong port
2. **Empty response**: Server binding to 127.0.0.1 instead of 0.0.0.0
3. **CORS errors**: Add CORS headers for development

## Quick Test Server

To quickly test if the proxy works, run this in VM terminal:

```bash
# Simple Python HTTP server
cd /workspace
python3 -m http.server 5173 --bind 0.0.0.0
```

Then try accessing `http://localhost:50000` in the preview. If it works, the proxy is fine and the issue is with your dev server configuration.


