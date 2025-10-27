@echo off
REM Frontend Modernization Setup Script for Windows
REM This script installs all required dependencies for the Tailwind CSS migration

echo ========================================
echo   Frontend Modernization Setup
echo ========================================
echo.

REM Navigate to client directory
cd "%~dp0..\client"

echo Installing core styling dependencies...
call npm install -D tailwindcss@^3.4.0 postcss@^8.4.0 autoprefixer@^10.4.0
call npm install tailwind-merge class-variance-authority clsx

echo.
echo Installing animation libraries...
call npm install gsap@latest framer-motion

echo.
echo Installing UI components...
call npm install lucide-react
call npm install tailwindcss-animate

echo.
echo Installing shadcn/ui CLI and initializing...
call npx shadcn-ui@latest init -y

echo.
echo Installing shadcn/ui components...
call npx shadcn-ui@latest add button
call npx shadcn-ui@latest add input
call npx shadcn-ui@latest add card
call npx shadcn-ui@latest add select
call npx shadcn-ui@latest add dialog
call npx shadcn-ui@latest add tabs
call npx shadcn-ui@latest add table
call npx shadcn-ui@latest add toast
call npx shadcn-ui@latest add dropdown-menu
call npx shadcn-ui@latest add avatar
call npx shadcn-ui@latest add badge
call npx shadcn-ui@latest add sheet
call npx shadcn-ui@latest add label

echo.
echo Installing React Bits...
call npm install react-bits

echo.
echo Creating necessary directories...
if not exist "src\lib" mkdir src\lib
if not exist "src\hooks" mkdir src\hooks
if not exist "src\constants" mkdir src\constants
if not exist "src\styles" mkdir src\styles
if not exist "src\components\ui" mkdir src\components\ui

echo.
echo ========================================
echo   Installation Complete!
echo ========================================
echo.
echo Next steps:
echo   1. Review the configuration files
echo   2. Update src/index.js to import globals.css
echo   3. Start migrating components
echo   4. Run 'npm start' to test the setup
echo.
pause
