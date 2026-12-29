"""Local Markdown editor for Bench Notes."""
import json
import os
import re
import tempfile
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
WEEK = r"Week-(?:[1-9]|1[0-2])\.md"
PUBLIC = re.compile(rf"/(?:index\.html|style\.css|(?:app|notes|markdown-it.min)\.js|Index\.md|{WEEK}|images/[\w.-]+\.(?:jpg|png))?")
lock = threading.Lock()


def update(changes):
    pending = {}
    try:
        if not isinstance(changes, dict) or not changes:
            raise ValueError()
        for name, pair in changes.items():
            if not re.fullmatch(WEEK, name) or not isinstance(pair, list) or len(pair) != 2:
                raise ValueError()
            old, new = pair
            if not isinstance(old, str) or not isinstance(new, str):
                raise ValueError()
            path = ROOT / name
            if path.is_symlink():
                raise ValueError()
            with tempfile.NamedTemporaryFile(dir=ROOT, delete=False) as tmp:
                pending[path] = (Path(tmp.name), old)
                tmp.write(new.encode())
            os.chmod(tmp.name, path.stat().st_mode & 0o777)
        for path, (_, old) in pending.items():
            if path.read_bytes() != old.encode():
                return 409, path.name + ' changed on disk'
        for path, (tmp, _) in pending.items():
            tmp.replace(path)
        return 200, 'Saved'
    finally:
        for tmp, _ in pending.values():
            tmp.unlink(missing_ok=True)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(ROOT))

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_head(self):
        path = urlsplit(self.path).path
        if (self.headers.get('Host') != self.server.address or not PUBLIC.fullmatch(path)
                or ROOT not in (ROOT / path[1:]).resolve().parents and path != '/'):
            self.send_error(404)
            return
        return super().send_head()

    def do_POST(self):
        if (self.path != '/save' or self.headers.get('Host') != self.server.address
                or self.headers.get('Origin') != 'http://' + self.server.address
                or self.headers.get_content_type() != 'application/json'):
            return self.send_error(403)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 16 * 1024 * 1024:
                return self.send_error(413)
            changes = json.loads(self.rfile.read(size))
            with lock:
                status, message = update(changes)
        except (ValueError, RecursionError):
            status, message = 400, 'Invalid notes'
        except OSError:
            status, message = 500, 'Check file permissions and disk space'
        self.send_response(status)
        self.send_header('Content-Type', 'text/plain')
        self.end_headers()
        self.wfile.write(message.encode())


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        server.address = '127.0.0.1:' + str(server.server_port)
        url = 'http://' + server.address + '/'
        print('Bench Notes is running at', url, flush=True)
        print('Keep this window open while editing. Press Control-C to stop.')
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
