#!/usr/bin/env python3
"""VRoid 口の形ラボを Mac で開くための小さなサーバー（追加インストール不要）。

使い方:  python3 serve.py   → ブラウザで http://localhost:8787 が開きます
- /aivis/... は Mac の AivisSpeech (http://127.0.0.1:10101) にそのまま中継します
- /siro.vrm は minecraft-life-quest のシロを返します（あれば）
止めるときはターミナルで Ctrl+C
"""
import http.server, os, sys, urllib.request, urllib.error, webbrowser, threading

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "8787"))
AIVIS = os.environ.get("AIVIS_URL", "http://127.0.0.1:10101")
SIRO_CANDIDATES = [
    os.path.join(HERE, "siro.vrm"),
    os.path.join(HERE, "..", "minecraft-life-quest", "characters-src", "siro", "siro.vrm"),
    os.path.join(HERE, "..", "..", "minecraft-life-quest", "characters-src", "siro", "siro.vrm"),
]


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=HERE, **kw)

    def log_message(self, fmt, *args):
        pass

    def _proxy(self):
        path = self.path[len("/aivis"):] or "/"
        n = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(n) if n else None
        if self.command == "POST" and body is None:
            body = b""
        req = urllib.request.Request(AIVIS + path, data=body, method=self.command)
        if self.headers.get("Content-Type"):
            req.add_header("Content-Type", self.headers["Content-Type"])
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
                self.send_response(r.status)
                self.send_header("Content-Type", r.headers.get("Content-Type", "application/octet-stream"))
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
        except urllib.error.HTTPError as e:
            data = e.read()
            self.send_response(e.code)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:
            msg = f"AivisSpeech not reachable: {e}".encode()
            self.send_response(502)
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)

    def do_GET(self):
        if self.path.startswith("/aivis/"):
            return self._proxy()
        if self.path.split("?")[0] == "/siro.vrm":
            extra = sorted(os.path.join(HERE, f) for f in os.listdir(HERE) if f.lower().endswith(".vrm"))
            for p in SIRO_CANDIDATES + extra:
                if os.path.isfile(p):
                    size = os.path.getsize(p)
                    self.send_response(200)
                    self.send_header("Content-Type", "model/gltf-binary")
                    self.send_header("Content-Length", str(size))
                    self.end_headers()
                    try:
                        with open(p, "rb") as f:
                            while True:
                                chunk = f.read(256 * 1024)
                                if not chunk:
                                    break
                                self.wfile.write(chunk)
                    except (BrokenPipeError, ConnectionResetError):
                        pass
                    return
            self.send_error(404)
            return
        if self.path.startswith("/_blob/"):
            self.send_error(404)
            return
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/aivis/"):
            return self._proxy()
        self.send_error(404)


def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://localhost:{PORT}/"
    print(f"口の形ラボ: {url}  （AivisSpeech: {AIVIS}）  止めるには Ctrl+C")
    if "--no-open" not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
