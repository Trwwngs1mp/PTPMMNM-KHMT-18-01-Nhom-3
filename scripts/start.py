"""Start Match Lens, synchronizing the public catalogue on first use."""

from __future__ import annotations

import argparse
import os
import shutil
import sqlite3
import subprocess
import sys
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def import_state(path: Path) -> dict[str, str]:
    if not path.is_file():
        return {}
    try:
        with closing(sqlite3.connect(path)) as database:
            return dict(database.execute("SELECT key, value FROM dataset_metadata"))
    except sqlite3.Error:
        return {}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000, help="Web port (default: 8000)")
    parser.add_argument("--model-port", type=int, default=8001, help="Prediction service port (default: 8001)")
    parser.add_argument("--no-model", action="store_true", help="Do not start the optional Match Lens model")
    parser.add_argument("--no-sync", action="store_true", help="Use the existing database without synchronizing")
    args = parser.parse_args()
    if not all(1 <= port <= 65535 for port in (args.port, args.model_port)):
        parser.error("Ports must be between 1 and 65535")
    if not args.no_model and args.port == args.model_port:
        parser.error("The web and model ports must differ")
    php = shutil.which("php")
    if php is None:
        print("PHP was not found. Install PHP 8.1+ with PDO_SQLite and add it to PATH.", file=sys.stderr)
        return 1

    database_path = Path(os.environ.get("MATCH_LENS_DB", ROOT / "storage" / "match-lens.sqlite")).resolve()
    environment = os.environ.copy()
    environment["MATCH_LENS_DB"] = str(database_path)
    state = import_state(database_path)
    if not args.no_sync and state.get("sync_status") != "complete":
        command = [sys.executable, "-u", str(ROOT / "scripts" / "sync_statsbomb.py")]
        if state.get("sync_status") == "running" and state.get("target_revision"):
            command.extend(["--ref", state["target_revision"]])
        print("Synchronizing StatsBomb data. The first import can take several minutes.", flush=True)
        result = subprocess.run(command, cwd=ROOT, env=environment)
        if result.returncode:
            return result.returncode

    processes = []
    try:
        if not args.no_model:
            model_environment = environment | {
                "PREDICTION_HOST": "127.0.0.1", "PREDICTION_PORT": str(args.model_port),
            }
            environment["PYTHON_SERVICE_URL"] = f"http://127.0.0.1:{args.model_port}"
            processes.append(subprocess.Popen(
                [sys.executable, str(ROOT / "python-service" / "server.py")], cwd=ROOT, env=model_environment,
            ))
        print(f"Match Lens: http://127.0.0.1:{args.port}", flush=True)
        web = subprocess.Popen([php, "-S", f"127.0.0.1:{args.port}", "-t", "public"], cwd=ROOT, env=environment)
        processes.append(web)
        return web.wait()
    except KeyboardInterrupt:
        return 0
    finally:
        for process in reversed(processes):
            if process.poll() is None:
                process.terminate()
        for process in reversed(processes):
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()


if __name__ == "__main__":
    raise SystemExit(main())
