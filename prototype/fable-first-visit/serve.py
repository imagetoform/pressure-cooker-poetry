"""Local preview server for the Fable first-visit prototype. Standard library only.

    python3 site/tools/build.py                        # once: builds site/public (cutouts, fonts, doors)
    python3 prototype/fable-first-visit/serve.py       # then open http://127.0.0.1:8766/prototype/fable-first-visit/

Serves site/public at / (so the five doors, /the-eye/, /assets/cutouts/, /alive/ and the
brain-candy fonts resolve exactly as in production) and overlays this folder at
/prototype/fable-first-visit/. Nothing here is copied into site/public or published.
"""
import functools
import http.server
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
PUB = REPO / "site" / "public"
PREFIX = "/prototype/fable-first-visit/"
PORT = int(os.environ.get("PORT", sys.argv[1] if len(sys.argv) > 1 else 8766))


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        clean = path.split("?", 1)[0].split("#", 1)[0]
        if clean + "/" == PREFIX:
            clean = PREFIX
        if clean.startswith(PREFIX):
            rel = clean[len(PREFIX):] or "index.html"
            target = (HERE / rel).resolve()
            if HERE in target.parents or target == HERE:
                return str(target)
            return str(HERE / "__forbidden__")
        return super().translate_path(path)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    if not (PUB / "assets" / "cutouts").is_dir():
        sys.exit("site/public is missing. Run: python3 site/tools/build.py")
    handler = functools.partial(Handler, directory=str(PUB))
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as srv:
        print("Fable prototype: http://127.0.0.1:%d%s" % (PORT, PREFIX))
        srv.serve_forever()
