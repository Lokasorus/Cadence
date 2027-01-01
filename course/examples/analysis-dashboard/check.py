from bi import model,select,metrics
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
events,people,days = model()
device = {p["uid"]:p["device"] for p in people}
start = {d["day"]:int(d["monday"][-2:]) for d in days}
rows = [dict(e,device=device[e["uid"]],start=start[e["day"]]) for e in events]
template = Path("template.html").read_text(encoding="utf-8")
out = Path("dashboard.html")
out.write_text(template.replace("__DATA__",json.dumps(rows).replace("<","\\u003c")),encoding="utf-8")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    page = browser.new_page()
    page.context.set_offline(True)
    page.goto(out.resolve().as_uri())
    for width in [360,900]:
        page.set_viewport_size({"width":width,"height":840})
        for key in ["desktop","mobile",""]:
            page.select_option("#filter",key)
            expected = [metrics(select(events,people,days,d["day"],key or None))
                        for d in days[::7]]
            values = page.locator("tbody td").all_text_contents()
            assert values==[str(x) for n,s,q,a in expected for x in (n,s,a)]
            assert page.locator(".bar b").all_text_contents()==[str(v[-1]) for v in expected]
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if width==360:
                print(key or "all",[v[-1] for v in expected])
    assert "-50%" in page.locator("output").inner_text()
    browser.close()
