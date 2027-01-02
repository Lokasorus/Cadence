"""Version 1 execution contract. Expected results never enter the candidate VM."""
from vm import run_job


from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse,json,mimetypes,re,threading

# Each example is a complete stdin stream. The first case is the public sample.
FIXTURES={
 "code":[("4\n8 4 4 8","4"),("0\n","null"),("3\n0 0 2","0"),("5\n2 3 4 2 3","2"),("100000\n"+" ".join(map(str,range(100000))),"null")],
 "window":[("4 2\n2 -5 7 1","8"),("3 2\n-8 -3 -6","-9"),("1 1\n3","3"),("4 4\n2 -8 4 1","-1"),("50000 25000\n"+"1 "*50000,"25000")],
 "graph":[("3 2\n0 1\n1 2","2"),("4 2\n1 2\n2 3","-1"),("1 0","0"),("4 5\n0 1\n1 2\n2 0\n0 2\n2 3","2"),("5000 4999\n"+"\n".join(f"{n} {n+1}" for n in range(4999)),"4999")],
 "leak":[("3 3\n1 2 3\n3 4 2","2 3"),("0 0\n\n",""),("3 2\n10 2 10\n10 2","2 10"),("3 2\n0 0 0\n0 1","0"),("3 3\n1 2 3\n4 5 6","")],
 "pairs":[("4 3\n1 1 2 2","4"),("3 0\n-1 1 0","1"),("2 4\n2 2","1"),("1 4\n2","0"),("100000 0\n"+"0 "*100000,"4999950000")],
 "prefix":[("5\n-2 3 -1 4 -7","6"),("2\n-3 -7","-3"),("1\n5","5"),("4\n3 -8 7 1","8"),("50000\n"+"1 "*50000,"50000")],
 "pipeline":[("3\nA train\nA test\nB test","1"),("0","0"),("4\nA train\nA train\nA test\nA test","1"),("3\nA test\nB test\nB train","1"),("4\nA train\nB train\nC test\nD test","0")],
 "coins":[("3 11\n1 5 7","3"),("1 0\n7","0"),("2 7\n2 4","-1"),("3 6\n1 3 4","2"),("2 1000\n3 5","200")],
 "meetings":[("4\n1 3\n2 5\n3 4\n4 7","3"),("0","0"),("3\n0 5\n1 2\n3 4","2"),("2\n1 3\n1 3","1"),("3\n0 1\n1 2\n2 3","3")],
 "period":[("12 18","36"),("1 1","1"),("13 17","221"),("90 10","90"),("1000000000 999999999","999999999000000000")]
}
MAIN={"python":"main.py","java":"Main.java","cpp":"main.cpp"}
def grade(req):
    if req.get('id')=='checkout':
        from checkout import grade as checkout_grade
        return checkout_grade(req)
    lang,task,mode=req['lang'],req['id'],req['mode']
    files=req['files']
    if req.get("version")!=1 or lang not in MAIN or task not in FIXTURES or mode not in ['sample','checks','custom']: raise ValueError()
    expected={"main.py","pipeline.py","check.py"} if task=="pipeline" and lang=="python" else {MAIN[lang]}
    if not isinstance(files,dict) or set(files)!=expected or not all(isinstance(s,str) and len(s)<16000 for s in files.values()):raise ValueError()
    cases=FIXTURES[task] if mode=="checks" else FIXTURES[task][:1]
    if mode=="custom":
        if not isinstance(req.get('input'),str) or len(req['input'])>5000:raise ValueError()
        cases=[(req["input"],None)]
    result=run_job(lang,files,[s+"\n" for s,_ in cases])
    if "unavailable" in result:raise RuntimeError("guest offline")
    if "compile" in result:return {"output":"Compilation failed\n"+result["compile"],"grade":0 if mode=="checks" else None}
    rows=result["cases"]
    if len(rows)!=len(cases):raise RuntimeError("incomplete")
    checks=["output" in row and (answer is None or row["output"].split()==answer.split()) for row,(_,answer) in zip(rows,cases)]
    title={"checks":f"Checks {sum(checks)}/{len(checks)}","custom":"Custom run","sample":"Sample passed" if checks[0] else "Sample failed"}[mode]
    output=title+"\n"+rows[0].get("output",rows[0].get("error",""))[:1500]
    if not checks[0] and mode!="custom":output+="\nExpected sample "+cases[0][1]
    if mode=="checks":output+="\n"+" · ".join("Group "+str(i+1)+(" passed" if ok else " failed") for i,ok in enumerate(checks))
    return {"output":output,"grade":sum(checks)/len(checks) if mode=="checks" else None}

origins={"http://127.0.0.1:8769","https://appassets.androidplatform.net","https://cadence-study-labs.ceruleanray128.chatgpt.site","https://cadence-interviews.onwardflea256.chatgpt.site"}
slot=threading.BoundedSemaphore(1)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,code,body):
        self.send_response(code)
        if self.headers.get("Origin") in origins:
            self.send_header("Access-Control-Allow-Origin",self.headers["Origin"])
            self.send_header("Access-Control-Allow-Methods","POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers","Content-Type,X-Cadence-Run")
            self.send_header("Access-Control-Allow-Private-Network","true")
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())
    def do_OPTIONS(self):self.reply(200,{})
    def do_GET(self):
        if self.headers.get("Host")!="127.0.0.1:8769":return self.reply(403,{})
        name=self.path.split('?')[0].lstrip('/') or 'index.html'
        if name.startswith("api/"):return self.reply(200,{"account":None,"items":[]})
        if not self.server.web or not re.fullmatch(r"[\w.-]+\.(js|mjs|css|html|woff2|webp|svg|webmanifest|txt)",name):return self.reply(404,{})
        f=self.server.web/name
        if not f.is_file() or f.is_symlink():return self.reply(404,{})
        self.send_response(200)
        self.send_header("Content-Type","application/javascript" if f.suffix in ('.js','.mjs') else mimetypes.guess_type(name)[0] or "application/octet-stream")
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(f.read_bytes())
    def do_POST(self):
        if (self.path!="/v1/run" or self.headers.get("Host")!="127.0.0.1:8769" or self.headers.get("Origin") not in origins or
            self.headers.get("X-Cadence-Run")!="1" or self.headers.get_content_type()!="application/json"):
            return self.reply(403,{})
        if not slot.acquire(False):return self.reply(429,{"error":"Runner busy. Try again when the other check ends."})
        try:
            self.connection.settimeout(5)
            size=int(self.headers.get("Content-Length",0))
            if not 0<size<65536:raise ValueError()
            self.reply(200,grade(json.loads(self.rfile.read(size))))
        except (ValueError,TypeError,KeyError):self.reply(400,{"error":"Check the task version, files and input."})
        except Exception:self.reply(503,{"error":"Machine unavailable. Your draft is saved."})
        finally:slot.release()
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--web",type=Path,help="Path to Cadence-web/public")
    args=parser.parse_args()
    if args.web and not (args.web/'live-room.js').is_file():parser.error("Expected Cadence web public directory")
    httpd=ThreadingHTTPServer(("127.0.0.1",8769),Handler)
    httpd.web=args.web
    print("Cadence companion ready at http://127.0.0.1:8769",flush=True)
    httpd.serve_forever()
