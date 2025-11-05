#!/bin/bash
# Helper script to start development servers with correct VM networking configuration
# This script automatically detects the project type and starts the server with host 0.0.0.0

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== APEX VM Development Server Starter ===${NC}"
echo ""

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: package.json not found in current directory${NC}"
    echo "Please cd to your project directory first"
    exit 1
fi

# Detect project type and dev command
PROJECT_TYPE="unknown"
DEV_COMMAND=""
PORT=5173

if [ -f "vite.config.js" ] || [ -f "vite.config.ts" ]; then
    PROJECT_TYPE="vite"
    PORT=5173
    DEV_COMMAND="npm run dev -- --host 0.0.0.0 --port 5173"
    
elif grep -q "\"react-scripts\"" package.json; then
    PROJECT_TYPE="create-react-app"
    PORT=3000
    DEV_COMMAND="HOST=0.0.0.0 PORT=3000 npm start"
    
elif grep -q "\"next\"" package.json; then
    PROJECT_TYPE="nextjs"
    PORT=3001
    DEV_COMMAND="npm run dev -- -H 0.0.0.0 -p 3001"
    
elif grep -q "\"@angular/cli\"" package.json; then
    PROJECT_TYPE="angular"
    PORT=4200
    DEV_COMMAND="npm start -- --host 0.0.0.0 --port 4200"
    
elif grep -q "\"vue-cli-service\"" package.json; then
    PROJECT_TYPE="vue-cli"
    PORT=8080
    DEV_COMMAND="npm run serve -- --host 0.0.0.0 --port 8080"
    
else
    # Try to detect from dev script
    if grep -q "\"dev\":" package.json; then
        PROJECT_TYPE="generic-node"
        PORT=3000
        echo -e "${YELLOW}Warning: Could not auto-detect project type${NC}"
        echo -e "${YELLOW}Attempting to run: npm run dev${NC}"
        echo ""
        echo -e "${YELLOW}Note: You may need to configure your dev server manually to use:${NC}"
        echo -e "${YELLOW}  - host: 0.0.0.0 (not 127.0.0.1)${NC}"
        echo -e "${YELLOW}  - port: $PORT${NC}"
        DEV_COMMAND="npm run dev"
    else
        echo -e "${RED}Error: Could not detect project type or dev command${NC}"
        echo "Supported project types: Vite, Create React App, Next.js, Angular, Vue CLI"
        exit 1
    fi
fi

echo -e "${GREEN}Detected project type: $PROJECT_TYPE${NC}"
echo -e "${GREEN}Port: $PORT${NC}"
echo -e "${GREEN}Command: $DEV_COMMAND${NC}"
echo ""

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}node_modules not found. Installing dependencies...${NC}"
    npm install
    echo ""
fi

# Additional configuration for specific project types
if [ "$PROJECT_TYPE" = "vite" ]; then
    # Check if vite.config already has host setting
    if [ -f "vite.config.js" ]; then
        if ! grep -q "host:" vite.config.js; then
            echo -e "${YELLOW}Tip: Add 'host: \"0.0.0.0\"' to your vite.config.js for persistent configuration${NC}"
            echo ""
        fi
    fi
fi

# Warn about port mapping
echo -e "${BLUE}Port Mapping Information:${NC}"
case $PORT in
    5173) echo -e "  VM port ${GREEN}5173${NC} → Host port ${GREEN}50000${NC}" ;;
    3000) echo -e "  VM port ${GREEN}3000${NC} → Host port ${GREEN}50001${NC}" ;;
    3001) echo -e "  VM port ${GREEN}3001${NC} → Host port ${GREEN}50002${NC}" ;;
    8000) echo -e "  VM port ${GREEN}8000${NC} → Host port ${GREEN}50003${NC}" ;;
    8080) echo -e "  VM port ${GREEN}8080${NC} → Host port ${GREEN}50004${NC}" ;;
    4200) echo -e "  VM port ${GREEN}4200${NC} → Host port ${GREEN}50005${NC}" ;;
    5000) echo -e "  VM port ${GREEN}5000${NC} → Host port ${GREEN}50006${NC}" ;;
    *) echo -e "  ${YELLOW}Warning: Port $PORT may not be proxied${NC}" ;;
esac
echo -e "${BLUE}Access your app in the IDE Preview tab${NC}"
echo ""

# Start the server
echo -e "${GREEN}Starting development server...${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}"
echo ""

# Execute the command
eval $DEV_COMMAND


