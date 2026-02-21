#!/usr/bin/env python3
"""Run SmartTask AI backend and frontend together for local development."""

from __future__ import annotations

import os
import signal
import subprocess
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
FRONTEND_DIR = PROJECT_ROOT / "frontend"


def resolve_backend_python() -> str:
    """Use project venv python if available, else fall back to current python."""
    windows_python = PROJECT_ROOT / ".venv" / "Scripts" / "python.exe"
    unix_python = PROJECT_ROOT / ".venv" / "bin" / "python"

    if windows_python.exists():
        return str(windows_python)
    if unix_python.exists():
        return str(unix_python)
    return sys.executable


def main() -> int:
    backend_python = resolve_backend_python()

    backend_cmd = [backend_python, "app.py"]
    frontend_cmd = ["npm", "run", "dev"]

    print("🚀 Starting SmartTask AI dev stack...")
    print(f"- Backend command: {' '.join(backend_cmd)}")
    print(f"- Frontend command: {' '.join(frontend_cmd)}")
    print()

    backend_proc = subprocess.Popen(backend_cmd, cwd=str(BACKEND_DIR))
    frontend_proc = subprocess.Popen(frontend_cmd, cwd=str(FRONTEND_DIR), shell=os.name == "nt")

    def shutdown(*_args):
        print("\n🛑 Stopping dev stack...")
        for proc in (backend_proc, frontend_proc):
            if proc.poll() is None:
                proc.terminate()
        for proc in (backend_proc, frontend_proc):
            try:
                proc.wait(timeout=8)
            except subprocess.TimeoutExpired:
                proc.kill()
        raise SystemExit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    try:
        while True:
            if backend_proc.poll() is not None:
                print("❌ Backend process exited. Stopping frontend...")
                if frontend_proc.poll() is None:
                    frontend_proc.terminate()
                return backend_proc.returncode or 1
            if frontend_proc.poll() is not None:
                print("❌ Frontend process exited. Stopping backend...")
                if backend_proc.poll() is None:
                    backend_proc.terminate()
                return frontend_proc.returncode or 1
    finally:
        for proc in (backend_proc, frontend_proc):
            if proc.poll() is None:
                proc.terminate()


if __name__ == "__main__":
    raise SystemExit(main())
