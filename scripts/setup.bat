@echo off
setlocal

pushd "%~dp0\.."

echo ================================================
echo    APEX Local Setup
echo ================================================
echo.

echo Checking prerequisites...

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed.
    echo Install Node.js and rerun this script.
    popd
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo OK: Node.js %NODE_VERSION%

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: npm is not installed.
    popd
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo OK: npm %NPM_VERSION%

where docker >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Warning: Docker is not installed.
    echo That is fine if you plan to use TERMINAL_BACKEND=vm.
)

echo.
echo Installing root dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo Error: Failed to install root dependencies.
    popd
    pause
    exit /b 1
)

echo.
echo Installing server and client dependencies...
call npm run install:all
if %ERRORLEVEL% NEQ 0 (
    echo Error: Failed to install application dependencies.
    popd
    pause
    exit /b 1
)

echo.
echo Preparing environment...
if not exist "server\.env" (
    copy "server\.env.example" "server\.env" >nul
    echo Created server\.env from server\.env.example
) else (
    echo server\.env already exists, leaving it unchanged
)

if not exist "uploads" (
    mkdir "uploads"
)
echo Ensured uploads\ exists

echo.
echo ================================================
echo Next steps
echo ================================================
echo 1. Edit server\.env
echo 2. If using Docker, set TERMINAL_BACKEND=docker and build the image:
echo    docker build -t apex-dev-env:latest -f docker/Dockerfile .
echo 3. If using MongoDB Atlas, optionally verify connectivity:
echo    node server/scripts/test-connection.js
echo 4. Seed the initial data:
echo    npm run setup
echo 5. Start the application:
echo    npm run dev:full
echo.
echo Configure SEED_ADMIN_USERNAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD
echo in server/.env before npm run setup if an initial admin is required.
echo.
echo For detailed instructions, see docs/LOCAL_DEVELOPMENT.md
echo.

popd
pause
endlocal
