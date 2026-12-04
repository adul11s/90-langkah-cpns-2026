"""Loopback-only smoke fixture. Store all participant writes in a temporary project."""
from http.server import ThreadingHTTPServer
from pathlib import Path
import shutil
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server


if __name__ == "__main__":
    with TemporaryDirectory(prefix="cpns-e2e-") as name:
        root = Path(name).resolve()
        for folder in ("curriculum", "config", "assets", "app", "references", "tryouts"):
            source = server.ROOT / folder
            if source.is_dir():
                shutil.copytree(source, root / folder)
        shutil.copyfile(server.ROOT / "index.html", root / "index.html")
        server.ROOT = root
        with ThreadingHTTPServer(("127.0.0.1", 0), server.LocalHandler) as httpd:
            print(f"http://127.0.0.1:{httpd.server_port}", flush=True)
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                pass
