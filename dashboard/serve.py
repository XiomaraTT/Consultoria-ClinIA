#!/usr/bin/env python3
"""Thin HTTP server entrypoint delegating to the HealthSignal layered monolith."""

from pathlib import Path
import sys

DASHBOARD_DIR = Path(__file__).resolve().parent
SRC_DIR = DASHBOARD_DIR.parent / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from healthsignal.presentation.http_server import start_server  # noqa: E402


def main():
    open_browser = "--no-browser" not in sys.argv
    start_server(dashboard_dir=DASHBOARD_DIR, port=8085, open_browser=open_browser)


if __name__ == "__main__":
    main()
