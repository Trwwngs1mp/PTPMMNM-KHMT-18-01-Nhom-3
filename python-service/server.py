"""HTTP endpoint for Match Lens shot estimates."""

from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from predictor import load_model, predict_shots

MAX_BODY_BYTES = 1_000_000
MODEL = load_model()


class PredictionHandler(BaseHTTPRequestHandler):
    server_version = "MatchLens/1.0"

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path != "/health":
            self._send_json(404, {"error": "Not found"})
            return
        self._send_json(200, {
            "status": "ok",
            "model": MODEL["name"],
            "trained": MODEL["trained"],
        })

    def do_POST(self) -> None:
        if self.path != "/predict":
            self._send_json(404, {"error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid Content-Length"})
            return
        if length <= 0 or length > MAX_BODY_BYTES:
            self._send_json(413, {"error": "Request body is empty or too large"})
            return

        try:
            payload = json.loads(self.rfile.read(length))
            shots = payload.get("shots") if isinstance(payload, dict) else None
            if not isinstance(shots, list):
                raise ValueError("shots must be a JSON array")
            predictions = predict_shots(shots, MODEL)
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._send_json(400, {"error": "Request body must be valid JSON"})
            return
        except ValueError as error:
            self._send_json(422, {"error": str(error)})
            return

        self._send_json(200, {
            "model": MODEL["name"],
            "predictions": predictions,
        })

    def log_message(self, format_string: str, *args: object) -> None:
        print(f"{self.address_string()} - {format_string % args}")


def main() -> None:
    host = os.environ.get("PREDICTION_HOST", "127.0.0.1")
    port = int(os.environ.get("PREDICTION_PORT", "8001"))
    server = ThreadingHTTPServer((host, port), PredictionHandler)
    print(f"{MODEL['name']} listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Stopping prediction service")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
