# APEX - Quick Reference Card

## 🚀 Quick Commands

### Installation
```bash
# Quick setup (automated)
bash setup.sh        # Linux/Mac
setup.bat            # Windows

# Manual setup
npm install
cd client && npm install && cd ..
cp .env.example .env
node server/scripts/setup.js
```

### Running the Application
```bash
# Run both client and server
npm run dev-full

# Run separately
npm run dev          # Backend only
npm run client       # Frontend only

# Production build
cd client && npm run build && cd ..
NODE_ENV=production npm start
```

### Docker Commands
```bash
# Start with Docker Compose
docker-compose up

# Start in detached mode
docker-compose up -d

# Stop containers
docker-compose down

# View logs
docker-compose logs -f
```

## 📁 Project Structure Quick Reference

```
APEX/
├── client/                    # React Frontend
│   ├── src/
│   │   ├── components/       # React components
│   │   │   ├── admin/       # Admin pages
│   │   │   ├── auth/        # Login pages
│   │   │   ├── layout/      # Navbar, Alert, Landing
│   │   │   ├── routing/     # Route guards
│   │   │   ├── student/     # Student pages
│   │   │   └── terminal/    # Terminal component
│   │   ├── redux/           # State management
│   │   └── utils/           # Helper functions
│   └── package.json
│
├── server/                   # Express Backend
│   ├── config/              # Database config
│   ├── controllers/         # Request handlers
│   ├── middlewares/         # Express middlewares
│   ├── models/              # Mongoose models
│   ├── routes/              # API routes
│   ├── scripts/             # Setup scripts
│   ├── services/            # Business logic
│   └── server.js            # Entry point
│
├── .env                     # Environment variables (create from .env.example)
├── .env.example            # Environment template
└── docker-compose.yml      # Docker configuration
```

## 🔐 Default Credentials

### Admin Login
- **URL**: http://localhost:3000/admin/login
- **Email**: `admin@example.com`
- **Password**: `admin123`

### Student Login (Testing)
- **URL**: http://localhost:3000/student/login
- **Student 1**: Roll No: `220103016`, Password: `abc@3016`
- **Student 2**: Roll No: `220103040`, Password: `abc@3040`
- **Student 3**: Roll No: `220101059`, Password: `abc@1059`

⚠️ Change default passwords in production!

## 🌐 API Endpoints Quick Reference

### Authentication (`/api/auth`)
```
POST   /register          Register new student
POST   /login             Login (student/admin)
GET    /me                Get current user (Auth required)
```

### Projects (`/api/projects`)
```
GET    /                  Get all user's projects (Auth)
GET    /:id               Get project by ID (Auth)
POST   /                  Create new project (Student)
PUT    /:id               Update project (Student)
DELETE /:id               Delete project (Student)
```

### Admin (`/api/admin`)
```
GET    /projects          Get all projects (Admin)
GET    /projects/:id      Get project details (Admin)
PUT    /projects/:id/review    Review project (Admin)
POST   /terminal/create   Create terminal session (Admin)
DELETE /terminal/:sessionId    Destroy terminal (Admin)
```

### Files (`/api/files`)
```
GET    /:projectId/download/:fileType    Download files (Auth)
```

## 🔧 Environment Variables

```env
# Required
NODE_ENV=development
PORT=5000

# MongoDB Atlas (recommended)
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority
# Or Local MongoDB
# MONGO_URI=mongodb://localhost:27017/project-management

# JWT
JWT_SECRET=your_secret_key
JWT_EXPIRE=30m
JWT_REFRESH_EXPIRE=7d

# Docker (Linux/Mac)
DOCKER_SOCKET=/var/run/docker.sock
# Docker (Windows)
# DOCKER_SOCKET=//./pipe/docker_engine

# Docker Image
DOCKER_BASE_IMAGE=apex-dev-env:latest
```

**Note:** For MongoDB Atlas, URL-encode special characters in password (`@` → `%40`)

## 🐛 Common Issues & Solutions

### Port Already in Use
```bash
# Kill process on port 3000 or 5000
# Linux/Mac
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### MongoDB Connection Failed
```bash
# Check MongoDB Atlas connection string
# - Verify password is URL-encoded
# - Check IP whitelist includes your IP
# - Ensure database name is in the URI

# For local MongoDB:
# Linux
sudo systemctl status mongod

# Mac
brew services list

# Windows
net start MongoDB
```

### Docker Issues
**Socket Connection Error:**
```bash
# Linux/Mac: Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Build Docker image first
docker build -t apex-dev-env:latest -f docker/Dockerfile .

# Verify image exists
docker images | grep apex-dev-env
```

**Container Won't Start:**
- Check `DOCKER_BASE_IMAGE=apex-dev-env:latest` in `.env`
- Verify Docker daemon is running
- Check Docker socket path matches your OS

### JWT Token Errors
**"invalid signature" or "Not authorized":**
```bash
# Clear browser localStorage
# 1. Open DevTools (F12)
# 2. Application → Local Storage
# 3. Delete 'token' and 'refreshToken'
# 4. Refresh and login again
```

### Module Not Found
```bash
# Reinstall dependencies
npm install
cd client && npm install && cd ..
```

### OpenSSL Error (Node.js v17+)
Already fixed in `client/package.json` with:
```json
"start": "NODE_OPTIONS=--openssl-legacy-provider react-scripts start"
```

### Browserslist Outdated
```bash
cd client
npx update-browserslist-db@latest
cd ..
```

## 📊 Ports

| Service | Port | URL |
|---------|------|-----|
| React Client | 3000 | http://localhost:3000 |
| Express API | 5000 | http://localhost:5000 |
| MongoDB | 27017 | mongodb://localhost:27017 |
| Socket.IO | 5000 | ws://localhost:5000 |

## 🎯 User Workflows

### Student Workflow
1. Register/Login → `/student/login`
2. View Dashboard → `/student/dashboard`
3. Add Project → `/student/projects/add`
4. View Projects → `/student/dashboard`
5. Edit Project → `/student/projects/:id/edit`

### Admin Workflow
1. Login → `/admin/login`
2. View Dashboard → `/admin/dashboard`
3. View All Projects → `/admin/projects`
4. Review Project → `/admin/projects/:id`
5. Open Terminal → `/admin/terminal/:projectId`

## 📦 Tech Stack

### Frontend
- **React** 17.0.2
- **Redux** + Thunk
- **Material-UI** 4.12.3
- **React Router** 5.2.0
- **Axios** 0.21.1
- **xterm.js** 4.13.0
- **Socket.IO Client** 4.1.3

### Backend
- **Node.js** + **Express** 4.17.1
- **MongoDB** + **Mongoose** 6.13.8
- **JWT** Authentication
- **Socket.IO** 4.1.3
- **Docker** (dockerode 3.3.1)
- **bcryptjs** 3.0.2
- **Helmet** + **CORS**

## 🔒 Security Features

- ✅ JWT Authentication
- ✅ Password Hashing (bcryptjs)
- ✅ HTTP Security Headers (Helmet)
- ✅ CORS Protection
- ✅ Rate Limiting
- ✅ Input Validation
- ✅ Role-Based Access Control

## 📚 Additional Resources

- **Full Setup Guide**: `SETUP_GUIDE.md` (includes MongoDB Atlas setup)
- **MongoDB Atlas Guide**: `MONGODB_ATLAS_SETUP_GUIDE.md`
- **Docker Setup (Linux)**: `DOCKER_SETUP_LINUX.md`
- **Code Cleanup Summary**: `CODE_CLEANUP_SUMMARY.md`
- **Main README**: `README.md`
- **Environment Template**: `.env.example`

## 🔄 Recent Fixes & Updates

### Authentication
- ✅ Fixed JWT token not being set in axios headers after login
- ✅ Added better error messages for token validation
- ✅ Fixed "invalid signature" errors

### Docker & Terminal
- ✅ Fixed Docker socket detection on Linux
- ✅ Added `DOCKER_BASE_IMAGE` configuration
- ✅ Fixed container termination race conditions
- ✅ Improved error handling for concurrent operations

### UI/UX
- ✅ Fixed Material-UI prop warnings (fontSize, marginLeft, rows)
- ✅ Fixed React Hook dependency warnings
- ✅ Fixed OpenSSL compatibility with Node.js v20+

### Database
- ✅ MongoDB Atlas migration support
- ✅ URL encoding for special characters in passwords
- ✅ Improved connection error messages

## 🆘 Getting Help

1. Check `SETUP_GUIDE.md` for detailed instructions
2. Review troubleshooting section
3. Check application logs in terminal
4. Verify all services are running
5. Create GitHub issue with error details

---

**Version**: 1.0.0  
**Last Updated**: October 27, 2025
