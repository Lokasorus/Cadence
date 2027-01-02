"""Run the web client and a simulated Android bridge against one in-memory worker."""
import os,subprocess,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
proc=subprocess.Popen(["node", str(Path(__file__).resolve().with_name("pair-host.mjs"))], cwd=sys.argv[1],stdout=subprocess.PIPE)
try:
 port=int(proc.stdout.readline())
 url=f"http://127.0.0.1:{port}/"
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ["CHROME_BIN"])
  errors=[]
  web=b.new_page()
  web.on("pageerror",lambda e:errors.append(str(e)))
  web.goto(url+"#account")
  web.get_by_text("Test app and web sync",exact=True).click()
  web.locator("#syncProbe").click()
  web.locator("#syncProbe:enabled").wait_for(timeout=10000)
  result=web.locator("#cadenceSyncReport").inner_text()
  assert "passed" in result and "No test record or connection remains" in result,result
  assert not web.request.get(url+"api/practice").json()["items"]
  web.get_by_text("Link Android",exact=True).click()
  code=web.get_by_label("Connection code").input_value()
  web.get_by_role("button",name="Close",exact=True).click()
  native=b.new_page()
  native.on("pageerror",lambda e:errors.append(str(e)))
  token=""
  def exchange(path,body):
    global token
    headers={}
    if path=="pair":headers["X-Cadence-Key"]=json.loads(body)["code"]
    elif path in ("journal","practice"):headers["X-Cadence-Key"]=token
    if path=="contests":return {"code":200,"data":{"items":[]}}
    r=native.request.fetch(url+"api/"+path,method="POST" if body else "GET",headers=headers,data={} if path=="pair" else (json.loads(body) if body else None))
    data=r.json()
    if path=="pair":token=data.pop("token")
    return {"code":r.status,"data":data}
  native.expose_function("exchangeLocal",exchange)
  native.add_init_script("""window.Device={load:()=>localStorage.getItem('journal')||'{}',
    save:s=>{localStorage.setItem('journal',s);return true},index:()=>'[]',status:()=>'1|{}',shelf:()=>'[]',book:()=>'{}',
    linkedAccount:()=>localStorage.getItem("owner")||"",
    exchange:(id,path,body)=>window.exchangeLocal(path,body).then(r=>{
      if(path==="pair")localStorage.setItem("owner",r.data.account);
      cloudUI.receive(id,JSON.stringify(r));
    })}""")
  native.goto(Path('app/src/main/assets/index.html').resolve().as_uri())
  native.evaluate("go('account')")
  native.fill("#pairCode",code)
  native.get_by_text("Link and sync",exact=True).click()
  native.locator("#syncState").filter(has_text="Synced").wait_for(timeout=9000)
  native.evaluate("go('dsa')")
  native.locator("#dsSearch").fill("Two Sum")
  native.locator(".dsRow .check").first.click()
  native.evaluate("go('account')")
  native.get_by_text("Sync now",exact=True).click()
  native.locator("#syncState").filter(has_text="Synced").wait_for(timeout=9000)
  web.get_by_text("Sync now",exact=True).click()
  web.locator("#syncState").filter(has_text="Synced").wait_for(timeout=9000)
  assert web.evaluate("db.dsa?.['lc:two-sum']?.done")
  web.evaluate("db.learn['Chapter mern-page']=true;save()")
  web.get_by_text("Sync now",exact=True).click()
  web.locator("#syncState").filter(has_text="Synced").wait_for(timeout=9000)
  native.get_by_text("Sync now",exact=True).click()
  native.locator("#syncState").filter(has_text="Synced").wait_for(timeout=9000)
  native.wait_for_timeout(2400)
  assert native.evaluate("db.learn['Chapter mern-page']")
  assert web.evaluate("db.learn['Chapter mern-page'] && db.dsa['lc:two-sum'].done")
  web.evaluate("go('practice')")
  web.get_by_role("button",name="Assessment",exact=True).click()
  web.select_option("#px_preset","Aptitude")
  web.check("#px_cloud")
  web.get_by_role("button",name="Start assessment",exact=True).click()
  web.get_by_text("Server time",exact=True).wait_for(timeout=6500)
  web.get_by_role("button",name="Finish",exact=True).click()
  web.get_by_role("button",name="Submit",exact=True).click()
  web.get_by_text("Summary synced",exact=True).wait_for(timeout=6500)
  native.evaluate("go('practice')")
  native.get_by_role("button",name="History",exact=True).click()
  native.get_by_text("Refresh summaries",exact=True).click()
  native.locator("main strong").filter(has_text="Aptitude").wait_for(timeout=6500)
  native.get_by_role("button",name="Remove",exact=True).click()
  native.locator("#layer").get_by_role("button",name="Remove",exact=True).click()
  native.wait_for_timeout(500)
  assert web.request.get(url+"api/practice").json()["items"]==[]
  print("Account-scoped attempt summary synced to simulated Android and removed")
  web.get_by_role("button",name="Assessment",exact=True).click()
  web.select_option("#px_preset","Product Manager")
  web.check("#px_cloud")
  web.get_by_role("button",name="Start assessment",exact=True).click()
  web.get_by_text("Server time",exact=True).wait_for(timeout=6500)
  web.fill("#pxAnswer","Draft kept on reconnection")
  web.evaluate("()=>{window.realClock=Date.now; Date.now=()=>realClock()+74*60000+20000}")
  web.context.set_offline(True)
  web.evaluate("()=>{Date.now=()=>realClock()+76*60000}")
  web.get_by_role("button",name="Retry summary",exact=True).wait_for()
  assert "Draft kept on reconnection" in web.locator("main").inner_text()
  web.evaluate("()=>{Date.now=realClock}")
  web.context.set_offline(False)
  web.get_by_text("Summary synced",exact=True).wait_for(timeout=8500)
  web.evaluate("window.dispatchEvent(new Event('online'))")
  web.wait_for_timeout(500)
  assert len(web.request.get(url+"api/practice").json()["items"])==1
  print("Offline timeout preserved the draft and reconnect produced a single summary")
  assert not errors,errors
  print("Browser and simulated Android paired, DSA and MERN progress synced in both directions")
  b.close()
finally:
 proc.terminate()
 proc.wait()
