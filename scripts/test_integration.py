#!/usr/bin/env python3
"""End-to-end integration test runner for SmartTask AI.

Flow:
1) Start Flask backend in a background subprocess.
2) Poll health endpoint until ready.
3) Run integration checks against HTTP API.
4) Stop backend and print summary.
"""

from __future__ import annotations

import atexit
import os
import signal
import subprocess
import sys
import time
from pathlib import Path
from typing import Callable, List, Tuple

try:
    import requests
except Exception as exc:  # pragma: no cover
    print(f"❌ Missing dependency 'requests': {exc}")
    print("Install it with: pip install requests")
    raise SystemExit(1)


class Colors:
    GREEN = "\033[92m"
    RED = "\033[91m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    NC = "\033[0m"


def c(text: str, color: str) -> str:
    return f"{color}{text}{Colors.NC}"


def log_info(message: str) -> None:
    print(c(f"ℹ️  {message}", Colors.BLUE))


def log_ok(message: str) -> None:
    print(c(f"✅ {message}", Colors.GREEN))


def log_warn(message: str) -> None:
    print(c(f"⚠️  {message}", Colors.YELLOW))


def log_fail(message: str) -> None:
    print(c(f"❌ {message}", Colors.RED))


PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
BASE_URL = "http://127.0.0.1:5000"
HEALTH_URL = f"{BASE_URL}/api/health"

_server_process: subprocess.Popen | None = None


def start_server() -> subprocess.Popen:
    """Start Flask app in background process."""
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"

    process = subprocess.Popen(
        [sys.executable, "app.py"],
        cwd=str(BACKEND_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    return process


def stop_server() -> None:
    """Terminate server process if running."""
    global _server_process

    if _server_process is None:
        return

    if _server_process.poll() is not None:
        _server_process = None
        return

    log_info("Stopping Flask server...")
    _server_process.terminate()

    try:
        _server_process.wait(timeout=8)
        log_ok("Flask server stopped")
    except subprocess.TimeoutExpired:
        log_warn("Server did not stop gracefully; killing process")
        _server_process.kill()
        _server_process.wait(timeout=5)

    _server_process = None


def wait_for_server_ready(timeout: float = 30.0) -> bool:
    """Wait for health endpoint to become available."""
    start = time.time()
    while time.time() - start < timeout:
        try:
            response = requests.get(HEALTH_URL, timeout=2)
            if response.status_code == 200:
                body = response.json()
                if body.get("status") == "healthy":
                    return True
        except Exception:
            pass
        time.sleep(0.8)
    return False


def run_test(name: str, func: Callable[[], None], results: List[Tuple[str, bool, str]]) -> None:
    """Execute a test function and record result."""
    try:
        func()
        log_ok(name)
        results.append((name, True, ""))
    except AssertionError as exc:
        message = str(exc) or "Assertion failed"
        log_fail(f"{name}: {message}")
        results.append((name, False, message))
    except Exception as exc:  # pragma: no cover
        message = str(exc)
        log_fail(f"{name}: {message}")
        results.append((name, False, message))


def main() -> int:
    global _server_process

    atexit.register(stop_server)

    if not BACKEND_DIR.exists():
        log_fail(f"Backend directory not found: {BACKEND_DIR}")
        return 1

    log_info("Starting Flask server in background...")
    _server_process = start_server()

    if not wait_for_server_ready(timeout=35):
        log_fail("Server did not become ready in time")
        if _server_process and _server_process.stdout:
            tail = _server_process.stdout.read()
            if tail:
                log_warn("Server output:")
                print(tail[-4000:])
        return 1

    log_ok("Server is healthy")

    created_task_id: int | None = None
    user_message = "Remind me to call mom tomorrow at 3pm"

    results: List[Tuple[str, bool, str]] = []

    def test_chat_creates_task() -> None:
        nonlocal created_task_id
        payload = {"message": user_message}
        response = requests.post(f"{BASE_URL}/api/chat", json=payload, timeout=90)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        body = response.json()
        assert isinstance(body.get("message"), str) and body.get("message"), "Missing assistant message"
        assert "entities" in body, "Missing entities"
        assert "intent" in body, "Missing intent"
        task = body.get("task")
        assert task is not None, "Expected task to be created for create_task intent"
        assert isinstance(task.get("id"), int), "Task id missing/invalid"
        created_task_id = task["id"]

    def test_get_tasks() -> None:
        response = requests.get(f"{BASE_URL}/api/tasks", timeout=15)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        body = response.json()
        assert isinstance(body, list), "Expected tasks response to be a list"
        assert created_task_id is not None, "No created task id available"
        assert any(int(task.get("id", -1)) == created_task_id for task in body), (
            f"Created task id {created_task_id} not found in /api/tasks"
        )

    def test_get_insights() -> None:
        response = requests.get(f"{BASE_URL}/api/insights", timeout=25)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        body = response.json()
        assert isinstance(body, list), "Expected insights response to be a list"

    def test_chat_history() -> None:
        response = requests.get(f"{BASE_URL}/api/chat/history", timeout=15)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        body = response.json()
        assert isinstance(body, list), "Expected history response to be a list"
        assert any(user_message.lower() in str(item.get("content", "")).lower() for item in body), (
            "Expected user message not found in conversation history"
        )

    log_info("Running integration tests...")
    run_test("Send chat message via API", test_chat_creates_task, results)
    run_test("Get tasks and verify created task", test_get_tasks, results)
    run_test("Get insights via API", test_get_insights, results)
    run_test("Verify conversation history", test_chat_history, results)

    stop_server()

    passed = sum(1 for _, ok, _ in results if ok)
    failed = len(results) - passed

    print()
    print(c("=== Integration Test Results ===", Colors.BLUE))
    print(f"Passed: {passed}")
    print(f"Failed: {failed}")

    if failed == 0:
        log_ok("All integration tests passed")
        return 0

    log_fail("Some integration tests failed")
    for name, ok, reason in results:
        if not ok:
            print(f" - {name}: {reason}")
    return 1


if __name__ == "__main__":
    # Ensure cleanup when interrupted (Ctrl+C)
    signal.signal(signal.SIGINT, lambda *_: (stop_server(), sys.exit(130)))
    raise SystemExit(main())
