#!/bin/bash

# APEX Project - Quick Setup Script
# This script automates the initial setup of the APEX project

echo "================================================"
echo "   APEX Project Management System Setup"
echo "================================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Node.js is installed
echo "Checking prerequisites..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed.${NC}"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v)
echo -e "${GREEN}✓ Node.js installed: $NODE_VERSION${NC}"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed.${NC}"
    exit 1
fi

NPM_VERSION=$(npm -v)
echo -e "${GREEN}✓ npm installed: $NPM_VERSION${NC}"

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo -e "${YELLOW}⚠ Warning: MongoDB may not be installed or not in PATH${NC}"
    echo "Please ensure MongoDB is installed and running."
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}⚠ Warning: Docker is not installed.${NC}"
    echo "Terminal functionality will not work without Docker."
    echo "Please install Docker from https://www.docker.com/"
fi

echo ""
echo "================================================"
echo "Installing dependencies..."
echo "================================================"

# Install server dependencies
echo "Installing server dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}Error: Failed to install server dependencies${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Server dependencies installed${NC}"

# Install client dependencies
echo "Installing client dependencies..."
cd client
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}Error: Failed to install client dependencies${NC}"
    exit 1
fi
cd ..
echo -e "${GREEN}✓ Client dependencies installed${NC}"

echo ""
echo "================================================"
echo "Setting up environment..."
echo "================================================"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo -e "${GREEN}✓ .env file created${NC}"
    echo -e "${YELLOW}⚠ Please edit .env file with your configuration${NC}"
else
    echo -e "${YELLOW}.env file already exists, skipping...${NC}"
fi

# Create uploads directory if it doesn't exist
if [ ! -d "uploads" ]; then
    echo "Creating uploads directory..."
    mkdir uploads
    echo -e "${GREEN}✓ Uploads directory created${NC}"
fi

echo ""
echo "================================================"
echo "Setup database..."
echo "================================================"
echo "Run the following command to create admin user:"
echo -e "${GREEN}node server/scripts/setup.js${NC}"
echo ""
echo "Default admin credentials will be:"
echo "  Username: admin"
echo "  Email: admin@apex.com"
echo "  Password: admin123"
echo ""

echo "================================================"
echo "         Setup Complete!"
echo "================================================"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your configuration"
echo "2. Ensure MongoDB is running"
echo "3. Run: node server/scripts/setup.js (to create admin user)"
echo "4. Start the application:"
echo "   - Both: npm run dev-full"
echo "   - Or separately:"
echo "     Terminal 1: npm run dev"
echo "     Terminal 2: npm run client"
echo ""
echo "For detailed instructions, see SETUP_GUIDE.md"
echo "================================================"
