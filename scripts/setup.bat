@echo off
setlocal EnableExtensions EnableDelayedExpansion

REM =========================
REM SmartTask AI Setup Script
REM =========================

REM ANSI color support (Windows 10+ terminals)
for /f %%a in ('echo prompt $E^| cmd') do set "ESC=%%a"
set "GREEN=%ESC%[92m"
set "RED=%ESC%[91m"
set "YELLOW=%ESC%[93m"
set "BLUE=%ESC%[94m"
set "NC=%ESC%[0m"

set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%.."
set "BACKEND_DIR=%PROJECT_ROOT%\backend"
set "FRONTEND_DIR=%PROJECT_ROOT%\frontend"
set "DATA_DIR=%PROJECT_ROOT%\data"

call :step "Checking system requirements"

where python >nul 2>nul
IF ERRORLEVEL 1 (
	call :error "Python 3.10+ is required but was not found in PATH."
	exit /b 1
)

where node >nul 2>nul
IF ERRORLEVEL 1 (
	call :error "Node.js 18+ is required but was not found in PATH."
	exit /b 1
)

where git >nul 2>nul
IF ERRORLEVEL 1 (
	call :error "Git is required but was not found in PATH."
	exit /b 1
)

for /f "delims=" %%v in ('python -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"') do set "PY_VER=%%v"
for /f "tokens=1,2 delims=." %%a in ("%PY_VER%") do (
	set "PY_MAJOR=%%a"
	set "PY_MINOR=%%b"
)

if %PY_MAJOR% LSS 3 (
	call :error "Python 3.10+ required. Found %PY_VER%."
	exit /b 1
)
if %PY_MAJOR% EQU 3 if %PY_MINOR% LSS 10 (
	call :error "Python 3.10+ required. Found %PY_VER%."
	exit /b 1
)

for /f "delims=" %%v in ('node -v') do set "NODE_VER_RAW=%%v"
set "NODE_VER=%NODE_VER_RAW:v=%"
for /f "tokens=1 delims=." %%a in ("%NODE_VER%") do set "NODE_MAJOR=%%a"

if %NODE_MAJOR% LSS 18 (
	call :error "Node.js 18+ required. Found %NODE_VER_RAW%."
	exit /b 1
)

call :success "System requirements satisfied (Python %PY_VER%, Node %NODE_VER_RAW%)"

call :step "Creating data directory structure"
if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"
IF ERRORLEVEL 1 (
	call :error "Failed to create data directory: %DATA_DIR%"
	exit /b 1
)
call :success "Data directory ready"

call :step "Setting up backend"
if not exist "%BACKEND_DIR%" (
	call :error "Backend directory not found: %BACKEND_DIR%"
	exit /b 1
)

pushd "%BACKEND_DIR%"

python -m venv .venv
IF ERRORLEVEL 1 (
	popd
	call :error "Failed to create Python virtual environment."
	exit /b 1
)
call :success "Virtual environment created"

call ".venv\Scripts\activate.bat"
IF ERRORLEVEL 1 (
	popd
	call :error "Failed to activate virtual environment."
	exit /b 1
)
call :success "Virtual environment activated"

python -m pip install --upgrade pip setuptools wheel
IF ERRORLEVEL 1 (
	popd
	call :error "Failed to upgrade pip tooling."
	exit /b 1
)

pip install -r requirements.txt
IF ERRORLEVEL 1 (
	popd
	call :error "Failed to install backend dependencies."
	exit /b 1
)
call :success "Backend dependencies installed"

python -m spacy download en_core_web_sm
IF ERRORLEVEL 1 (
	popd
	call :error "Failed to download SpaCy model (en_core_web_sm)."
	exit /b 1
)
call :success "SpaCy model downloaded"

if exist ".env.example" (
	if not exist ".env" (
		copy ".env.example" ".env" >nul
		IF ERRORLEVEL 1 (
			popd
			call :error "Failed to create backend .env from .env.example."
			exit /b 1
		)
		call :success "Created backend .env from .env.example"
	) else (
		call :warn "backend\.env already exists; skipped copy"
	)
) else (
	call :warn "backend\.env.example not found; skipped .env creation"
)

popd

call :step "Setting up frontend"
if not exist "%FRONTEND_DIR%" (
	call :error "Frontend directory not found: %FRONTEND_DIR%"
	exit /b 1
)

pushd "%FRONTEND_DIR%"

npm install
IF ERRORLEVEL 1 (
	popd
	call :error "Failed to install frontend dependencies."
	exit /b 1
)
call :success "Frontend dependencies installed"

if not exist ".env" (
	>".env" echo VITE_API_BASE_URL=http://localhost:5000/api
	IF ERRORLEVEL 1 (
		popd
		call :error "Failed to create frontend .env file."
		exit /b 1
	)
	call :success "Created frontend .env"
) else (
	call :warn "frontend\.env already exists; skipped creation"
)

popd

echo.
call :success "SmartTask AI setup complete"
echo.
echo %GREEN%Next steps:%NC%
echo 1^) Start backend:
echo    cd backend
echo    .venv\Scripts\activate
echo    python app.py
echo.
echo 2^) Start frontend ^(new terminal^):
echo    cd frontend
echo    npm run dev
echo.
echo 3^) Open app: http://localhost:5173
exit /b 0

:step
echo %BLUE%[STEP]%NC% %~1
exit /b 0

:success
echo %GREEN%[OK]%NC% %~1
exit /b 0

:warn
echo %YELLOW%[WARN]%NC% %~1
exit /b 0

:error
echo %RED%[ERROR]%NC% %~1
exit /b 0
