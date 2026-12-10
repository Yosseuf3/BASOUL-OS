"""Bounded subprocess boundary for the isolated Linux CAD service."""
import os
import signal
import subprocess
import sys
import time
from pathlib import Path


def run_bounded(arguments, output, timeout=30, max_output=32 * 1024 * 1024):
    runner = Path(__file__).with_name("resource_runner.py")
    process = subprocess.Popen([sys.executable, str(runner), *map(str, arguments)],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                               start_new_session=True,
                               env={**{key: os.environ[key] for key in ("PATH", "HOME", "LANG", "LC_ALL") if key in os.environ},
                                    "PYTHONDONTWRITEBYTECODE": "1"})
    deadline = time.monotonic() + timeout
    try:
        while process.poll() is None:
            if time.monotonic() >= deadline:
                raise TimeoutError("CAD process budget exceeded")
            if output.exists() and output.stat().st_size > max_output:
                raise ValueError("CAD output budget exceeded")
            time.sleep(0.02)
        if process.returncode:
            raise RuntimeError("CAD process failed")
        if not output.is_file() or output.stat().st_size > max_output:
            raise ValueError("CAD output budget exceeded")
    finally:
        # Reap descendants even when the leader exits before a child.
        if os.name == "posix":
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
        elif process.poll() is None:
            process.kill()
        process.wait()
