"""Serve the Sparkle browser distribution on loopback. Requires Python 3.10+."""
import argparse
from hashlib import sha1
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
CACHE = ROOT / ".sparkle-cache"
RUNTIME = json.loads((ROOT / "runtime.json").read_text(encoding="utf-8"))
RELEASE_MANIFEST = ROOT / "release-runtime.json"
RELEASE = json.loads(RELEASE_MANIFEST.read_text(encoding="utf-8")) if RELEASE_MANIFEST.is_file() else None
MIME = {".wasm": "application/wasm", ".mjs": "text/javascript", ".js": "text/javascript",
        ".arprojpkg": "application/zip", ".arexport": "application/zip"}


def cached_file(path, digest, origin):
    cached = CACHE / digest
    if cached.is_file():
        return cached
    CACHE.mkdir(exist_ok=True)
    url = origin + quote(path, safe="/")
    request = Request(url, headers={"Accept-Encoding": "identity"})
    with NamedTemporaryFile(dir=CACHE, delete=False) as output:
        temporary = Path(output.name)
    try:
        checksum = sha1()
        with urlopen(request, timeout=60) as response, temporary.open("wb") as output:
            while chunk := response.read(256 * 1024):
                checksum.update(chunk)
                output.write(chunk)
        if checksum.hexdigest() != digest:
            raise ValueError("The published runtime file does not match this release.")
        temporary.replace(cached)
        return cached
    finally:
        temporary.unlink(missing_ok=True)


class SparkleHandler(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.serve(send_body=False)

    def do_GET(self):
        self.serve(send_body=True)

    def redirect(self, to):
        self.send_response(302)
        self.send_header("Location", to)
        self.end_headers()

    def serve(self, send_body):
        path = unquote(urlsplit(self.path).path)
        if path in ("/", "/sparkle", "/infilteriterator", "/infilteriterator/"):
            return self.redirect("/sparkle/")
        if path == "/infilteriteration_viewer":
            return self.redirect("/infilteriteration_viewer/")
        if path in ("/infilteriterations", "/infilteriterations/"):
            return self.redirect("https://huntrezz.com/infilteriterations")
        if path.endswith("/"):
            path += "index.html"
        if "\\" in path or ":" in path or any(part in (".", "..", "") for part in path[1:].split("/")):
            return self.send_error(404)
        file = (WEB / path[1:]).resolve()
        if not file.is_relative_to(WEB):
            return self.send_error(404)
        release_digest = RELEASE["files"].get(path) if RELEASE else None
        if release_digest and file.is_file():
            # A file tracked by an older browser package must not shadow the
            # same public path in a newer verified release.
            if sha1(file.read_bytes()).hexdigest() != release_digest:
                file = WEB / ".missing-release-file"
        if not file.is_file():
            digest = release_digest or RUNTIME["files"].get(path)
            if not digest:
                return self.send_error(404)
            try:
                origin = RELEASE["origin"] if release_digest else RUNTIME["origin"]
                file = cached_file(path, digest, origin)
            except (HTTPError, URLError, TimeoutError, ValueError, OSError) as error:
                return self.send_error(502, "Could not load this runtime asset", str(error))
        size = file.stat().st_size
        start, end = 0, size - 1
        partial_content = self.headers.get("Range")
        if partial_content:
            import re
            match = re.fullmatch(r"bytes=(\d*)-(\d*)", partial_content)
            if not match or not any(match.groups()):
                return self.send_error(416)
            first, last = match.groups()
            if first:
                start = int(first)
                end = min(end, int(last)) if last else end
            else:
                start = max(0, size - int(last))
            if start > end:
                return self.send_error(416)
        self.send_response(206 if partial_content else 200)
        if partial_content:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Type", MIME.get(Path(path).suffix) or mimetypes.guess_type(path)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        if send_body:
            try:
                with file.open("rb") as source:
                    source.seek(start)
                    remaining = end - start + 1
                    while remaining:
                        chunk = source.read(min(remaining, 256 * 1024))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
            except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
                pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), SparkleHandler) as server:
        print(f"Open http://127.0.0.1:{server.server_port}/sparkle/  (Ctrl+C to stop)", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
