# Enhanced Web IDE with Integrated Terminal and Live Preview

## 🚀 New Features

The APEX IDE has been enhanced with powerful new capabilities that allow you to develop, test, and preview your web applications entirely within the browser.

---

## ✨ What's New

### 1. **Three-Tab Interface**

The IDE now features three distinct tabs for different workflows:

#### 📝 **Editor Tab**
- Edit your project files with Monaco Editor
- Syntax highlighting for 30+ languages
- Auto-completion and IntelliSense
- Save files with Ctrl+S

#### 💻 **Terminal Tab**
- **Integrated Docker Terminal** - Direct access to your project's Docker container
- **Quick Action Buttons**:
  - **Install Packages** - Auto-detects and runs `npm install` or `pip install`
  - **Start Server** - Automatically starts your development server
  - **Stop** - Stops running processes (Ctrl+C)
- Full xterm.js terminal with all standard features
- Run any command you need: build, test, deploy, etc.

#### 👁️ **Preview Tab**
- **Live Preview** of your running application
- Embedded iframe showing your app in real-time
- Auto-refreshes when you save changes
- Customizable preview URL
- Perfect for testing React, Vue, Angular, or any web app

---

## 🎯 How to Use

### Starting a Web Development Project

1. **Open the IDE**
   - Click "Open in IDE" button on your project page

2. **Switch to Terminal Tab**
   - Click on the "Terminal" tab
   - Wait for the terminal to connect

3. **Install Dependencies**
   - Click the **"Install Packages"** button
   - Or manually run: `npm install` or `pip install -r requirements.txt`

4. **Start Your Server**
   - Click the **"Start Server"** button
   - Or manually run: `npm start`, `npm run dev`, `python app.py`, etc.

5. **Switch to Preview Tab**
   - Click on the "Preview" tab
   - Your running application will appear in the preview pane
   - Interact with your app directly in the IDE!

6. **Edit and See Changes**
   - Switch back to "Editor" tab
   - Make code changes
   - Save with Ctrl+S
   - Switch to Preview tab to see updates (hot reload if configured)

---

## 🔧 Quick Actions Explained

### Install Packages Button
**What it does:**
- Detects if you have `package.json` → Runs `npm install`
- Detects if you have `requirements.txt` → Runs `pip install -r requirements.txt`
- Installs all dependencies needed for your project

**When to use:**
- First time opening the project
- After adding new dependencies
- After pulling changes from git

### Start Server Button
**What it does:**
- Detects `package.json` → Runs `npm start`
- Automatically starts your development server
- Sets up the preview URL to proxy to your container

**When to use:**
- After installing packages
- To test your application
- To enable live preview

### Stop Button
**What it does:**
- Sends Ctrl+C to the terminal
- Stops currently running processes
- Frees up the terminal for new commands

**When to use:**
- To stop your development server
- To cancel a long-running command
- Before running a different command

---

## 🌐 Preview Tab Features

### Live Application Preview
- **Real-time View**: See your app running in real-time
- **Interactive**: Fully functional application, not just a screenshot
- **Hot Reload**: If your framework supports it (React, Vue), changes appear instantly
- **Responsive**: Test different screen sizes by resizing

### URL Bar
- **Customize Preview URL**: Change the port or path
- **Default**: `http://localhost:3000`
- **Common Ports**:
  - React: 3000
  - Vue: 8080
  - Angular: 4200
  - Next.js: 3000
  - Flask: 5000
  - Django: 8000

### Refresh Button
- Click to manually reload the preview
- Useful after making changes
- Clears cached content

---

## 💡 Workflow Examples

### React Project
```bash
# Terminal Tab:
npm install          # Click "Install Packages"
npm start           # Click "Start Server"

# Preview Tab:
# URL: http://localhost:3000
# Your React app appears!
```

### Python Flask Project
```bash
# Terminal Tab:
pip install -r requirements.txt    # Click "Install Packages"
python app.py                      # Manual command

# Preview Tab:
# URL: http://localhost:5000
# Your Flask app appears!
```

### Vue.js Project
```bash
# Terminal Tab:
npm install        # Click "Install Packages"
npm run serve      # Manual command

# Preview Tab:
# URL: http://localhost:8080
# Your Vue app appears!
```

---

## 🐳 Docker Integration

The terminal connects directly to your project's Docker container, which means:

✅ **Isolated Environment** - Each project has its own container
✅ **Pre-configured** - All tools and dependencies already set up
✅ **Persistent** - Changes persist across sessions
✅ **Secure** - Sandboxed from other projects

### How It Works

1. When you open the Terminal tab, the IDE:
   - Finds your project's active Docker container
   - Establishes a WebSocket connection
   - Streams terminal I/O in real-time

2. Commands you run execute **inside the container**
   - Access to all installed tools (node, npm, python, pip, etc.)
   - Access to your project files
   - Network access for downloading packages

3. The Preview tab:
   - Proxies requests to your container's exposed ports
   - Forwards your application's HTTP responses
   - Handles CORS and security headers

---

## 🔒 Security

### Access Control
- Only project owner and admins can access the terminal
- Terminal sessions are isolated per project
- Container access is restricted to authenticated users

### Proxy Security
- All preview requests are authenticated
- Container ports are not exposed publicly
- Requests are proxied through the APEX backend

### Container Security
- Each container runs with limited permissions
- Network isolation between projects
- Automatic cleanup of inactive sessions

---

## ⚙️ Configuration

### Custom Ports
If your application runs on a different port:

1. Go to Preview tab
2. Edit the URL in the address bar
3. Change the port number
4. The preview will reload automatically

Example: `http://localhost:8080` for Vue.js

### Environment Variables
Set environment variables in the Terminal:

```bash
export PORT=3000
export NODE_ENV=development
npm start
```

### Build Scripts
Create custom scripts in `package.json`:

```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "dev": "nodemon server.js"
  }
}
```

Then run: `npm run dev`

---

## 🆘 Troubleshooting

### Terminal Not Connecting
**Symptoms**: "Connecting to terminal..." message persists

**Solutions**:
1. Make sure the container is running
2. Close and reopen the IDE
3. Check if terminal was launched from project page first

### Preview Shows "Cannot Connect"
**Symptoms**: Preview tab shows connection error

**Solutions**:
1. Make sure your server is running in Terminal tab
2. Check that you're using the correct port
3. Wait 5-10 seconds after starting server
4. Click the Refresh button

### Install Packages Doesn't Work
**Symptoms**: Nothing happens when clicking "Install Packages"

**Solutions**:
1. Make sure Terminal is connected (check for loading spinner)
2. Check if `package.json` or `requirements.txt` exists
3. Run the command manually: `npm install` or `pip install -r requirements.txt`

### Preview Shows Old Content
**Symptoms**: Changes not appearing in preview

**Solutions**:
1. Click the Refresh button in Preview tab
2. Hard refresh: Ctrl+Shift+R (in preview frame)
3. Stop and restart your development server
4. Clear browser cache

---

## 📊 Performance Tips

### For Large Projects
- Close unused tabs to save resources
- Stop servers when not actively developing
- Use build optimization (minification, tree shaking)

### For Better Preview
- Enable hot module replacement (HMR)
- Use development mode for faster builds
- Disable source maps if preview is slow

### Terminal Performance
- Clear terminal output regularly: `clear` or Ctrl+L
- Avoid running infinite loops
- Use background processes wisely

---

## 🎓 Best Practices

### Development Workflow
1. **Edit → Save → Preview**
   - Make changes in Editor tab
   - Save with Ctrl+S
   - Switch to Preview to see results

2. **Terminal Commands**
   - Keep terminal open while developing
   - Monitor logs and errors
   - Quick access to package management

3. **Testing**
   - Use Preview for visual testing
   - Use Terminal for unit tests
   - Run `npm test` or `pytest`

### File Organization
- Keep related files together
- Use meaningful file names
- Follow framework conventions

### Version Control
- Commit changes frequently
- Use meaningful commit messages
- Test before committing

---

## 🔮 Future Enhancements

### Coming Soon
- [ ] Multiple terminal instances
- [ ] Split preview (mobile + desktop)
- [ ] Network request inspector
- [ ] Console log viewer
- [ ] Debugging breakpoints
- [ ] Git integration in terminal
- [ ] Custom command shortcuts
- [ ] Terminal themes
- [ ] Preview screenshot capture
- [ ] Performance profiling

---

## 📖 Related Documentation

- [IDE Feature Guide](./IDE_FEATURE_GUIDE.md) - Original IDE documentation
- [Quick Reference](./IDE_QUICK_REFERENCE.md) - Keyboard shortcuts and commands
- [Docker Setup](../README.md) - Docker configuration

---

## 🎉 Get Started!

1. Open any project
2. Click "Open in IDE"
3. Switch to Terminal tab
4. Click "Install Packages"
5. Click "Start Server"
6. Switch to Preview tab
7. Start coding!

---

**Version**: 2.0.0  
**Status**: ✅ Production Ready  
**Last Updated**: January 2025

**Built with ❤️ using Monaco Editor + xterm.js + Docker**
