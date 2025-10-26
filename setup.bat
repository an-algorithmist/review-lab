@echo off
REM APEX Project - Quick Setup Script for Windows
REM This script automates the initial setup of the APEX project

echo ================================================
echo    APEX Project Management System Setup
echo ================================================
echo.

REM Check if Node.js is installed
echo Checking prerequisites...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed.
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js installed: %NODE_VERSION%

REM Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not installed.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [OK] npm installed: %NPM_VERSION%

REM Check if MongoDB is installed
where mongod >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] MongoDB may not be installed or not in PATH
    echo Please ensure MongoDB is installed and running.
)

REM Check if Docker is installed
where docker >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Docker is not installed.
    echo Terminal functionality will not work without Docker.
    echo Please install Docker from https://www.docker.com/
)

echo.
echo ================================================
echo Installing dependencies...
echo ================================================

REM Install server dependencies
echo Installing server dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install server dependencies
    pause
    exit /b 1
)
echo [OK] Server dependencies installed

REM Install client dependencies
echo Installing client dependencies...
cd client
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install client dependencies
    pause
    exit /b 1
)
cd ..
echo [OK] Client dependencies installed

echo.
echo ================================================
echo Setting up environment...
echo ================================================

REM Create .env file if it doesn't exist
if not exist .env (
    echo Creating .env file from template...
    copy .env.example .env
    echo [OK] .env file created
    echo [WARNING] Please edit .env file with your configuration
) else (
    echo .env file already exists, skipping...
)

REM Create uploads directory if it doesn't exist
if not exist uploads (
    echo Creating uploads directory...
    mkdir uploads
    echo [OK] Uploads directory created
)

echo.
echo ================================================
echo Setup database...
echo ================================================
echo Run the following command to create admin user:
echo node server/scripts/setup.js
echo.
echo Default admin credentials will be:
echo   Username: admin
echo   Email: admin@apex.com
echo   Password: admin123
echo.

echo ================================================
echo          Setup Complete!
echo ================================================
echo.
echo Next steps:
echo 1. Edit .env file with your configuration
echo 2. Ensure MongoDB is running
echo 3. Run: node server/scripts/setup.js (to create admin user)
echo 4. Start the application:
echo    - Both: npm run dev-full
echo    - Or separately:
echo      Terminal 1: npm run dev
echo      Terminal 2: npm run client
echo.
echo For detailed instructions, see SETUP_GUIDE.md
echo ================================================
echo.
pause
