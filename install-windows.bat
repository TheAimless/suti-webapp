@echo off
setlocal

echo === SuTi Education Web App — Windows Localhost Setup ===

where node >nul 2>nul
if errorlevel 1 (
  echo Error: Node.js is not installed. Please install Node.js 24 LTS from https://nodejs.org/
  pause
  exit /b 1
)

where docker >nul 2>nul
if errorlevel 1 (
  echo Error: Docker Desktop is not installed or not in PATH. Please install and start Docker Desktop.
  pause
  exit /b 1
)

if not exist .env (
  copy .env.example .env >nul
  echo Created .env from .env.example
  echo Please set SQL_PASSWORD and SQL_ADMIN_PASSWORD in .env, then run this script again.
  pause
  exit /b 0
)

if not exist uploads mkdir uploads

echo Installing Node.js dependencies...
call npm install
if errorlevel 1 (
  echo Error: npm install failed.
  pause
  exit /b 1
)

echo Starting PostgreSQL database container...
docker compose up -d
if errorlevel 1 (
  echo Error: Failed to start Docker container. Make sure Docker Desktop is running and SQL_PASSWORD is set in .env.
  pause
  exit /b 1
)

echo Waiting 5 seconds for PostgreSQL to initialize...
timeout /t 5 /nobreak >nul

echo Building frontend bundle...
call npm run build
if errorlevel 1 (
  echo Error: Frontend build failed.
  pause
  exit /b 1
)

echo Starting SuTi Education Web App on http://localhost:3000 ...
set NODE_ENV=production
call npm start
pause
