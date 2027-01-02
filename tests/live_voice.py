"""Exercise real capture/playout with a synthetic microphone and local protocol fixtures."""
import sys,os,base64,json,threading,re
from playwright.sync_api import expect
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
def document():
 stream=b"BT /F1 12 Tf 40 750 Td (Built a scheduling service for a course.) Tj ET"
 data=b"%PDF-1.4\n"
 table=b""
 for index,obj in enumerate([b"<< /Type /Catalog /Pages 2 0 R >>",b"<< /Type /Pages /Count 1 /Kids [3 0 R] >>",b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",b"<< /Length %d >>\nstream\n"%len(stream)+stream+b"\nendstream"],1):
  table+=b"%010d 00000 n \n"%len(data)
  data+=b"%d 0 obj\n"%index+obj+b"\nendobj\n"
 return data+b"xref\n0 6\n0000000000 65535 f \n"+table+b"trailer << /Root 1 0 R /Size 6 >>\nstartxref\n%d\n%%%%EOF\n"%len(data)
android=len(sys.argv)==1
root=Path(__file__).resolve().parents[1]/'app/src/main/assets' if android else Path(sys.argv[1])/'public'
class Assets(SimpleHTTPRequestHandler):
 extensions_map={**SimpleHTTPRequestHandler.extensions_map,".mjs":"text/javascript"}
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
  if resume:p.select_option("#lvInput","Push to talk")
  if not resume:
   click("Check mic and speaker")
   p.locator("#lvCheckStatus").filter(has_text="signal detected").wait_for(timeout=9000)
   assert not sockets
   click("Join interview");assert "confirm" in p.inner_text("#lvGate")
  p.check("#lvConsent");click("Reconnect" if resume else "Join interview")
  p.wait_for_timeout(950)
  print(p.inner_text("#lvStatus"),errors,flush=True)
  p.locator("#lvTyped").wait_for();assert p.evaluate("cadenceRoom.connected()")
 def emit(**msg):
  sockets[-1].send(json.dumps(msg));p.wait_for_timeout(120)
 click("Select résumé highlights")
 with p.expect_file_chooser() as chooser:click("Open PDF or text file")
 chooser.value.set_files({"name":"resume.pdf","mimeType":"application/pdf","buffer":document()})
 expect(p.locator("#sourceMaterial")).to_have_value(re.compile("scheduling service"))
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
 emit(toolCall={"functionCalls":[{"id":"early","name":"next_topic","args":{"topicId":"code"}}]})
 assert not p.get_by_text("Project deep dive",exact=True).count()
 assert "candidate response first" in str(packets[-15:])
 assert not p.get_by_text("Read aloud",exact=True).count()
 emit(serverContent={"outputTranscription":{"text":"How would you detect repeats?"},"modelTurn":{"parts":[{"inlineData":{"data":base64.b64encode(bytes(96000)).decode(),"mimeType":"audio/pcm;rate=24000"}}]}})
 assert "speaking" in p.inner_text("#lvStatus")
 emit(serverContent={"interrupted":True,"inputTranscription":{"text":"I would use a hash map."}})
 assert 'Listening' in p.inner_text("#lvStatus")
 assert 'hash map' in p.inner_text('#lvCaptions')
 emit(serverContent={"modelTurn":{"parts":[{"inlineData":{"data":base64.b64encode(bytes(60000)).decode(),"mimeType":"audio/pcm;rate=24000"}}]}})
 click("Interrupt")
 emit(serverContent={"outputTranscription":{"text":"stale speaker response"},"turnComplete":True})
 assert "stale speaker" not in p.inner_text("#lvCaptions")
 click("Correct transcript")
 p.fill("#lvReplacement","I would use a hash map with counts.")
 click("Send correction")
 assert "with counts" in p.inner_text("#lvCaptions")
 click("Unmute")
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
  if width==390:
   click("Workspace")
   assert p.locator("#lvTyped").is_hidden()
   click("Conversation")
   assert p.locator("#lvTyped").is_visible()
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
 p.fill("#lvTyped","unsent private draft")
 click("Pause call");join(True)
 assert p.input_value("#lvTyped")=="unsent private draft"
 assert [x['setup'] for x in packets if 'setup' in x][-1]["realtimeInputConfig"]["automaticActivityDetection"]["disabled"]
 n=len(packets);p.wait_for_timeout(180);assert len(packets)==n
 p.focus("#lvHold");p.keyboard.down("Space");p.wait_for_timeout(400);p.keyboard.up("Space");p.wait_for_timeout(180)
 sent=[x['realtimeInput'] for x in packets[n:] if 'realtimeInput' in x]
 assert 'activityStart' in sent[0] and 'activityEnd' in sent[-1] and any('audio' in d for d in sent)
 emit(sessionResumptionUpdate={"resumable":True,"newHandle":"fixture-handle"})
 sockets[-1].close()
 p.locator("#lvTyped").wait_for(state="hidden")
 p.locator("#lvTyped").wait_for();assert p.evaluate("cadenceRoom.connected()")
 assert [x['setup'] for x in packets if 'setup' in x][-1]['sessionResumption']['handle']=='fixture-handle'
 assert len(sockets)==3
 assert "lease conflicts" in str([x['setup'] for x in packets if 'setup' in x][-1])
 click("Ask my questions")
 p.fill("#lvTyped","What about mentorship?");click("Send text")
 p.fill("#lvTyped","unsent private draft")
 click("End interview");click("Submit")
 p.get_by_text("All history",exact=True).first.wait_for()
 assert "hash map" in p.inner_text("main")
 for forbidden in ["example-from-fixture","fixture-handle","unsent private draft"]:
  assert forbidden not in p.evaluate("JSON.stringify(localStorage)")
 p.evaluate("""()=>{
 Device.hasAiKey=()=>true;
 Device.askAI=(id,input)=>{
 const request=JSON.parse(JSON.parse(input).context);
 if(request.action==="round"){
 window.reviewContext=JSON.stringify(request);
 const rows=request.groups.flatMap(g=>g.records);
 const result={action:"round",turnId:id,items:request.dimensions.map(({key},i)=>{
 const r=rows[i%rows.length];return {key,score:3,quote:r.text,id:r.id,feedback:"Grounded observation",improve:"Clarify the invariant."}
 })};
 setTimeout(()=>receiveAI(id,JSON.stringify({text:JSON.stringify(result)})),20);return true;
 }
 window.topicContext=JSON.stringify(request);
 const result={action:"review",turnId:id,items:request.criteria.map(c=>({score:2,quote:"hash map",feedback:"Explain the size bound."}))};
 setTimeout(()=>receiveAI(id,JSON.stringify({text:JSON.stringify(result)})),20);return true
 }
 }""")
 p.get_by_text("Interview context history",exact=True).click()
 assert "scheduling service" in p.inner_text("main")
 click("Remove saved context");click("Remove context")
 assert not p.get_by_text("Interview context history",exact=True).count()
 assert "with counts" in p.inner_text("main")
 click("Get AI feedback");click("Review topic")
 p.get_by_text("Explain the size bound.",exact=False).first.wait_for()
 assert "scheduling service" not in p.evaluate("topicContext")
 click("Review whole interview");click("Send for review")
 p.get_by_text("75 / 100",exact=False).first.wait_for()
 assert "with counts" in p.evaluate("reviewContext")
 assert "mentorship" not in p.evaluate("reviewContext")
 click("Edit retry dates");p.fill("#pxDay0","9");click("Save dates")
 assert "increasing" in p.inner_text("#pxDateError")
 p.fill("#pxDay0","2");click("Save dates")
 click("Delete live transcript");click("Remove")
 assert "with counts" not in p.inner_text("main") and "75 / 100" not in p.inner_text("main")
 click("Interview")
 p.fill("#px_context","Do not send this résumé")
 p.fill("#px_company","Do not send the target")
 p.check("#px_blind")
 click("Start live AI interview")
 assert "Do not send" not in p.inner_text("#layer")
 p.fill("#lvKey","example-from-fixture");p.check("#lvConsent");click("Join interview")
 p.locator("#lvTyped").wait_for()
 blind=[x["setup"] for x in packets if "setup" in x][-1]
 assert "Do not send" not in str(blind)
 click("Move on")
 click("Ask my questions")
 p.fill("#lvTyped","Only a question about mentoring?");click("Send text")
 click("End interview");click("Submit")
 p.get_by_text("All history",exact=True).first.wait_for()
 assert "0 of 5 attempted" in p.inner_text("main")
 assert not p.get_by_text("Review whole interview",exact=True).count()
 assert not p.get_by_text("Get AI feedback",exact=True).count()
 click("Interview")
 p.evaluate("""()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('no mic','NotAllowedError'))}""")
 click("Start live AI interview");p.fill("#lvKey","example-from-fixture");p.check("#lvConsent");click("Join interview")
 p.locator("#lvStatus").filter(has_text="permission denied").wait_for()
 assert len(sockets)==4
 click("Continue in text")
 p.fill("#pxAnswer","A safe fallback")
 click("Send answer")
 assert "safe fallback" in p.inner_text("main")
 assert not errors,errors
 print("Voice, PDF, resumption, push-to-talk, correction, blind mock, Q&A, review, deletion, retry and responsive checks passed",flush=True)
 b.close()
host.shutdown();host.server_close()
