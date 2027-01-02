"""Run with CHROME_BIN set and an explicit local preview or hosted Cadence URL."""
import os,sys
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,parse_qs
url=sys.argv[1].rstrip('/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME_BIN'])
 p=b.new_page(viewport={'width':390,'height':820})
 p.set_default_timeout(9000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.goto(url+'/')
 link=p.get_by_role('link',name='Sign in with ChatGPT',exact=True)
 link.wait_for()
 def check():
  assert link.count()==1
  assert link.get_attribute('target')=='_top'
  href=urlparse(link.get_attribute('href'))
  assert href.path=='/signin-with-chatgpt' and parse_qs(href.query)=={'return_to':['/?accounts=1']}
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
  assert link.bounding_box()['y']<700
 for w in [390,320,768,1366]:
  p.set_viewport_size({'width':w,'height':820})
  check()
 p.get_by_role('button',name='Accounts',exact=True).click()
 check()
 p.get_by_role("button",name="Link coding profile",exact=True).wait_for()
 if url.startswith("https"):
  r=p.request.get(url+link.get_attribute('href'),max_redirects=0)
  assert r.status in [302,303,307] and urlparse(r.headers['location']).hostname=='auth.openai.com',r.status
  print('Verified OAuth redirect to auth.openai.com')
 else:
  p.route("**/api/me",lambda r:r.fulfill(json={'account':'test','email':'test@example.test'}))
  p.route("**/api/journal",lambda r:r.fulfill(json={'error':'Expired'},status=401))
  p.goto(url+'/?accounts=1')
  p.wait_for_url(url+'/#account')
  p.get_by_text('Link Android',exact=True).wait_for()
  p.locator('#renewSession a').wait_for()
  p.evaluate("go('today')")
  assert link.count()==0
  p.reload()
  p.wait_for_selector("main h1")
  assert p.locator("main h1").inner_text()=="Today"
  print('Synthetic return and session expiry passed')
 assert not errors,errors
 print('OAuth controls passed on Today and Accounts')
 b.close()
