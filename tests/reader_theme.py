"""Load each bundled reader in an isolated profile. Measure rendered text and its actual backing panel."""
import os,sys,threading
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path.startswith("/api/"):
            self.send_response(200)
            self.send_header("Content-Type","application/json")
            self.end_headers()
            self.wfile.write(b'{"account":null,"items":[]}')
        else:
            super().do_GET()

contrast = """() => {
  function luminance(s) {
    const [r,g,b] = s.match(/[0-9.]+/g).map(x=>x/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return 0.2126*r+0.7152*g+0.0722*b;
  }
  const readings={};
  for(const sel of ['.rdPaper h1','#rd0 h2','#rd0 p','.rdMeta','.rdFold summary','.rdPaper td','.rdPaper th','.rdPaper .pill.on','.rdPaper .pill:not(.on)','.rdPaper code','.rdTools .primary','.rdTools .soft','.rdJump','.rdPaper li','.rdPaper a']) {
    let el=document.querySelector(sel);
    if(!el||!el.getClientRects().length)continue;
    let parent=el;
    while(parent && getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement;
    let fg=luminance(getComputedStyle(el).color),bg=luminance(getComputedStyle(parent).backgroundColor);
    readings[sel]=Math.round(100*(Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05))/100;
  }
  return readings;
}"""
def run(browser,root,native):
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    page=browser.new_page(viewport={"width":517,"height":485},service_workers="block",reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    if native:
        page.add_init_script("""window.Device={load:()=>'{}',save:()=>true,index:()=>'[]',status:()=>'1|{}',
            shelf:()=>'[]',book:()=>'{}',alarms:()=>{}}""")
    try:
        page.goto("http://127.0.0.1:%d/#book"%server.server_port)
        page.wait_for_selector("aside .nav",timeout=8000)
        page.evaluate("workshop.byId('os-roles')")
        assert page.locator("#rd0 h2").inner_text()=="Who gets to use the machine?"
        for theme in ["Midnight","Iris","Sunset","Lagoon"]:
            page.evaluate("v=>{db.theme=v;colorSet()}",theme)
            for width in (517,320,1366):
                page.set_viewport_size({"width":width,"height":485 if width==517 else 800})
                page.wait_for_timeout(370)
                stats=page.evaluate(contrast)
                print("Android" if native else "web",theme,width,stats["#rd0 h2"],min(stats.values()),flush=True)
                assert min(stats.values())>=4.5,stats
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
                if os.getenv("READER_SNAPSHOTS") and width==517 and not native:
                    page.locator("#rd0").evaluate("e=>window.scrollTo(0, e.getBoundingClientRect().top+scrollY-150)")
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(Path(os.environ["READER_SNAPSHOTS"])/(theme+".png")))
        assert not errors,errors
    finally:
        page.close()
        server.shutdown()
        server.server_close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    run(browser,Path(sys.argv[1])/"public",False)
    run(browser,Path(__file__).resolve().parents[1]/"app/src/main/assets",True)
    browser.close()
