"""Exercise real capture/playout with a synthetic microphone and local protocol fixtures."""
import sys,os,base64,json,threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
android=len(sys.argv)==1
root=Path(__file__).resolve().parents[1]/'app/src/main/assets' if android else Path(sys.argv[1])/'public'
class Assets(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path.startswith('/api/'):
   self.send_response(200);self.end_headers();self.wfile.write(b'{"account":null,"items":[]}')
  else:super().do_GET()
host=ThreadingHTTPServer(('127.0.0.1',0),partial(Assets,directory=root))
threading.Thread(target=host.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROME_BIN"],args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
 p=b.new_page(viewport={"width":1366,"height":860});p.set_default_timeout(5500)
 errors=[]
 p.on("pageerror",lambda e:(print(e.stack[:500],flush=True),errors.append(str(e))))
 p.on("console",lambda msg:print(msg.text[:130]) if msg.type=="error" else None)
 if android:p.add_init_script("""window.Device={load:()=>'{}',save:()=>true,index:()=>'[]',status:()=>'1|{}',shelf:()=>'[]',book:()=>'{}',alarms:()=>{}}""")
 def token(route):
  assert route.request.headers.get("x-goog-api-key")=="example-from-fixture"
  route.fulfill(json={"name":"auth_tokens/fake"},headers={"access-control-allow-origin":"*"})
 p.route("https://generativelanguage.googleapis.com/**",token)
 packets=[]
 sockets=[]
 def connect(ws):
  sockets.append(ws)
  def receive(message):
   d=json.loads(message)
   packets.append(d)
   if 'setup' in d:ws.send(json.dumps({"setupComplete":{}}))
  ws.on_message(receive)
 p.route_web_socket("wss://generativelanguage.googleapis.com/**",connect)
 p.goto("http://127.0.0.1:"+str(host.server_port))
 p.wait_for_selector('aside .nav');p.evaluate("go('practice')")
 def click(s):p.get_by_role("button",name=s,exact=True).first.click()
 def join(resume=False):
  click("Rejoin call" if resume else "Start live AI interview")
  p.select_option("#lvStyle","Challenging")
  p.select_option("#lvLang","Hinglish")
  p.select_option("#lvPace","Longer pauses")
  p.fill("#lvKey","example-from-fixture")
  if not resume:
   click("Join interview");assert "confirm" in p.inner_text("#lvGate")
  p.check("#lvConsent");click("Reconnect" if resume else "Join interview")
  p.wait_for_timeout(950)
  print(p.inner_text("#lvStatus"),errors,flush=True)
  p.wait_for_function("cadenceRoom.connected()")
 def emit(**msg):
  sockets[-1].send(json.dumps(msg));p.wait_for_timeout(120)
 click("Select résumé highlights")
 p.fill("#sourceMaterial","Built a scheduling service for a course.\nThis line is unrelated and stays private.")
 click("Find relevant lines")
 p.locator("#sourceChoices input").first.check()
 click("Use selected lines")
 join()
 setup=packets[0]['setup']
 assert "Hinglish" in str(setup) and "Challenging" in str(setup)
 assert "scheduling service" in str(setup) and "unrelated" not in str(setup)
 assert setup['realtimeInputConfig']['automaticActivityDetection']['silenceDurationMs']==2400
 assert any(len(base64.b64decode(x.get('realtimeInput',{}).get('audio',{}).get('data','')))==1280 for x in packets)
 assert not p.get_by_text("Read aloud",exact=True).count()
 emit(serverContent={"outputTranscription":{"text":"How would you detect repeats?"},"modelTurn":{"parts":[{"inlineData":{"data":base64.b64encode(bytes(96000)).decode(),"mimeType":"audio/pcm;rate=24000"}}]}})
 assert "speaking" in p.inner_text("#lvStatus")
 emit(serverContent={"interrupted":True,"inputTranscription":{"text":"I would use a hash map."}})
 assert 'Listening' in p.inner_text("#lvStatus")
 assert 'hash map' in p.inner_text('#lvCaptions')
 click("Mute");p.wait_for_timeout(120);n=len(packets);p.wait_for_timeout(220);assert len(packets)==n
 click("Unmute");p.wait_for_timeout(250);assert len(packets)>n
 p.fill("#pxEditor","function solve(a){ return null }")
 click("Share work with Mira");p.wait_for_timeout(100)
 assert "function solve" in str(packets[-12:])
 emit(toolCall={"functionCalls":[{"id":"change1","name":"next_topic","args":{"topicId":"code"}}]})
 assert "Project deep dive" in p.inner_text("main")
 emit(toolCall={"functionCalls":[{"id":"change1","name":"next_topic","args":{"topicId":"code"}}]})
 assert "Project deep dive" in p.inner_text("main")
 p.fill("#lvTyped","I measured lease conflicts.");click("Send text")
 for width in [320,390,768,1366]:
  p.set_viewport_size({"width":width,"height":840})
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
 click("Pause call");join(True)
 assert "lease conflicts" in str([x['setup'] for x in packets if 'setup' in x][-1])
 click("End interview");click("Submit")
 p.get_by_text("All history",exact=True).first.wait_for()
 assert "hash map" in p.inner_text("main")
 assert "example-from-fixture" not in p.evaluate("JSON.stringify(localStorage)")
 p.evaluate("""()=>{
 Device.hasAiKey=()=>true;
 Device.askAI=(id,input)=>{
 const request=JSON.parse(JSON.parse(input).context);
 const result={action:"review",turnId:id,items:request.criteria.map(c=>({score:2,quote:"hash map",feedback:"Explain the size bound."}))};
 setTimeout(()=>receiveAI(id,JSON.stringify({text:JSON.stringify(result)})),20);return true
 }
 }""")
 click("Get AI feedback");click("Review topic")
 p.get_by_text("Explain the size bound.",exact=False).first.wait_for()
 click("Interview")
 p.evaluate("""()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('no mic','NotAllowedError'))}""")
 click("Start live AI interview");p.fill("#lvKey","example-from-fixture");p.check("#lvConsent");click("Join interview")
 p.locator("#lvStatus").filter(has_text="permission denied").wait_for()
 assert len(sockets)==2
 click("Continue in text")
 p.fill("#pxAnswer","A safe fallback")
 click("Send answer")
 assert "safe fallback" in p.inner_text("main")
 assert not errors,errors
 print("Call consent, 16kHz capture, playback, interruption, mute, topic, context, pause, rejoin, transcript and widths passed",flush=True)
 b.close()
host.shutdown();host.server_close()
