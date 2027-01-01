"""Exercise Cadence with disposable Playwright storage and no personal accounts."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    t=b.new_page(viewport={"width":390,"height":820})
    t.set_default_timeout(15000)
    errors=[]
    t.on("pageerror", lambda e:errors.append(str(e)))
    if len(sys.argv)==1:
        t.add_init_script("""window.Device={
            load:()=>localStorage.getItem('journal')||'{}',
            save:s=>{localStorage.setItem('journal',s);return true},
            index:()=>'[]',status:()=>'1|{}',shelf:()=>'[]',book:()=>'{}',
            browse:url=>{window.lastLink=url},
            alarms:(list,time)=>{window.alarmList=JSON.parse(list)}
        }""")
    t.goto(sys.argv[1] if len(sys.argv)>1 else Path("app/src/main/assets/index.html").resolve().as_uri())
    t.wait_for_selector("aside .nav")
    assert t.evaluate("chapters.length") == 979
    assert t.evaluate("FRAZ.flatMap(g=>g.problems).filter(x=>x.kind==='problem').length")==1634
    assert t.evaluate("new Set(FRAZ.flatMap(g=>g.problems).filter(x=>x.kind==='problem').map(x=>x.id)).size")==1153
    t.evaluate("go('dsa')")
    t.locator("#dsSearch").fill("Two Sum")
    if len(sys.argv)==1:
        t.locator(".dsProblem").first.click()
        assert t.evaluate("lastLink")=="https://leetcode.com/problems/two-sum/"
    t.locator(".dsRow .check").first.click()
    t.locator(".dsReview").first.click()
    t.locator("#reviewOn").fill(t.evaluate("today()"))
    t.get_by_text("Save review",exact=True).click()
    t.reload()
    t.wait_for_selector("aside .nav")
    t.evaluate("go('dsa')")
    t.locator("#dsStage").select_option("Due")
    assert t.locator(".dsRow .check.done").count()>0
    t.evaluate("go('brief')")
    t.get_by_role("button",name="Add Interview").click()
    t.fill("#itemName","Practice interview")
    t.get_by_text("Save entry",exact=True).click()
    t.locator("main").get_by_role("button",name="Save session").click()
    t.fill("#projectName","Calendar test")
    t.fill("#sessionNext","Check reminders")
    t.locator("#layer").get_by_text("Save session",exact=True).click()
    assert "Check reminders" in t.locator("main").inner_text()
    if os.getenv("CHECK_WEATHER"):
        t.get_by_role("button",name="Personalize",exact=True).click()
        t.fill("#city","Dhanbad")
        t.get_by_role("button",name="Save preferences").click()
        t.locator("main h3").filter(has_text="°C").first.wait_for()
        print("Weather passed")
    t.evaluate("go('contests')")
    if len(sys.argv)==1:
        t.evaluate("""localStorage.setItem("rhythm-contests",JSON.stringify({at:Date.now(),
            items:[{id:"test",name:"Mock round",site:"AtCoder",from:Date.now()+7200000,
            to:Date.now()+10800000,url:"https://atcoder.jp/contests/"}]}))""")
        t.reload()
        t.wait_for_selector("aside .nav")
        t.evaluate("go('contests')")
    t.get_by_text("Remind me",exact=True).last.click()
    if len(sys.argv)==1:
        t.get_by_text("Save reminder",exact=True).click()
        assert t.evaluate("alarmList[0].minutes")==15
    else:
        with t.expect_download() as download:
            t.get_by_text("Save reminder",exact=True).click()
        calendar=Path(download.value.path()).read_text()
        assert "BEGIN:VALARM" in calendar and "TRIGGER:-PT15M" in calendar
    for width in [360,800,1160,1500]:
        t.set_viewport_size({"width":width,"height":820})
        for dest in ["brief","contests","dsa","account","today"]:
            t.evaluate("k=>go(k)",dest)
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"),(dest,width)
    assert not errors,errors[:3]
    print("Sheet, revision, interview, session, reminder and four layouts passed")
    b.close()
