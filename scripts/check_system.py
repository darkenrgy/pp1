#!/usr/bin/env python3
"""System requirement checker for SmartTask AI.

Checks runtime/tooling prerequisites and key project resources:
- Python / Node.js / npm / Git versions
- Disk space and memory recommendations
- Core Python package imports
- SpaCy model availability
- Database directory presence
"""

from __future__ import annotations

import importlib
import platform
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Optional, Tuple


class Colors:
    GREEN = "\033[92m"
    RED = "\033[91m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    NC = "\033[0m"


def colorize(text: str, color: str) -> str:
    return f"{color}{text}{Colors.NC}"


def parse_version(text: str) -> Optional[Tuple[int, ...]]:
    """Extract semantic-ish version tuple from command output."""
    match = re.search(r"(\d+)\.(\d+)(?:\.(\d+))?", text)
    if not match:
        return None
    major = int(match.group(1))
    minor = int(match.group(2))
    patch = int(match.group(3)) if match.group(3) is not None else 0
    return major, minor, patch


def run_command(command: list[str]) -> Tuple[bool, str]:
    """Run a command and return success flag + combined output."""
    try:
        result = subprocess.run(command, capture_output=True, text=True, check=False)
        output = (result.stdout or "").strip() or (result.stderr or "").strip()
        return result.returncode == 0, output
    except FileNotFoundError:
        return False, "Command not found"
    except Exception as exc:  # pragma: no cover - defensive
        return False, str(exc)


def bytes_to_gb(value: int) -> float:
    return value / (1024 ** 3)


def print_header(title: str) -> None:
    print(colorize(f"\n=== {title} ===", Colors.BLUE))


def main() -> int:
    passed = 0
    failed = 0
    warned = 0

    def ok(message: str) -> None:
        nonlocal passed
        passed += 1
        print(colorize(f"✅ {message}", Colors.GREEN))

    def fail(message: str) -> None:
        nonlocal failed
        failed += 1
        print(colorize(f"❌ {message}", Colors.RED))

    def warn(message: str) -> None:
        nonlocal warned
        warned += 1
        print(colorize(f"⚠️  {message}", Colors.YELLOW))

    print_header("SmartTask AI System Check")
    print(f"Platform: {platform.system()} {platform.release()} ({platform.machine()})")

    print_header("Runtime & Tooling")

    py_version = sys.version_info
    if (py_version.major, py_version.minor) >= (3, 10):
        ok(f"Python version {py_version.major}.{py_version.minor}.{py_version.micro} (>= 3.10)")
    else:
        fail(
            f"Python version {py_version.major}.{py_version.minor}.{py_version.micro} is below 3.10"
        )

    node_ok, node_output = run_command(["node", "--version"])
    if node_ok:
        node_version = parse_version(node_output)
        if node_version and node_version >= (18, 0, 0):
            ok(f"Node.js version {node_output} (>= 18)")
        elif node_version:
            fail(f"Node.js version {node_output} is below 18")
        else:
            fail(f"Unable to parse Node.js version output: {node_output}")
    else:
        fail(f"Node.js not available: {node_output}")

    npm_ok, npm_output = run_command(["npm", "--version"])
    if npm_ok:
        npm_version = parse_version(npm_output)
        if npm_version:
            ok(f"npm version {npm_output}")
        else:
            warn(f"npm detected but version could not be parsed: {npm_output}")
    else:
        fail(f"npm not available: {npm_output}")

    git_ok, git_output = run_command(["git", "--version"])
    if git_ok:
        git_version = parse_version(git_output)
        if git_version:
            ok(f"Git version {git_output}")
        else:
            warn(f"Git detected but version could not be parsed: {git_output}")
    else:
        fail(f"Git not available: {git_output}")

    print_header("System Resources")

    try:
        usage = shutil.disk_usage(Path.cwd().anchor or "/")
        free_gb = bytes_to_gb(usage.free)
        if free_gb >= 10:
            ok(f"Available disk space: {free_gb:.2f} GB (>= 10 GB)")
        else:
            fail(f"Low disk space: {free_gb:.2f} GB available (< 10 GB)")
    except Exception as exc:
        fail(f"Could not determine disk space: {exc}")

    ram_gb: Optional[float] = None
    try:
        import psutil  # type: ignore

        ram_gb = bytes_to_gb(int(psutil.virtual_memory().total))
    except Exception:
        if hasattr(os := __import__("os"), "sysconf"):
            try:
                pages = os.sysconf("SC_PHYS_PAGES")
                page_size = os.sysconf("SC_PAGE_SIZE")
                ram_gb = bytes_to_gb(int(pages * page_size))
            except Exception:
                ram_gb = None

    if ram_gb is None:
        warn("Could not determine total RAM (install psutil for more reliable detection)")
    elif ram_gb >= 8:
        ok(f"Total RAM: {ram_gb:.2f} GB (>= 8 GB recommended)")
    else:
        warn(f"Total RAM: {ram_gb:.2f} GB (< 8 GB recommended)")

    print_header("Python Package Imports")

    package_names = ["spacy", "transformers", "flask", "sklearn"]
    for package in package_names:
        try:
            importlib.import_module(package)
            ok(f"Package import succeeded: {package}")
        except Exception as exc:
            fail(f"Package import failed: {package} ({exc})")

    print_header("Project Assets")

    # SpaCy model check
    try:
        import spacy.util  # type: ignore

        if spacy.util.is_package("en_core_web_sm"):
            ok("SpaCy model installed: en_core_web_sm")
        else:
            fail("SpaCy model missing: en_core_web_sm (run: python -m spacy download en_core_web_sm)")
    except Exception as exc:
        fail(f"Could not verify SpaCy model: {exc}")

    # Database directory check (project-root/data)
    project_root = Path(__file__).resolve().parent.parent
    data_dir = project_root / "data"
    if data_dir.exists() and data_dir.is_dir():
        ok(f"Database directory exists: {data_dir}")
    else:
        fail(f"Database directory missing: {data_dir}")

    print_header("Summary")
    print(f"Passed: {passed}")
    print(f"Warnings: {warned}")
    print(f"Failed: {failed}")

    if failed == 0:
        print(colorize("\nAll requirements met! ✅", Colors.GREEN))
        if warned > 0:
            print(colorize("Some optional checks raised warnings.", Colors.YELLOW))
        return 0

    print(colorize("\nSome requirements are missing. Please resolve the failures above. ❌", Colors.RED))
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
