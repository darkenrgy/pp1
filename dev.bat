@echo off
REM ================================================================
REM SmartTask AI - DEVELOPMENT HELPER SCRIPT
REM ================================================================
REM This script provides development utilities:
REM   - Check server status
REM   - Install/update dependencies
REM   - Database management
REM   - Port checking
REM
REM Usage:
REM   1. Double-click this file
REM   2. Choose an option from the menu
REM ================================================================

setlocal enabledelayedexpansion
cd /d "%~dp0"

REM Colors for output
set "GREEN=[92m"
set "RED=[91m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "RESET=[0m"

:menu
cls
echo.
echo ========================================
echo   SmartTask AI - Dev Helper Menu
echo ========================================
echo.
echo 1. Check Server Status
echo 2. Install Python Dependencies
echo 3. Install Frontend Dependencies
echo 4. Reset Database
echo 5. View Backend Logs
echo 6. Check Available Ports
echo 7. Kill All Servers
echo 8. Exit
echo.
set /p choice="Enter your choice (1-8): "

if "%choice%"=="1" goto check_status
if "%choice%"=="2" goto install_python
if "%choice%"=="3" goto install_frontend
if "%choice%"=="4" goto reset_db
if "%choice%"=="5" goto view_logs
if "%choice%"=="6" goto check_ports
if "%choice%"=="7" goto kill_all
if "%choice%"=="8" exit /b 0

echo %RED%Invalid choice!%RESET%
timeout /t 2
goto menu

:check_status
cls
echo.
echo %BLUE%Checking Server Status...%RESET%
echo.

REM Check port 5000
netstat -ano | findstr :5000 >nul 2>&1
if !ERRORLEVEL! EQU 0 (
    echo %GREEN%✓ Backend (Port 5000): RUNNING%RESET%
) else (
    echo %RED%✗ Backend (Port 5000): STOPPED%RESET%
)

REM Check port 5173
netstat -ano | findstr :5173 >nul 2>&1
if !ERRORLEVEL! EQU 0 (
    echo %GREEN%✓ Frontend (Port 5173): RUNNING%RESET%
) else (
    echo %RED%✗ Frontend (Port 5173): STOPPED%RESET%
)

echo.
echo Database: 
if exist "data\smarttask.db" (
    for %%A in ("data\smarttask.db") do set size=%%~zA
    echo   Location: data\smarttask.db
    echo   Size: !size! bytes
) else (
    echo %YELLOW%   No database found%RESET%
)

echo.
pause
goto menu

:install_python
cls
echo.
echo %BLUE%Installing Python Dependencies...%RESET%
echo.

if not exist ".venv" (
    echo %YELLOW%Creating virtual environment...%RESET%
    python -m venv .venv
)

echo %YELLOW%Installing packages from requirements.txt...%RESET%
call .\.venv\Scripts\pip install -r backend\requirements.txt

echo.
echo %GREEN%✓ Python dependencies installed!%RESET%
echo.
pause
goto menu

:install_frontend
cls
echo.
echo %BLUE%Installing Frontend Dependencies...%RESET%
echo.

cd frontend
echo %YELLOW%Running: npm install%RESET%
call npm install

cd ..

echo.
echo %GREEN%✓ Frontend dependencies installed!%RESET%
echo.
pause
goto menu

:reset_db
cls
echo.
echo %YELLOW%WARNING: This will DELETE all tasks!%RESET%
echo.
set /p confirm="Type 'yes' to confirm: "

if /i "%confirm%"=="yes" (
    echo %BLUE%Stopping servers...%RESET%
    taskkill /F /IM python.exe >nul 2>&1
    taskkill /F /IM node.exe >nul 2>&1
    
    timeout /t 2 /nobreak
    
    echo %BLUE%Deleting database...%RESET%
    del "data\smarttask.db" >nul 2>&1
    
    echo %GREEN%✓ Database reset complete!%RESET%
    echo %YELLOW%Note: Servers have been stopped. Run start.bat to restart.%RESET%
) else (
    echo %YELLOW%Cancelled.%RESET%
)

echo.
pause
goto menu

:view_logs
cls
echo.
echo %BLUE%Viewing Latest Backend Logs...%RESET%
echo.

if exist "backend_log.txt" (
    type backend_log.txt | more
) else (
    echo %YELLOW%No logs found. Start backend first with start.bat%RESET%
)

echo.
pause
goto menu

:check_ports
cls
echo.
echo %BLUE%Available Server Ports:%RESET%
echo.

netstat -ano | findstr :5000 >nul 2>&1
if !ERRORLEVEL! EQU 0 (
    echo Port 5000: %RED%IN USE (Backend)%RESET%
) else (
    echo Port 5000: %GREEN%Available%RESET%
)

netstat -ano | findstr :5173 >nul 2>&1
if !ERRORLEVEL! EQU 0 (
    echo Port 5173: %RED%IN USE (Frontend)%RESET%
) else (
    echo Port 5173: %GREEN%Available%RESET%
)

echo.
echo %BLUE%All Network Connections on Development Ports:%RESET%
netstat -ano | findstr ":5000\|:5173"

echo.
pause
goto menu

:kill_all
cls
echo.
echo %YELLOW%Killing all servers...%RESET%
echo.

taskkill /F /IM python.exe >nul 2>&1
taskkill /F /IM node.exe >nul 2>&1

timeout /t 2 /nobreak

echo %GREEN%✓ All servers stopped!%RESET%
echo.
pause
goto menu
