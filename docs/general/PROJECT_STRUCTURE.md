# APEX Project Structure

## Overview

APEX follows a professional monorepo structure with clear separation of concerns between frontend, backend, documentation, and configuration.

## Directory Layout

```
APEX/
├── client/              # React Frontend Application
│   ├── public/          # Static assets
│   ├── src/             # Source code
│   │   ├── components/  # React components
│   │   │   ├── admin/   # Admin dashboard components
│   │   │   ├── auth/    # Authentication components
│   │   │   ├── layout/  # Layout components (Navbar, etc.)
│   │   │   ├── routing/ # Route protection components
│   │   │   ├── student/ # Student portal components
│   │   │   └── terminal/# Terminal interface
│   │   ├── redux/       # Redux state management
│   │   │   ├── actions/ # Action creators
│   │   │   └── reducers/# Reducers
│   │   └── utils/       # Client utilities
│   ├── package.json     # Client dependencies
│   └── package-lock.json
│
├── server/              # Express Backend API
│   ├── config/          # Configuration files
│   │   └── db.js        # MongoDB connection
│   ├── controllers/     # Request handlers
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── fileController.js
│   │   └── projectController.js
│   ├── middlewares/     # Custom middleware
│   │   ├── authMiddleware.js    # JWT authentication
│   │   ├── errorMiddleware.js   # Error handling
│   │   └── uploadMiddleware.js  # File upload handling
│   ├── models/          # MongoDB schemas
│   │   ├── User.js
│   │   ├── Project.js
│   │   └── TerminalSession.js
│   ├── routes/          # API endpoints
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── adminRoutes.js
│   │   └── fileRoutes.js
│   ├── scripts/         # Utility scripts
│   │   └── setup.js     # Database initialization
│   ├── services/        # Business logic
│   │   ├── dockerService.js  # Docker container management
│   │   └── socketService.js  # WebSocket handling
│   ├── server.js        # Express application entry point
│   ├── package.json     # Server dependencies
│   ├── package-lock.json
│   └── node_modules/    # Server dependencies (installed here)
│
├── docs/                # Documentation
│   ├── mongodb/         # MongoDB setup guides
│   │   ├── MONGODB_ATLAS_QUICK_START.md
│   │   ├── MONGODB_ATLAS_SETUP_GUIDE.md
│   │   └── MONGODB_SETUP_CHECKLIST.txt
│   ├── docker/          # Docker documentation (future)
│   ├── api/             # API documentation (future)
│   ├── SETUP_GUIDE.md   # Complete setup instructions
│   ├── QUICK_REFERENCE.md # Command reference
│   └── PROJECT_STRUCTURE.md # This file
│
├── scripts/             # Project-level scripts
│   ├── setup.sh         # Unix setup script
│   └── setup.bat        # Windows setup script
│
├── docker/              # Docker configuration
│   └── Dockerfile       # apex-dev-env image definition
│
├── uploads/             # File uploads (runtime, gitignored)
│
├── .env                 # Environment configuration
├── .env.example         # Environment template
├── .gitignore           # Git ignore rules
├── docker-compose.yml   # Docker Compose configuration
├── package.json         # Root package manager (monorepo scripts)
├── LICENSE              # ISC License
└── README.md            # Project overview
```

## Key Changes from Previous Structure

### ✅ Improvements Made

1. **Centralized Documentation**
   - Created `docs/` directory for all documentation
   - Organized MongoDB guides in `docs/mongodb/`
   - Setup guides moved to `docs/`
   - Future-ready with `docs/docker/` and `docs/api/`

2. **Proper Script Organization**
   - Created `scripts/` directory for setup scripts
   - Moved `setup.sh` and `setup.bat` from root to `scripts/`
   - Server scripts remain in `server/scripts/` (application-specific)

3. **Dependency Separation**
   - Moved server `node_modules/` to `server/` directory
   - Server `package.json` and `package-lock.json` in `server/`
   - Client dependencies remain in `client/`
   - Root `package.json` for monorepo management

4. **Clean Root Directory**
   - Minimal files in root (configuration and documentation)
   - Project structure immediately clear
   - Professional appearance for open-source project

## Root Package.json Scripts

The root `package.json` provides convenient monorepo management:

- `npm run install:all` - Install all dependencies (server + client)
- `npm start` - Start the server
- `npm run dev` - Start server in development mode (nodemon)
- `npm run client` - Start the React client
- `npm run dev:full` - Start both server and client concurrently
- `npm run build:client` - Build client for production
- `npm run setup` - Run database setup script

## Installation Guide

### First-Time Setup

```bash
# 1. Clone the repository
git clone https://github.com/The-code-is-secret/APEX.git
cd APEX

# 2. Install all dependencies (server + client)
npm run install:all

# 3. Configure environment
cp .env.example .env
# Edit .env with your settings

# 4. Set up database and create admin user
npm run setup

# 5. Start development
npm run dev:full
```

### Working with the Structure

**Server Development:**
```bash
cd server
npm install <package-name>  # Install server dependency
npm run dev                 # Start server only
```

**Client Development:**
```bash
cd client
npm install <package-name>  # Install client dependency
npm start                   # Start client only
```

**Full Stack Development:**
```bash
# From project root
npm run dev:full            # Start both server and client
```

## Benefits of This Structure

1. **Scalability**: Easy to add microservices or additional apps
2. **Clarity**: Clear separation between frontend, backend, docs
3. **Maintainability**: Logical organization aids navigation
4. **Professional**: Standard monorepo structure familiar to developers
5. **Flexibility**: Easy to split into separate repositories if needed
6. **Documentation**: Centralized and organized documentation

## Future Expansion

The structure is designed to accommodate:
- Additional client applications (mobile, admin panel)
- Microservices in separate directories
- Shared libraries in a `packages/` or `common/` directory
- API documentation in `docs/api/`
- Docker documentation in `docs/docker/`
- Testing documentation in `docs/testing/`

---

**Last Updated**: January 2025
