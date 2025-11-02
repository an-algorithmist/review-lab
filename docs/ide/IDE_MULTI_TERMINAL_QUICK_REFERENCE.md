# IDE Multi-Terminal - Quick Reference

## 🎯 What You Get

**Multiple terminals in the IDE, all connected to the same Docker container.**

Maximum: **5 concurrent terminals**

## 🚀 Quick Start

1. Open IDE (any project)
2. Click **Terminal** tab
3. First terminal auto-starts
4. Click **"+ New (1/5)"** to add more
5. Click tabs to switch between terminals
6. Click **X** on tab to close one
7. Click **"Close All"** to terminate all

## 💡 Common Use Cases

### Run Multiple Servers
```bash
Terminal 1: npm start              # Frontend
Terminal 2: cd server && npm start # Backend  
Terminal 3: mongod                 # Database
```

### Parallel Development
```bash
Terminal 1: npm run dev            # Dev server
Terminal 2: npm test -- --watch    # Tests
Terminal 3: git status             # Version control
Terminal 4: npm run lint           # Code quality
```

### Build & Monitor
```bash
Terminal 1: npm run build          # Build project
Terminal 2: tail -f app.log        # Monitor logs
Terminal 3: npm run watch          # Watch changes
```

## 🎨 UI Elements

### Terminal Toolbar
- **"+ New (X/5)"** button - Add terminal (shows count)
- **"Close All"** button - Terminate all terminals

### Terminal Tabs
- **Terminal name** (e.g., "Terminal 1", "Terminal 2")
- **Status indicator** (● connected / ○ disconnected)
- **Close button** (X) on each tab

### Status Bar
- Shows **"● X Terminals"** when terminals active

## ⌨️ Key Features

✅ **Same Container** - All terminals share filesystem & processes  
✅ **Independent I/O** - Each terminal has its own input/output  
✅ **Auto-Start** - First terminal starts when you open Terminal tab  
✅ **Auto-Resize** - Terminals resize with window  
✅ **Close Confirm** - Modal asks before closing terminal  
✅ **Smart Limits** - Max 5 terminals prevents overload  

## 🧪 Test It

### Verify Same Container
```bash
# Terminal 1
echo "hello" > test.txt

# Terminal 2  
cat test.txt          # Shows "hello" ✅
```

### Run Parallel Processes
```bash
# Terminal 1
npm start             # Starts dev server

# Terminal 2 (while Terminal 1 is still running)
npm test              # Runs tests ✅
```

## 🎓 For Students

**Run multiple things at once:**
- Frontend + Backend servers
- Server + Test suite
- App + Database
- Code + Git operations

**All in the same container = shared files!**

## 📊 Status Indicators

| Symbol | Meaning |
|--------|---------|
| ● (green) | Terminal connected |
| ○ (yellow) | Terminal connecting/disconnected |
| X | Close this terminal |

## ⚠️ Important

- **Max 5 terminals** - Button disappears at limit
- **Same container** - All terminals see same files
- **Separate shells** - Environment variables not shared between terminals
- **Page reload** - Terminals don't persist (by design)

## 🔧 Troubleshooting

### Terminal won't start
- Check if Docker container is running
- Try closing all terminals and starting fresh
- Check browser console for errors

### Terminal shows disconnected
- Check network connection
- Try closing and reopening that terminal
- Click "Close All" and start fresh

### Can't create more terminals
- You've reached the limit (5 max)
- Close unused terminals first

## 📝 Pro Tips

1. **Organize by task**: Terminal 1 = server, Terminal 2 = tests, etc.
2. **Keep output clean**: Clear terminal when done with command
3. **Close unused**: Don't leave terminals idle
4. **Watch limits**: 5 is max, plan accordingly

## 🎬 Example Workflow

```bash
# 1. Start dev environment
Terminal 1: npm install && npm start

# 2. Open second terminal for tests
Terminal 2: npm test

# 3. Make code changes in Editor tab

# 4. Check test results in Terminal 2

# 5. Open third terminal for git
Terminal 3: git add . && git commit -m "feature"

# 6. Build for production
Terminal 4: npm run build

# 7. Done! Close all terminals
Click "Close All" button
```

## 📚 Learn More

- **Technical Details**: See `IDE_MULTI_TERMINAL_IMPLEMENTATION.md`
- **Full Guide**: See `IDE_MULTI_TERMINAL_SUMMARY.md`

## ✨ Enjoy Your Multi-Terminal IDE! 

Run multiple servers, tests, and commands simultaneously - all in the same container! 🚀
