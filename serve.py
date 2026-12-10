"""Servidor local de la web + botón «Publicar» del editor.

Uso:  python serve.py   (o doble clic en editor.bat)
Sirve la carpeta en http://localhost:8765 y añade dos rutas solo para el editor:
  GET  /__publish  -> cambios pendientes en data/ y proyectos/
  POST /__publish  -> git add + commit + push de esas dos carpetas
Solo escucha en 127.0.0.1: no es accesible desde otros equipos.
"""
import json
import os
import subprocess
import sys
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8765
ROOT = os.path.dirname(os.path.abspath(__file__))
PATHS = ["data", "proyectos"]          # lo único que publica el botón
ORIGINS = {f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}"}


def git(*args):
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    return r.returncode, (r.stdout + r.stderr).strip()


def pending():
    _, out = git("status", "--porcelain", "--", *PATHS)
    return [line for line in out.splitlines() if line.strip()]


def changed_titles():
    """Títulos de publicaciones nuevas, cambiadas o eliminadas respecto al último commit."""
    def load(text):
        try:
            return {p["slug"]: p for p in json.loads(text).get("proyectos", [])}
        except Exception:
            return {}
    code, old = git("show", "HEAD:data/proyectos.json")
    old = load(old) if code == 0 else {}
    try:
        with open(os.path.join(ROOT, "data", "proyectos.json"), encoding="utf-8") as f:
            new = load(f.read())
    except OSError:
        new = {}
    out = []
    for s, p in new.items():
        if s not in old:
            out.append(f"Nueva: {p.get('title', s)}")
        elif old[s] != p:
            out.append(f"Editada: {p.get('title', s)}")
    out += [f"Eliminada: {p.get('title', s)}" for s, p in old.items() if s not in new]
    return out


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")   # ver siempre lo último al editar
        super().end_headers()

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/__publish":
            return self.send_json(200, {"pending": pending(), "changes": changed_titles()})
        super().do_GET()

    def do_POST(self):
        if self.path != "/__publish":
            return self.send_json(404, {"error": "No existe"})
        # Solo el propio editor (misma web local) puede publicar
        if self.headers.get("Origin") not in ORIGINS or self.headers.get("X-RR-Publish") != "1":
            return self.send_json(403, {"error": "Petición no permitida"})
        if not pending():
            return self.send_json(200, {"ok": True, "message": "No hay cambios que publicar."})
        changes = changed_titles()
        msg = ("Publicar: " + "; ".join(changes)) if changes else "Actualizar publicaciones"
        if len(msg) > 72:
            msg = f"Publicar {len(changes)} cambios en publicaciones"
        body = "\n".join(f"- {c}" for c in changes) or f"Actualizado {datetime.now():%Y-%m-%d %H:%M}"
        for args in (["add", "-A", "--", *PATHS], ["commit", "-m", msg, "-m", body, "--", *PATHS], ["push", "origin", "HEAD"]):
            code, out = git(*args)
            if code != 0:
                step = "subir a GitHub (push)" if args[0] == "push" else args[0]
                return self.send_json(500, {"error": f"Falló «{step}»", "detail": out})
        return self.send_json(200, {"ok": True, "message": msg})


if __name__ == "__main__":
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"El puerto {PORT} ya está en uso: el servidor probablemente ya está abierto.")
        sys.exit(1)
    print(f"Web local:  http://localhost:{PORT}/\nEditor:     http://localhost:{PORT}/admin.html\nCtrl+C para cerrar.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
