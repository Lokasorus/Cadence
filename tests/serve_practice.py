import sys,subprocess,threading
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path.startswith('/api/'):
   self.send_response(200)
   self.send_header('Content-Type','application/json')
   self.end_headers()
   self.wfile.write(b'{"account":null,"items":[]}')
  else:super().do_GET()
from pathlib import Path
base=Path(__file__).resolve().parents[1]
native=len(sys.argv)==1
app=base/'app/src/main/assets' if native else Path(sys.argv[1])/'public'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=app))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:sys.exit(subprocess.call([sys.executable,"-u",str(base/"tests/interviews.py"),"http://127.0.0.1:"+str(server.server_port)+"/"]+(["native"] if native else [])))
finally:server.shutdown();server.server_close()
