@echo off
REM ================================================================
REM SmartTask AI - START SERVER SCRIPT
REM ================================================================
REM This script starts both backend and frontend servers
REM
REM Requirements:
REM   - Python 3.7+ with virtual environment (.venv)
REM   - Node.js with npm
REM   - Ports 5000 (backend) and 5173 (frontend) available
REM
REM Usage:
REM   1. Double-click this file to start both servers
REM   2. Or run: start.bat
REM ================================================================

setlocal enabledelayedexpansion
cd /d "%~dp0"

REM Colors for output (Windows 10+)
set "GREEN=[92m"
set "RED=[91m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "RESET=[0m"

echo.
echo ========================================
echo   SmartTask AI - Starting Servers
echo ========================================
echo.

REM Check if virtual environment exists
if not exist ".venv" (
    echo %RED%ERROR: Python virtual environment not found!%RESET%
    echo Please run: python -m venv .venv
    pause
    exit /b 1
)

REM Check if frontend node_modules exists
if not exist "frontend\node_modules" (
    echo %YELLOW%WARNING: Frontend dependencies missing%RESET%
    echo Installing: npm install in frontend/
    cd frontend
    call npm install
    cd ..
)

echo.
echo %BLUE%[1/2] Starting Backend Server (Port 5000)...%RESET%
start "SmartTask Backend" cmd /k ".\.venv\Scripts\python.exe backend/app.py"

REM Wait for backend to start
timeout /t 3 /nobreak

echo %BLUE%[2/2] Starting Frontend Server (Port 5173)...%RESET%
start "SmartTask Frontend" cmd /k "cd frontend && npm run dev"

timeout /t 3 /nobreak

echo.
echo %GREEN%========================================%RESET%
echo %GREEN%   Servers Started Successfully! ✓%RESET%
echo %GREEN%========================================%RESET%
echo.
echo Frontend:  http://localhost:5173
echo Backend:   http://localhost:5000/api
echo Health:    http://localhost:5000/api/health
echo.
echo %YELLOW%To stop servers:%RESET%
echo   1. Run: shutdown.bat
echo   2. Or close the terminal windows manually
echo.
echo %YELLOW%Demo Controls:%RESET%
echo   Ctrl+Shift+D  = Toggle demo panel
echo   Ctrl+Shift+L  = Load demo data
echo   Ctrl+Shift+C  = Clear demo data
echo.

pause
