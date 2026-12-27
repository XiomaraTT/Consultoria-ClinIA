"""Presentation Layer: Threaded HTTP server serving static dashboard + JSON API."""

from functools import partial
import http.server
import json
from pathlib import Path
import socketserver
import webbrowser

from healthsignal.application.audit_usecases import ClinicalAuditService
from healthsignal.infrastructure.json_dashboard_repository import JsonDashboardRepository


class MonolithHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Serves dashboard ES modules and exposes read-only clinical audit endpoints."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".html": "text/html; charset=utf-8",
    }

    def __init__(self, *args, audit_service: ClinicalAuditService, **kwargs):
        self._audit_service = audit_service
        super().__init__(*args, **kwargs)

    def do_GET(self):
        if self.path == "/api/health":
            self._send_json({"status": "ok", "architecture": "modular-layered-monolith"})
            return
        if self.path == "/api/kpis":
            self._send_json(self._audit_service.get_kpis())
            return
        if self.path == "/api/audit/facilities":
            self._send_json(self._audit_service.audit_facilities())
            return
        if self.path == "/api/audit/medications":
            self._send_json(self._audit_service.verify_medications())
            return
        super().do_GET()

    def _send_json(self, payload, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, format_str, *args):
        print(f"[RISA] {self.address_string()} - {format_str % args}", flush=True)


class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server(dashboard_dir: Path, port: int = 8085, open_browser: bool = True):
    """Composition root for the Python HTTP server."""
    db_path = dashboard_dir / "data" / "healthsignal_db.json"
    repository = JsonDashboardRepository(db_path)
    audit_service = ClinicalAuditService(repository)

    handler = partial(
        MonolithHTTPRequestHandler,
        directory=str(dashboard_dir),
        audit_service=audit_service,
    )
    url = f"http://localhost:{port}/"
    print(f"VIGILANTE RISA 2.5 (Monolito Modular) - Servidor activo en {url}", flush=True)
    if open_browser:
        webbrowser.open(url)

    with ThreadedTCPServer(("", port), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[RISA] Servidor detenido correctamente.", flush=True)
            httpd.server_close()
