# IDE Preview - Quick Start Guide

## 🚀 Quick Start in 30 Seconds

### For Vite Projects

```bash
# 1. Open Terminal in IDE
npm create vite@latest my-app
cd my-app && npm install
npm run dev -- --host 0.0.0.0

# 2. Go to Preview tab
# 3. Select "Vite (5173)" from dropdown
# 4. Click "Detect Ports" button (refresh icon)
# 5. Your app loads! 🎉
```

### For React (Create React App)

```bash
# 1. Terminal
HOST=0.0.0.0 npm start

# 2. Preview tab → Select "React/Next (3000)" → Detect Ports
```

### For Angular

```bash
# 1. Terminal
ng serve --host 0.0.0.0

# 2. Preview tab → Select "Angular (4200)" → Detect Ports
```

### For Vue CLI

```bash
# 1. Terminal
npm run serve -- --host 0.0.0.0

# 2. Preview tab → Select "React/Next (3000)" → Detect Ports
```

## 📋 Available Ports

| Port | Framework | Command Example |
|------|-----------|----------------|
| 5173 | Vite | `npm run dev -- --host 0.0.0.0` |
| 5174 | Vite Alt | `vite --host 0.0.0.0 --port 5174` |
| 3000 | React/Next.js | `HOST=0.0.0.0 npm start` |
| 3001 | Express API | `node server.js` (listen on 0.0.0.0) |
| 4200 | Angular | `ng serve --host 0.0.0.0` |
| 5000 | Flask | `flask run --host 0.0.0.0` |
| 8000 | Django | `python manage.py runserver 0.0.0.0:8000` |
| 8080 | Spring Boot | `./mvnw spring-boot:run` |
| 8081 | Alt Server | Any custom server |
| 9000 | Other | Any custom server |

## 🔧 Essential Setup

### ⚠️ Important: Listen on 0.0.0.0

**Why?** Docker containers need servers to listen on all interfaces, not just `localhost`.

```bash
# ❌ WRONG - Won't work in containers
npm run dev
npm start

# ✅ CORRECT - Works in containers
npm run dev -- --host 0.0.0.0
HOST=0.0.0.0 npm start
ng serve --host 0.0.0.0
```

### Permanent Configuration

**Vite** - Create/update `vite.config.js`:

```javascript
export default {
  server: {
    host: '0.0.0.0',
    port: 5173,
  }
}
```

**React** - Update `package.json`:

```json
{
  "scripts": {
    "start": "HOST=0.0.0.0 react-scripts start"
  }
}
```

**Angular** - Update `angular.json`:

```json
{
  "serve": {
    "options": {
      "host": "0.0.0.0"
    }
  }
}
```

**Vue** - Create/update `vue.config.js`:

```javascript
module.exports = {
  devServer: {
    host: '0.0.0.0'
  }
}
```

## 🎯 Preview Tab Features

### Port Selector Dropdown

Select the port your server is running on:

```
[Vite (5173) ▼]  <- Select your framework's default port
```

### URL Input Field

- **Auto-filled** with port mapping
- **Editable** for custom URLs
- **Example**: `http://localhost:52341` (mapped from container port 5173)

### Action Buttons

1. **Detect Ports** (🔄 with green tint)
   - Fetches container→host port mappings
   - Click after starting your server
   - Auto-updates URL

2. **Refresh** (🔄)
   - Reloads the preview iframe
   - Use after making code changes

3. **Open External** (🔗)
   - Opens preview in new browser tab
   - Better for debugging with DevTools

## 🐛 Troubleshooting

### Problem: "No Preview Available"

**Solutions:**

1. ✅ Start your dev server in Terminal tab
2. ✅ Wait for "ready" message in terminal
3. ✅ Switch to Preview tab
4. ✅ Select correct port from dropdown
5. ✅ Click "Detect Ports" button

### Problem: "Connection Refused"

**Cause:** Server not listening on `0.0.0.0`

**Fix:**

```bash
# Add --host 0.0.0.0 to your command
npm run dev -- --host 0.0.0.0
```

### Problem: "Port mapping not found"

**Cause:** Old container without port mappings

**Fix:**

1. Close all terminals
2. Terminate session
3. Start new terminal
4. Container recreates with port mappings

### Problem: Blank iframe

**Causes & Fixes:**

1. **Server not started**: Start your dev server
2. **Wrong port**: Select correct port from dropdown
3. **Server crashed**: Check terminal for errors
4. **Network issue**: Click refresh button

## 📊 How It Works

```
┌─────────────┐
│ You start   │  npm run dev -- --host 0.0.0.0
│ server      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Vite starts │  Server listens on 0.0.0.0:5173
│ on port     │  inside Docker container
│ 5173        │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Docker maps │  Container 5173 → Host 52341
│ port to     │  (random available port)
│ host        │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ You click   │  Frontend calls API:
│ "Detect     │  GET /api/.../ports
│ Ports"      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Backend     │  Returns: {"5173": "52341"}
│ inspects    │
│ Docker      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Frontend    │  Builds URL:
│ builds URL  │  http://localhost:52341
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Iframe      │  Your app displays!
│ loads       │
└─────────────┘
```

## 🔐 Security

The preview iframe has these restrictions:

- ✅ Can run JavaScript
- ✅ Can submit forms
- ✅ Can show modals
- ❌ Cannot navigate parent window
- ❌ Cannot download files automatically
- ❌ Cannot access top-level navigation

## 💡 Pro Tips

### Multiple Servers

Run frontend + backend simultaneously:

```bash
# Terminal 1
npm run dev -- --host 0.0.0.0  # Frontend on 5173

# Terminal 2
node server.js  # Backend on 3001

# Preview Tab: Switch between ports to view each
```

### Custom Port

If your server uses a custom port:

```bash
# Start server on port 12345
python -m http.server 12345

# In Preview tab: Manually edit URL field
http://localhost:12345
```

### Hot Module Replacement (HMR)

Vite/React HMR works automatically:

1. Edit your code in Editor
2. Save the file
3. Preview updates instantly (no refresh needed!)

### Debugging

Best practice:

1. Develop in IDE Preview (quick iteration)
2. Debug in external browser (full DevTools)
3. Click "Open External" button when needed

## 📚 Common Workflows

### Starting a New Vite Project

```bash
# 1. Create project
npm create vite@latest my-app
cd my-app
npm install

# 2. Update vite.config.js
echo 'export default { server: { host: "0.0.0.0" } }' > vite.config.js

# 3. Start dev server
npm run dev

# 4. Preview tab → Detect Ports → Done!
```

### Existing React Project

```bash
# 1. Open project folder
cd my-react-app

# 2. Install dependencies
npm install

# 3. Start with host flag
HOST=0.0.0.0 npm start

# 4. Preview tab → Select "React/Next (3000)" → Detect Ports
```

### Express API Testing

```bash
# 1. Make sure server listens on 0.0.0.0
# server.js:
app.listen(3001, '0.0.0.0', () => console.log('Server ready'));

# 2. Start server
node server.js

# 3. Preview tab → Select "Express (3001)" → Detect Ports
# 4. Test API endpoints in preview
```

## 🎓 Learning Resources

### Example Commands

**Python HTTP Server:**

```bash
python -m http.server 8000 --bind 0.0.0.0
```

**PHP Built-in Server:**

```bash
php -S 0.0.0.0:8000
```

**Node.js Simple Server:**

```bash
npx http-server -a 0.0.0.0 -p 8000
```

**Ruby Server:**

```bash
ruby -run -ehttpd . -p 8000 -b 0.0.0.0
```

### Testing Preview

Quick test with Python:

```bash
# 1. Create test HTML
echo '<h1>Hello Preview!</h1>' > index.html

# 2. Start server
python -m http.server 8000 --bind 0.0.0.0

# 3. Preview tab → Select "Django (8000)" → Detect Ports
# 4. Should see "Hello Preview!"
```

## 🚨 Before You Start

### Required: Rebuild Docker Image

The new port mappings require rebuilding your Docker image:

```bash
# Build new image
docker build -t apex-dev:latest ./docker

# Update .env if needed
DOCKER_IMAGE=apex-dev:latest
```

### Required: New Terminal Session

If you have an existing terminal session:

1. Close all terminals
2. Terminate the session
3. Start a fresh terminal
4. New container will have port mappings

## ✅ Quick Checklist

Before using Preview:

- [ ] Docker image rebuilt with new ports
- [ ] Terminal session created
- [ ] Dev server started with `--host 0.0.0.0`
- [ ] Server shows "ready" message
- [ ] Switched to Preview tab
- [ ] Selected correct port
- [ ] Clicked "Detect Ports"
- [ ] Preview loads successfully

## 🎉 You're Ready!

Now you can:

- ✅ Develop Vite apps in IDE
- ✅ Preview React/Angular/Vue apps
- ✅ Test backend APIs
- ✅ Run multiple servers
- ✅ Debug with external browser
- ✅ Enjoy seamless development!

---

**Need Help?** Check the full guide: `IDE_PREVIEW_FEATURE_GUIDE.md`
