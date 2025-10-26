# APEX - Project Management System

![License](https://img.shields.io/badge/license-ISC-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen)
![MongoDB](https://img.shields.io/badge/MongoDB-4.4%2B-green)
![Docker](https://img.shields.io/badge/Docker-required-blue)

A comprehensive Student Project Management System with an interactive terminal interface built with MERN stack (MongoDB, Express.js, React, Node.js).

## 🚀 Features

- **Student Portal**: Submit projects with LaTeX documentation and source code
- **Admin Dashboard**: Review and manage submitted projects
- **Interactive Terminal**: Docker-based web terminal for project testing
- **Real-time Communication**: WebSocket support via Socket.IO
- **Authentication**: JWT-based secure authentication
- **Role-Based Access**: Separate interfaces for students and administrators
- **File Management**: Upload, download, and manage project files

## 📋 Prerequisites

- Node.js (v14.x or higher)
- MongoDB Atlas account (FREE) - [Sign up here](https://www.mongodb.com/cloud/atlas/register)
  - OR MongoDB locally (v4.4 or higher)
- Docker (for terminal functionality)
- npm or yarn

## 🛠️ Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/The-code-is-secret/APEX.git
cd APEX
```

### 2. Install dependencies

```bash
# Install server dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your configuration (MongoDB URI, JWT secret, etc.)

**For MongoDB Atlas Setup:** See [MongoDB Atlas Quick Start](MONGODB_ATLAS_QUICK_START.md) (Recommended - takes 15 minutes)

**For Local MongoDB:** Use `mongodb://localhost:27017/project-management`

### 4. Set up the database and create admin user

```bash
node server/scripts/setup.js
```

### 5. Run the application

```bash
# Run both client and server
npm run dev-full

# Or run separately:
# Terminal 1 - Server
npm run dev

# Terminal 2 - Client
npm run client
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## 📖 Documentation

### Setup Guides
- **[Quick Start with MongoDB Atlas](MONGODB_ATLAS_QUICK_START.md)** - 15-minute setup guide (Recommended)
- **[Detailed MongoDB Atlas Guide](MONGODB_ATLAS_SETUP_GUIDE.md)** - Complete setup with troubleshooting
- **[Full Setup Guide](SETUP_GUIDE.md)** - Detailed local setup instructions
- **[Quick Reference](QUICK_REFERENCE.md)** - Commands and API reference

### Additional Resources
For detailed setup instructions, configuration options, and troubleshooting, please see the documentation links above.

## 🏗️ Project Structure

```
APEX/
├── client/           # React frontend application
├── server/           # Express backend API
├── docker/           # Docker configuration
├── uploads/          # File uploads (created at runtime)
└── docker-compose.yml # Docker Compose configuration
```

## 🔑 Default Admin Credentials

After running the setup script:
- **Username**: `admin`
- **Email**: `admin@apex.com`
- **Password**: `admin123`

⚠️ **Please change the default password after first login!**

## 🐳 Docker Support

Run the entire stack using Docker Compose:

```bash
docker-compose up
```

## 🛡️ Security

- JWT-based authentication
- Password hashing with bcryptjs
- Helmet.js for HTTP headers security
- Rate limiting to prevent abuse
- Input validation and sanitization

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For detailed documentation and troubleshooting, see [SETUP_GUIDE.md](SETUP_GUIDE.md)

## 👥 Authors

- The-code-is-secret

## 🙏 Acknowledgments

- Built with the MERN stack
- Terminal functionality powered by xterm.js and Docker
- UI components from Material-UI

---

**Version**: 1.0.0  
**Last Updated**: October 17, 2025