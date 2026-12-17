"""Loopback-only HTTPS integration fixture. Never deploy or use with real data."""
import mimetypes
import os
import ssl
import sys
from pathlib import Path
from socketserver import ThreadingMixIn
from wsgiref.simple_server import make_server, WSGIServer, WSGIRequestHandler
from wsgiref.util import FileWrapper

if os.getenv("AK_TEST") != "1" or os.getenv("AK_CONSENT_VERSION") != "synthetic-v1":
    raise SystemExit("Synthetic CI fixture only")
root=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"backend"))
os.environ.setdefault("DJANGO_SETTINGS_MODULE","kirienko.settings")
from django.core.wsgi import get_wsgi_application
django_app=get_wsgi_application()

class Handler(WSGIRequestHandler):
    def get_environ(self):
        env=super().get_environ()
        env["HTTPS"]="on"
        return env
    def log_message(self,*args):
        pass
class ThreadedServer(ThreadingMixIn,WSGIServer):
    daemon_threads=True

def app(env,start):
    path=env["PATH_INFO"]
    if path in ("/api/request-config/","/api/requests/"):
        return django_app(env,start)
    if env["REQUEST_METHOD"] not in ("GET","HEAD"):
        start("405 Method Not Allowed",[("Content-Length","0")])
        return [b""]
    file=(root/path.lstrip("/")).resolve()
    if file.is_dir():file=file/"index.html"
    if not file.is_relative_to(root) or not file.is_file():
        start("404 Not Found",[("Content-Length","0")])
        return [b""]
    mime=mimetypes.guess_type(file.name)[0] or "application/octet-stream"
    start("200 OK",[("Content-Type",mime),("Content-Length",str(file.stat().st_size)),("Cache-Control","no-store"),("X-Content-Type-Options","nosniff")])
    return FileWrapper(file.open("rb")) if env["REQUEST_METHOD"]=="GET" else [b""]

with make_server("127.0.0.1",8768,app,server_class=ThreadedServer,handler_class=Handler) as httpd:
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(sys.argv[2],sys.argv[3])
    httpd.socket=ctx.wrap_socket(httpd.socket,server_side=True)
    httpd.serve_forever()
