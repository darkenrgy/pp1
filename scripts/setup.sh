#!/bin/bash

set -euo pipefail


RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_step() {
	echo -e "${BLUE}▶${NC} $1"
}

print_success() {
	echo -e "${GREEN}✅ $1${NC}"
}

print_warn() {
	echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
	echo -e "${RED}❌ $1${NC}"
}

fail() {
	print_error "$1"
	exit 1
}

trap 'print_error "Setup failed at line $LINENO"' ERR

# Script paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"
DATA_DIR="$PROJECT_ROOT/data"

version_ge() {
	# Returns success if version $1 >= version $2
	[ "$(printf '%s\n' "$2" "$1" | sort -V | head -n1)" = "$2" ]
}

require_command() {
	local cmd="$1"
	local name="$2"
	command -v "$cmd" >/dev/null 2>&1 || fail "$name is required but not installed."
}

extract_python_version() {
	python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}")'
}

extract_node_version() {
	node -v | sed 's/^v//'
}

print_step "Checking system requirements"
require_command python3 "Python 3.10+"
require_command node "Node.js 18+"
require_command git "Git"

PY_VERSION="$(extract_python_version)"
NODE_VERSION="$(extract_node_version)"

version_ge "$PY_VERSION" "3.10.0" || fail "Python 3.10+ required (found $PY_VERSION)."
version_ge "$NODE_VERSION" "18.0.0" || fail "Node.js 18+ required (found $NODE_VERSION)."

print_success "System requirements satisfied (Python $PY_VERSION, Node.js $NODE_VERSION)"

print_step "Preparing data directory structure"
mkdir -p "$DATA_DIR"
print_success "Data directory ready at $DATA_DIR"

print_step "Setting up backend"
[ -d "$BACKEND_DIR" ] || fail "Backend directory not found: $BACKEND_DIR"
cd "$BACKEND_DIR"

python3 -m venv .venv
print_success "Virtual environment created"

# shellcheck disable=SC1091
source .venv/bin/activate
print_success "Virtual environment activated"

python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
print_success "Backend dependencies installed"

python -m spacy download en_core_web_sm
print_success "SpaCy model downloaded (en_core_web_sm)"

if [ -f .env.example ]; then
	if [ ! -f .env ]; then
		cp .env.example .env
		print_success "Created backend .env from .env.example"
	else
		print_warn "backend/.env already exists; skipped copy"
	fi
else
	print_warn "backend/.env.example not found; skipping .env creation"
fi

print_step "Setting up frontend"
[ -d "$FRONTEND_DIR" ] || fail "Frontend directory not found: $FRONTEND_DIR"
cd "$FRONTEND_DIR"

npm install
print_success "Frontend dependencies installed"

if [ ! -f .env ]; then
	cat > .env << 'EOF'
VITE_API_BASE_URL=http://localhost:5000/api
EOF
	print_success "Created frontend .env"
else
	print_warn "frontend/.env already exists; skipped creation"
fi

print_success "SmartTask AI setup complete"
echo
echo -e "${GREEN}Next steps:${NC}"
echo "1) Start backend:"
echo "   cd backend"
echo "   source .venv/bin/activate"
echo "   python app.py"
echo
echo "2) Start frontend (new terminal):"
echo "   cd frontend"
echo "   npm run dev"
echo
echo "3) Open app: http://localhost:5173"
