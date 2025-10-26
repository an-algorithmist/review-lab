# APEX - Project Management System Setup Guide

## Table of Contents
- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [Docker Setup](#docker-setup)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Troubleshooting](#troubleshooting)

## Overview

APEX is a comprehensive Student Project Management System with an interactive terminal interface. It allows students to submit their projects and administrators to review them with integrated Docker-based terminal access.

### Key Features
- Student project submission with LaTeX documentation and project files
- Admin project review and management
- Interactive web-based terminal using Docker containers
- Real-time communication via Socket.IO
- JWT-based authentication
- Role-based access control (Student/Admin)

## Prerequisites

Before you begin, ensure you have the following installed on your system:

### Required Software
- **Node.js** (v14.x or higher) - [Download](https://nodejs.org/)
- **npm** (v6.x or higher) - Comes with Node.js
- **MongoDB** (v4.4 or higher) - [Download](https://www.mongodb.com/try/download/community)
- **Docker** (for terminal functionality) - [Download](https://www.docker.com/products/docker-desktop)
- **Git** - [Download](https://git-scm.com/downloads)

### System Requirements
- **RAM**: Minimum 4GB (8GB recommended)
- **Storage**: At least 2GB free space
- **OS**: Windows 10+, macOS 10.15+, or Linux (Ubuntu 20.04+)

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/The-code-is-secret/APEX.git
cd APEX
```

### 2. Install Server Dependencies

```bash
npm install
```

### 3. Install Client Dependencies

```bash
cd client
npm install
cd ..
```

## Configuration

### 1. Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:

```env
# Server Configuration
NODE_ENV=development
PORT=5000

# MongoDB Configuration
# For MongoDB Atlas (recommended):
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority&appName=<appname>
# For Local MongoDB:
# MONGO_URI=mongodb://localhost:27017/project-management

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=30m
JWT_REFRESH_EXPIRE=7d

# Docker Configuration
# For Linux/Mac (most common):
DOCKER_SOCKET=/var/run/docker.sock
# For Windows:
# DOCKER_SOCKET=//./pipe/docker_engine

# Docker Base Image for terminal sessions
DOCKER_BASE_IMAGE=apex-dev-env:latest
```

### 2. MongoDB Setup

#### Option A: MongoDB Atlas (Cloud - Recommended)

1. **Create a free account** at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. **Create a new cluster**:
   - Click "Build a Database"
   - Choose "M0 Free" tier
   - Select a region close to you
   - Name your cluster (e.g., "apex-dev")
3. **Create a database user**:
   - Go to "Database Access"
   - Add new database user with username and password
   - ⚠️ **Important**: If your password contains special characters like `@`, URL-encode them:
     - `@` becomes `%40`
     - `#` becomes `%23`
     - `$` becomes `%24`
4. **Whitelist IP addresses**:
   - Go to "Network Access"
   - Click "Add IP Address"
   - Choose "Allow access from anywhere" (0.0.0.0/0) for development
5. **Get connection string**:
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your URL-encoded password
   - Add database name: `mongodb+srv://username:password@cluster.mongodb.net/project-management?retryWrites=true&w=majority`
6. **Update `.env`** with your connection string

#### Option B: Local MongoDB Installation

1. Install MongoDB Community Edition
2. Start MongoDB service:

**Windows:**
```bash
net start MongoDB
```

**macOS (using Homebrew):**
```bash
brew services start mongodb-community
```

**Linux (Ubuntu):**
```bash
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 3. Create Admin User

Run the setup script to create an initial admin account:

```bash
node server/scripts/setup.js
```

**Default Admin Credentials:**
- Username: `admin`
- Email: `admin@example.com`
- Password: `admin123`

**Default Student Credentials** (for testing):
1. **Ritesh Singh**
   - Roll No: `220103016`
   - Password: `abc@3016`
2. **Shashwat Kumar**
   - Roll No: `220103040`
   - Password: `abc@3040`
3. **V Venkatesh**
   - Roll No: `220101059`
   - Password: `abc@1059`

⚠️ **Important:** Change the default admin password after first login!

## Running the Application

### Development Mode

#### Option 1: Run Both Client and Server Concurrently

```bash
npm run dev-full
```

This will start:
- Backend server on http://localhost:5000
- Frontend client on http://localhost:3000

#### Option 2: Run Separately

**Terminal 1 - Start Backend:**
```bash
npm run dev
```

**Terminal 2 - Start Frontend:**
```bash
npm run client
```

### Production Mode

#### Build the Client

```bash
cd client
npm run build
cd ..
```

#### Start the Server

```bash
NODE_ENV=production npm start
```

The application will be available at http://localhost:5000

## Docker Setup

### 1. Install Docker

Download and install Docker Desktop from [docker.com](https://www.docker.com/products/docker-desktop)

### 2. Build the Development Docker Image

The application uses a custom Docker image for the terminal feature. Build it first:

```bash
cd docker
docker build -t apex-dev-env:latest -f Dockerfile .
cd ..
```

Or from the root directory:
```bash
docker build -t apex-dev-env:latest -f docker/Dockerfile .
```

Verify the image was created:
```bash
docker images | grep apex-dev-env
```

### 3. Configure Docker

**Linux/Mac Users:**
- Start Docker daemon
- Set `DOCKER_SOCKET=/var/run/docker.sock` in `.env`
- Add your user to the docker group:
  ```bash
  sudo usermod -aG docker $USER
  newgrp docker  # Apply group changes immediately
  ```
- Verify Docker access:
  ```bash
  docker ps  # Should work without sudo
  ```

**Windows Users:**
- Ensure Docker Desktop is running
- Set `DOCKER_SOCKET=//./pipe/docker_engine` in `.env`
- Make sure Docker Desktop has proper permissions

### 4. Set Docker Base Image in .env

Add this line to your `.env` file:
```env
DOCKER_BASE_IMAGE=apex-dev-env:latest
```

### 3. Using Docker Compose (Alternative)

Run the entire application stack using Docker Compose:

```bash
docker-compose up
```

This will start:
- Application container
- MongoDB container
- All services configured and connected

To run in detached mode:
```bash
docker-compose up -d
```

To stop:
```bash
docker-compose down
```

## Project Structure

```
APEX/
├── client/                 # React frontend
│   ├── public/            # Static files
│   ├── src/
│   │   ├── components/    # React components
│   │   │   ├── admin/    # Admin-specific components
│   │   │   ├── auth/     # Authentication components
│   │   │   ├── layout/   # Layout components
│   │   │   ├── routing/  # Route guards
│   │   │   ├── student/  # Student-specific components
│   │   │   └── terminal/ # Terminal component
│   │   ├── redux/        # Redux state management
│   │   │   ├── actions/  # Redux actions
│   │   │   └── reducers/ # Redux reducers
│   │   └── utils/        # Utility functions
│   └── package.json
├── server/                # Node.js backend
│   ├── config/           # Configuration files
│   ├── controllers/      # Route controllers
│   ├── middlewares/      # Express middlewares
│   ├── models/          # Mongoose models
│   ├── routes/          # API routes
│   ├── scripts/         # Setup scripts
│   ├── services/        # Business logic services
│   └── server.js        # Entry point
├── docker/              # Docker configuration
├── uploads/             # File uploads directory (created at runtime)
├── .env                 # Environment variables (create from .env.example)
├── .env.example         # Environment variables template
├── docker-compose.yml   # Docker Compose configuration
├── package.json         # Root package.json
└── SETUP_GUIDE.md      # This file
```

## API Endpoints

### Authentication Routes (`/api/auth`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/register` | Register new student | No |
| POST | `/login` | Login (student/admin) | No |
| GET | `/me` | Get current user | Yes |

### Project Routes (`/api/projects`)

| Method | Endpoint | Description | Auth Required | Role |
|--------|----------|-------------|---------------|------|
| GET | `/` | Get all projects | Yes | Student |
| GET | `/:id` | Get project by ID | Yes | Student/Admin |
| POST | `/` | Create new project | Yes | Student |
| PUT | `/:id` | Update project | Yes | Student |
| DELETE | `/:id` | Delete project | Yes | Student |

### Admin Routes (`/api/admin`)

| Method | Endpoint | Description | Auth Required | Role |
|--------|----------|-------------|---------------|------|
| GET | `/projects` | Get all projects | Yes | Admin |
| GET | `/projects/:id` | Get project details | Yes | Admin |
| PUT | `/projects/:id/review` | Review project | Yes | Admin |
| POST | `/terminal/create` | Create terminal session | Yes | Admin |
| DELETE | `/terminal/:sessionId` | Destroy terminal session | Yes | Admin |

### File Routes (`/api/files`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/:projectId/download/:fileType` | Download project files | Yes |

## User Roles and Access

### Student Role
- Register and login
- Submit projects with LaTeX documentation and source code
- View own projects
- Edit and delete own projects
- Track project status (submitted, reviewed, pending)

### Admin Role
- View all submitted projects
- Review projects and add comments
- Access interactive terminal for each project
- Download project files
- Manage project status

## Default Ports

- **Frontend (React):** http://localhost:3000
- **Backend (Express):** http://localhost:5000
- **MongoDB:** mongodb://localhost:27017
- **Socket.IO:** ws://localhost:5000

## Troubleshooting

### Common Issues

#### 1. Port Already in Use

**Error:** `Port 3000/5000 is already in use`

**Solution:**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

#### 2. MongoDB Connection Failed

**Error:** `MongoNetworkError: failed to connect to server`

**Solution:**
- Ensure MongoDB service is running
- Check `MONGO_URI` in `.env` file
- Verify MongoDB is listening on port 27017

#### 3. Docker Socket Connection Error

**Error:** `Error: connect ENOENT //./pipe/docker_engine`

**Solution:**
- Ensure Docker Desktop is running
- Check `DOCKER_SOCKET` in `.env` matches your OS
- Restart Docker Desktop

#### 4. Module Not Found Errors

**Error:** `Cannot find module 'xyz'`

**Solution:**
```bash
# In root directory
npm install

# In client directory
cd client
npm install
cd ..
```

#### 5. OpenSSL Legacy Provider Error (Node.js v17+)

**Error:** `ERR_OSSL_EVP_UNSUPPORTED` or `digital envelope routines::unsupported`

**Solution:** This has been fixed in `client/package.json`. The start script now includes:
```json
"start": "NODE_OPTIONS=--openssl-legacy-provider react-scripts start"
```

If you still encounter issues, manually set the environment variable:
```bash
# Linux/Mac
export NODE_OPTIONS=--openssl-legacy-provider

# Windows (PowerShell)
$env:NODE_OPTIONS="--openssl-legacy-provider"
```

#### 6. Permission Denied (Linux/Mac)

**Error:** `EACCES: permission denied`

**Solution:**
```bash
# For uploads directory
sudo chown -R $USER:$USER uploads/

# For Docker socket (better to add user to docker group instead)
sudo usermod -aG docker $USER
newgrp docker
```

#### 7. JWT Token Invalid Signature

**Error:** `invalid signature` or `Not authorized, token failed`

**Solution:**
- This happens when JWT tokens were created with a different `JWT_SECRET`
- Clear your browser's localStorage:
  1. Open Browser DevTools (F12)
  2. Go to Application → Local Storage → http://localhost:3000
  3. Delete `token` and `refreshToken` entries
  4. Refresh page and login again

#### 8. React Hook Warnings

**Error:** `React Hook useEffect has a missing dependency`

**Solution:** These have been fixed in the latest code. If you still see them:
- Make sure you have the latest version of the code
- Run `cd client && npm install` to ensure dependencies are up to date

#### 9. Docker Container Termination Error

**Error:** `removal of container ... is already in progress (409)`

**Solution:** This has been fixed with race condition handling. The system now:
- Gracefully handles concurrent termination attempts
- Updates session status in database when socket disconnects
- Checks if container is already being removed before attempting cleanup

#### 10. Browserslist Database Outdated

**Error:** `Browserslist: caniuse-lite is outdated`

**Solution:**
```bash
cd client
npx update-browserslist-db@latest
cd ..
```

### Getting Help

If you encounter issues not covered here:

1. Check the application logs in the terminal
2. Verify all prerequisites are installed correctly
3. Ensure environment variables are properly configured
4. Check that all required services (MongoDB, Docker) are running
5. Create an issue on the GitHub repository with:
   - Error message
   - Steps to reproduce
   - Your environment (OS, Node version, etc.)

## Development Tips

### Hot Reloading

Both frontend and backend support hot reloading in development mode:
- Frontend changes will automatically refresh the browser
- Backend changes will automatically restart the server (via nodemon)

### Redux DevTools

Install Redux DevTools Extension for your browser:
- [Chrome](https://chrome.google.com/webstore/detail/redux-devtools/)
- [Firefox](https://addons.mozilla.org/en-US/firefox/addon/reduxdevtools/)

### API Testing

Use tools like Postman or Thunder Client to test API endpoints:
1. Import the API collection (if available)
2. Set the base URL to `http://localhost:5000`
3. Add JWT token in Authorization header: `Bearer <token>`

## Security Considerations

### Production Deployment

Before deploying to production:

1. **Change Default Credentials**
   - Change admin password immediately
   - Remove or change test student accounts
   - Update JWT_SECRET in `.env` to a secure random value

2. **Environment Variables**
   - Never commit `.env` to version control (already in `.gitignore`)
   - Use environment-specific configuration
   - Use strong, randomly generated secrets

3. **MongoDB Security**
   - Use MongoDB Atlas with IP whitelisting
   - Enable authentication (Atlas has this by default)
   - Use strong passwords with special characters (URL-encoded in connection string)
   - Enable regular automated backups
   - Rotate database credentials periodically

4. **HTTPS**
   - Use HTTPS in production (required)
   - Update CORS settings to only allow production domain
   - Use secure cookies for session management

5. **Docker Security**
   - Limit container resources (memory, CPU) - already configured
   - Use security options (no-new-privileges) - already configured
   - Regularly update base Docker images
   - Scan images for vulnerabilities

6. **Rate Limiting**
   - API rate limiting is already implemented
   - Adjust limits in `server.js` based on your needs
   - Consider adding IP-based rate limiting

7. **File Upload Security**
   - Validate file types and sizes (already implemented)
   - Scan uploaded files for malware
   - Store files outside web root
   - Use unique filenames to prevent overwrites

8. **Authentication & Authorization**
   - JWT tokens with short expiration (30m default)
   - Refresh tokens for extended sessions (7d default)
   - Role-based access control (Student/Admin)
   - Password hashing with bcryptjs

## License

This project is licensed under the ISC License - see the LICENSE file for details.

## Support

For support and questions:
- GitHub Issues: https://github.com/The-code-is-secret/APEX/issues
- Email: [Your support email]

---

**Version:** 1.0.0  
**Last Updated:** October 17, 2025
