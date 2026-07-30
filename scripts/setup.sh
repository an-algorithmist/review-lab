#!/bin/bash

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVER_ENV="$ROOT_DIR/server/.env"
SERVER_ENV_EXAMPLE="$ROOT_DIR/server/.env.example"

echo "================================================"
echo "   APEX Local Setup"
echo "================================================"
echo

cd "$ROOT_DIR"

echo "Checking prerequisites..."

if ! command -v node >/dev/null 2>&1; then
    echo "Error: Node.js is not installed."
    echo "Install Node.js and rerun this script."
    exit 1
fi
echo "OK: Node.js $(node -v)"

if ! command -v npm >/dev/null 2>&1; then
    echo "Error: npm is not installed."
    exit 1
fi
echo "OK: npm $(npm -v)"

if ! command -v docker >/dev/null 2>&1; then
    echo "Warning: Docker is not installed."
    echo "Provide MongoDB and Ollama yourself, or install Docker for local infrastructure."
fi

echo
echo "Installing root dependencies..."
npm install

echo
echo "Installing server and client dependencies..."
npm run install:all

echo
echo "Preparing environment..."
if [ ! -f "$SERVER_ENV" ]; then
    cp "$SERVER_ENV_EXAMPLE" "$SERVER_ENV"
    echo "Created server/.env from server/.env.example"
else
    echo "server/.env already exists, leaving it unchanged"
fi

mkdir -p "$ROOT_DIR/uploads"
echo "Ensured uploads/ exists"

echo
echo "================================================"
echo "Next steps"
echo "================================================"
echo "1. Edit server/.env"
echo "2. Start local MongoDB and Ollama:"
echo "   docker compose up -d mongodb ollama"
echo "   docker compose exec ollama ollama pull qwen2.5-coder:1.5b"
echo "3. Prepare libvirt and the VM base image using docs/VM_HOST_SETUP.md"
echo "4. If using MongoDB Atlas, optionally verify connectivity:"
echo "   node server/scripts/test-connection.js"
echo "5. Initialize storage and optionally seed the admin configured by SEED_ADMIN_*:"
echo "   npm run setup"
echo "6. Start the application:"
echo "   npm run dev:full"
echo
echo "For detailed instructions, see docs/LOCAL_DEVELOPMENT.md"
