@echo off
REM ================================================================
REM SmartTask AI - SHUTDOWN SERVER SCRIPT
REM ================================================================
REM This script stops both backend and frontend servers safely
REM
REM Usage:
REM   1. Double-click this file to stop servers
REM   2. Or run: shutdown.bat
REM ================================================================

setlocal enabledelayedexpansion
cd /d "%~dp0"

REM Colors for output
set "GREEN=[92m"
set "RED=[91m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "RESET=[0m"

echo.
echo ========================================
echo   SmartTask AI - Stopping Servers
echo ========================================
echo.

REM Kill Node.js processes (Frontend)
echo %BLUE%[1/2] Stopping Frontend Server...%RESET%
taskkill /F /IM node.exe /FI "WINDOWTITLE eq SmartTask Frontend" >nul 2>&1
if !ERRORLEVEL! EQU 0 (
    echo %GREEN%✓ Frontend stopped%RESET%
) else (
    echo %YELLOW%⚠ Frontend already stopped%RESET%
)

timeout /t 1 /nobreak

REM Kill Python processes (Backend)
echo %BLUE%[2/2] Stopping Backend Server...%RESET%
taskkill /F /IM python.exe /FI "WINDOWTITLE eq SmartTask Backend" >nul 2>&1
if !ERRORLEVEL! EQU 0 (
    echo %GREEN%✓ Backend stopped%RESET%
) else (
    echo %YELLOW%⚠ Backend already stopped%RESET%
)

timeout /t 1 /nobreak

echo.
echo %GREEN%========================================%RESET%
echo %GREEN%   Servers Stopped Successfully! ✓%RESET%
echo %GREEN%========================================%RESET%
echo.
echo To start servers again, run: start.bat
echo.

pause
