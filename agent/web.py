"""Tiny approval page: replaces the terminal prompt so teammates can approve from a browser."""
import base64
import html
import json
import os
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs

PASSWORD = os.environ.get("LEASH_PASSWORD", "")
AUDIT = Path(__file__).parent / "audit.jsonl"
PENDING: dict[str, dict] = {}
LOCK = threading.Lock()

COLORS = {"allow": "#1a7f4b", "ask": "#9a6700", "block": "#c62828", "none": "#777"}
CSS = """body{font:15px system-ui;max-width:900px;margin:2rem auto;padding:0 1rem;color:#222}
.card{border:1px solid #ddd;border-radius:10px;padding:1rem;margin:1rem 0;background:#fffbea}
textarea{width:100%;height:5rem;font:inherit}button{padding:.4rem 1rem;margin:.4rem .4rem 0 0}
table{border-collapse:collapse;width:100%;font-size:13px}td{border-top:1px solid #eee;padding:.3rem;vertical-align:top}"""


def ask(action: dict, item: dict) -> str:
    """Called by the agent loop; blocks until someone decides in the browser."""
    pid = uuid.uuid4().hex[:8]
    entry = {"action": action, "item": item, "event": threading.Event(), "result": "rejected"}
    with LOCK:
        PENDING[pid] = entry
    entry["event"].wait()
    with LOCK:
        PENDING.pop(pid, None)
    return entry["result"]


def page() -> str:
    e = html.escape
    with LOCK:
        pending = list(PENDING.items())
    cards = "".join(f"""<div class=card><b>[{e(p['item']['kind'])}] {e(p['item']['author'])}:</b> {e(p['item']['text'])}
<form method=post action=/decide><input type=hidden name=id value={pid}>
<p>Agent proposes <b>{e(p['action']['type'])}</b> — <i>{e(p['action'].get('reason', ''))}</i></p>
<textarea name=text>{e(p['action'].get('text', ''))}</textarea>
<button name=d value=approve>✅ Approve</button><button name=d value=reject>⛔ Reject</button></form></div>"""
                    for pid, p in pending) or "<p>Nothing waiting for approval. Agent is watching the feed…</p>"
    rows = []
    lines = AUDIT.read_text().splitlines()[-40:] if AUDIT.exists() else []
    for line in reversed(lines):
        r = json.loads(line)
        a = r.get("action") or {}
        rows.append(f"<tr><td>{e(r['ts'][11:])}</td><td>{e(r['item'])}</td><td>{e(a.get('type', '-'))}</td>"
                    f"<td style='color:{COLORS.get(r['decision'], '#222')}'><b>{e(r['decision'])}</b> {e(r['rule'] or '')}</td>"
                    f"<td>{e(r['human'] or '')}</td><td>{e(a.get('text', ''))}</td></tr>")
    refresh = "" if pending else "<meta http-equiv=refresh content=5>"
    return f"""<!doctype html><meta charset=utf-8>{refresh}<title>Agent on a leash</title><style>{CSS}</style>
<h1>🐕 Agent on a leash</h1><h2>Waiting for a human</h2>{cards}
<h2>Audit log</h2><table><tr><td>time</td><td>item</td><td>action</td><td>decision / rule</td><td>human</td><td>text</td></tr>{''.join(rows)}</table>"""


class Handler(BaseHTTPRequestHandler):
    def authed(self) -> bool:
        if not PASSWORD:
            return True
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Basic ") and base64.b64decode(auth[6:]).decode(errors="ignore").split(":", 1)[-1] == PASSWORD:
            return True
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="leash"')
        self.end_headers()
        return False

    def do_GET(self):
        if not self.authed():
            return
        body = page().encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if not self.authed():
            return
        form = parse_qs(self.rfile.read(int(self.headers.get("Content-Length", 0))).decode())
        pid, decision = form.get("id", [""])[0], form.get("d", [""])[0]
        text = form.get("text", [""])[0].strip()
        with LOCK:
            entry = PENDING.get(pid)
        if entry and not entry["event"].is_set():
            if decision == "approve":
                edited = text != (entry["action"].get("text") or "").strip()
                entry["action"]["text"] = text
                entry["result"] = "edited" if edited else "approved"
            entry["event"].set()
        self.send_response(303)
        self.send_header("Location", "/")
        self.end_headers()

    def log_message(self, *args):
        pass


def serve(port: int) -> None:
    threading.Thread(target=ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever, daemon=True).start()
