#!/bin/bash

# Frontend Modernization Setup Script
# This script installs all required dependencies for the Tailwind CSS migration

echo "🚀 Starting Frontend Modernization Setup..."
echo ""

# Navigate to client directory
cd "$(dirname "$0")/../client" || exit

echo "📦 Installing core styling dependencies..."
npm install -D tailwindcss@^3.4.0 postcss@^8.4.0 autoprefixer@^10.4.0
npm install tailwind-merge class-variance-authority clsx

echo ""
echo "✨ Installing animation libraries..."
npm install gsap@latest framer-motion

echo ""
echo "🎨 Installing UI components..."
npm install lucide-react
npm install tailwindcss-animate

echo ""
echo "🔧 Installing shadcn/ui CLI and initializing..."
npx shadcn-ui@latest init -y

echo ""
echo "📚 Installing shadcn/ui components..."
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
npx shadcn-ui@latest add card
npx shadcn-ui@latest add select
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add table
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add avatar
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add sheet
npx shadcn-ui@latest add label

echo ""
echo "🎯 Installing React Bits..."
npm install react-bits

echo ""
echo "📝 Creating necessary directories..."
mkdir -p src/lib
mkdir -p src/hooks
mkdir -p src/constants
mkdir -p src/styles
mkdir -p src/components/ui

echo ""
echo "✅ Installation complete!"
echo ""
echo "📋 Next steps:"
echo "  1. Review the configuration files:"
echo "     - tailwind.config.js"
echo "     - postcss.config.js"
echo "     - src/styles/globals.css"
echo ""
echo "  2. Update src/index.js to import globals.css"
echo ""
echo "  3. Start migrating components following the analysis document"
echo ""
echo "  4. Run 'npm start' to test the setup"
echo ""
echo "🎉 Happy coding!"
