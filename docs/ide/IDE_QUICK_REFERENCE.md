# 🎯 APEX IDE - Quick Reference

## 🚀 Access the IDE

**Students:**
My Projects → Select Project → Click "Open in IDE" button

**Admins:**
Admin Dashboard → Projects → Select Project → Click "Open in IDE" button

---

## ⌨️ Keyboard Shortcuts

| Action | Windows/Linux | Mac |
|--------|---------------|-----|
| **Save File** | `Ctrl + S` | `Cmd + S` |
| Find | `Ctrl + F` | `Cmd + F` |
| Replace | `Ctrl + H` | `Cmd + H` |
| Go to Line | `Ctrl + G` | `Cmd + G` |
| Comment | `Ctrl + /` | `Cmd + /` |
| Undo | `Ctrl + Z` | `Cmd + Z` |
| Redo | `Ctrl + Y` | `Cmd + Shift + Z` |

---

## 🎨 IDE Layout

```
┌─────────────────────────────────────────────────────────┐
│  Project IDE - project_name                          [X] │
├─────────────┬───────────────────────────────────────────┤
│             │  📄 filename.js                    ● Save │
├─────────────┼───────────────────────────────────────────┤
│  📁 Files   │                                           │
│             │                                           │
│  📄 Main.js │       CODE EDITOR                        │
│  📄 App.py  │       (Monaco Editor)                    │
│  📁 src/    │                                           │
│    📄 a.js  │                                           │
│    📄 b.js  │                                           │
│             │                                           │
├─────────────┴───────────────────────────────────────────┤
│  filename.js | UTF-8 | JavaScript | Line 1, Col 1      │
└─────────────────────────────────────────────────────────┘
```

- **Left Panel:** File Explorer (20% width, resizable)
- **Right Panel:** Code Editor (80% width)
- **Top Bar:** Current file name + Save button
- **Bottom Bar:** File info, encoding, language, cursor position

---

## 💾 Saving Files

### Manual Save
1. Click the "Save" button (top-right)
2. OR press `Ctrl+S` (Windows/Linux) / `Cmd+S` (Mac)

### Save Indicators
- **Yellow Dot (●)** = Unsaved changes
- **"Saved successfully"** = File saved and backed up
- **"Failed to save"** = Error occurred, try again

### Automatic Backup
Every save creates a backup:
- Location: `/uploads/backups/[projectId]/`
- Format: `filename.YYYY-MM-DDTHH-mm-ss-SSS.bak`
- Example: `Main.java.2025-01-27T10-30-00-000.bak`

---

## 📁 Supported File Types

### ✅ Editable Files
`.js` `.jsx` `.ts` `.tsx` `.py` `.java` `.c` `.cpp` `.cs` `.php` `.rb` `.go` `.rs` `.swift` `.kt` `.html` `.css` `.scss` `.less` `.json` `.xml` `.yaml` `.yml` `.md` `.txt` `.sh` `.bash` `.tex` `.sql` `.r` `.m` `.scala` `.pl` `.lua`

### ❌ Not Editable
Binary files: `.png` `.jpg` `.pdf` `.zip` `.exe` `.class` etc.

---

## 🔧 Common Tasks

### Open a File
1. Browse file tree in left panel
2. Click on any file name
3. File opens in editor

### Edit a File
1. Click in the editor area
2. Make your changes
3. Editor auto-detects language
4. Syntax highlighting applied

### Save Your Work
1. Press `Ctrl+S` or click Save
2. Wait for "Saved successfully" message
3. Yellow dot disappears when saved

### Switch Files
1. Click another file in file tree
2. Current file saved state preserved
3. New file loads in editor

### Resize Panels
1. Hover over divider between panels
2. Cursor changes to resize icon
3. Click and drag left/right

---

## ⚠️ Important Notes

### Access Control
- Only **project owner** or **admin** can use IDE
- Must be logged in with valid token
- Unauthorized users see permission error

### File Limitations
- Files over 1MB may be slow
- Only text-based files shown
- Binary files not editable

### Browser Requirements
- Chrome 90+ ✅ (Recommended)
- Edge 90+ ✅
- Firefox 88+ ✅
- Safari 14+ ⚠️ (Limited)

---

## 🆘 Troubleshooting

| Problem | Solution |
|---------|----------|
| **File Not Found** | Project not extracted yet - upload ZIP first |
| **Permission Denied** | Not project owner or admin |
| **Save Failed** | Network issue - check connection and retry |
| **Blank Editor** | Refresh page or re-open IDE |
| **Can't Find File** | File may be binary (not shown) or in subfolder |

---

## 📚 Full Documentation

- **Quick Start:** `/README_IDE.md`
- **Technical Guide:** `/docs/IDE_FEATURE_GUIDE.md`
- **Implementation:** `/docs/IDE_IMPLEMENTATION_SUMMARY.md`

---

## 💡 Pro Tips

1. ✨ **Save Often** - Press `Ctrl+S` regularly
2. 🔍 **Use Find** - `Ctrl+F` to search in current file
3. 📏 **Resize Panels** - Drag divider for more space
4. ⌨️ **Learn Shortcuts** - Much faster than clicking
5. 🎨 **Syntax Highlighting** - Auto-detects language
6. 💾 **Auto-Backup** - Files backed up on every save
7. 🚀 **Fast Loading** - Files load instantly
8. 📱 **Full Screen** - Close other browser tabs

---

## 🎓 Supported Languages

**30+ languages** with syntax highlighting:
- JavaScript/TypeScript
- Python
- Java
- C/C++/C#
- HTML/CSS
- JSON/YAML
- Markdown
- And many more!

---

## 🔐 Security Features

- ✅ JWT Authentication
- ✅ Role-Based Access
- ✅ Path Validation
- ✅ Automatic Backups
- ✅ Audit Trail

---

**Version:** 1.0.0 | **Status:** ✅ Production Ready

**Powered by Monaco Editor (VS Code's editor)**
