"""Browser integration tests on a disposable profile. Use a locally served build only."""
import json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    t=b.new_page(viewport={"width":1280,"height":840})
    t.set_default_timeout(10000)
    errors=[]
    t.on("pageerror",lambda e:errors.append(str(e)))
    def button(name):return t.get_by_role('button',name=name,exact=True).first
    def click(name):button(name).click()
    def finish():
        click("Finish");click("Submit")
        button("All history").wait_for()
    def start(role):
        click("Interview");t.select_option("#px_role",role);click("Start text interview")
    def run(code,expected):
        t.fill("#pxEditor",code);click("Run checks")
        t.locator("#pxOutput").filter(has_text=expected).wait_for()
    if len(sys.argv)>2:
        t.add_init_script("""window.Device={load:()=>localStorage.getItem('journal')||'{}',save:s=>{localStorage.setItem('journal',s);return true},index:()=>'[]',status:()=>'1|{}',shelf:()=>'[]',book:()=>'{}',alarms:()=>{}}""")
    t.goto(sys.argv[1])
    t.wait_for_selector("aside .nav")
    t.evaluate("go('practice')")
    assert t.locator("#px_role option").count()>=11
    for width in [320,390,768,1366]:
        t.set_viewport_size({"width":width,"height":820})
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    t.select_option("#pxTrack","Data Analyst")
    click("Plan rounds")
    click("Move up")
    click("Add round")
    t.reload();t.wait_for_selector("aside .nav");t.evaluate("go('practice')")
    assert "0 of 6 submitted" in t.locator("#pxLoop").inner_text()
    click("Start round 1")
    assert "Rank customers" in t.locator("main").inner_text()
    finish();click("Return to loop")
    assert "1 of 6 submitted" in t.locator("#pxLoop").inner_text()
    click("Prepare round 2");click("Start round 2")
    finish();click("Return to loop")
    assert "2 of 6 submitted" in t.locator("#pxLoop").inner_text()
    click("Close loop");click("Close plan")
    print("Round reordering, reload and independent SQL and assessment reports passed",flush=True)
    t.select_option("#px_role","Library drill")
    print(t.locator("#pxCount").inner_text()[:38],flush=True)
    assert "2937" in t.locator("#pxCount").inner_text()
    t.select_option("#px_role","SDE")
    click("Start text interview")
    run("function solve(ids){const s=new Set();for(const id of ids){if(s.has(id))return id;s.add(id)}return null}","5/5")
    t.fill("#pxAnswer","I would use two nested loops.")
    click("Send answer")
    assert "100,000" in t.locator(".pxPrompt").inner_text()
    click("Pause");t.reload();t.wait_for_selector("aside .nav");t.evaluate("go('practice')");click("Resume")
    assert "nested" in t.locator(".pxTurn").inner_text()
    click("Next topic");click("Next topic")
    t.fill("#pxDiagram","Client -> Queue -> Worker")
    assert "Queue" in t.locator("#pxFlow").inner_text()
    assert t.locator("#pxFlow svg g").count()==3
    box=t.locator("#pxFlow svg g").first.bounding_box()
    t.mouse.move(box["x"]+5,box["y"]+5);t.mouse.down()
    t.mouse.move(box["x"]+20,box["y"]+85);t.mouse.up()
    assert t.locator("#pxFlow svg g").first.get_attribute("transform")!="translate(76 60)"
    for label in ["Message sequence","State transitions","Interface contract","Capacity estimate"]:
        t.get_by_text(label,exact=True).first.click()
    t.fill("#design_sequence","Client -> API | Book seat\nAPI -> DB | Update")
    t.fill("#design_states","New -> Booked | Paid\nNew -> Cancelled | Paid\nIsolated -> Gone | Archive")
    assert "Unreachable" in t.locator('[data-preview="states"]').inner_text()
    assert "conflicting" in t.locator('[data-preview="states"]').inner_text()
    assert t.locator(".designSequence svg").count()==1
    t.fill("#design_contract","PUT /seats/{id} returns 409 on conflict")
    for k,v in dict(requests=864000,peak=5,writePct=20,bytes=1000,days=30,copies=3).items():
        t.fill("#design_"+k,str(v))
    assert t.locator(".designMetrics strong").all_inner_texts()==["10","50","10","15.552"]
    t.fill("#pxAnswer","I persist every booking and use a conditional write.")
    click("Send answer")
    assert "guard" in t.locator(".pxPrompt").inner_text()
    t.reload();t.wait_for_selector("aside .nav");t.evaluate("go('practice')")
    assert t.locator("#design_contract").input_value().startswith("PUT")
    for width in [320,517,1366]:
        t.set_viewport_size({"width":width,"height":820})
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    finish()
    assert "409 on conflict" in t.locator("main").inner_text()
    if len(sys.argv)==2:
        with t.expect_download() as export:click("Export design")
        doc=json.loads(export.value.path().read_text(encoding='utf8'))
        assert doc["estimates"]["peak"]==50 and "turns" not in doc
    print("Design, state diagnostics, capacity, guided probe, reload and report passed",flush=True)
    start("DSA & CP")
    t.fill("#pxAnswer","I will use a hash map.")
    click("Send answer")
    assert "duplicates" in t.locator(".pxPrompt").inner_text()
    finish()
    start("Data Analyst")
    run("SELECT SUM(amount) FROM orders JOIN items ON orders.id=items.order_id","0/4")
    run("SELECT COALESCE(SUM(amount),0) FROM orders WHERE EXISTS (SELECT 1 FROM items WHERE items.order_id=orders.id)","4/4")
    finish()
    print('Interpreter, data lab, pause and two distinct follow-ups passed',flush=True)
    for role in ["Product Manager","AI Engineer","HR & behavioral","Mixed interview","CS core","System design","LLD & machine coding","Full stack & DevOps"]:
        start(role)
        t.fill("#pxAnswer","My example uses the smallest reproducible case.")
        click("Send answer")
        assert t.locator(".pxTurn").count()==1
        finish()
    click("Assessment")
    practicals={
        "Analyst practical":[[350,250,150,250],[730,370,250,260]],
        "Product practical":[[4,10,9,2],[5,10,6,-1]],
        "AI practical":[[90,63,27,37],[75,52.5,18,38]]}
    for preset,cases in practicals.items():
        t.select_option("#px_preset",preset);click("Try a sample question");click("Back to setup")
        click("Start assessment")
        for idx,values in enumerate(cases):
            if idx:click("Next")
            fields=t.locator(".caseMetric")
            assert fields.count()==4
            if not idx:
                with t.expect_download() as download:click("Export case CSV")
                assert download.value.suggested_filename=="Cadence-case.csv"
                assert len(download.value.path().read_bytes().splitlines())>=3
            for j,v in enumerate(values):fields.nth(j).fill(str(v))
            t.fill("#pxAnswer","Consider an equally valid alternative and a threshold.")
            if not idx:
                t.reload();t.wait_for_selector("aside .nav");t.evaluate("go('practice')")
                assert t.locator(".caseMetric").first.input_value()==str(values[0])
        finish()
        assert "100 / 100 reviewed points" in t.inner_text("main"), (preset,t.inner_text("main")[:720])
        assert t.locator(".caseScroll").count()==2
        click("Assessment")
    print("All six practicals, CSV, autosave, objective scores and report checks passed",flush=True)
    t.select_option("#px_preset","Checkout incident");click("Try a sample question");click("Back to setup")
    click("Start assessment")
    t.fill("#pxCommand","find submit");click("Execute")
    assert "orders.py:" in t.inner_text("#pxLog")
    finish();click("Assessment")
    for preset in ["Development","Developer sprint","Product Manager","AI Engineer","Data Analyst","DSA & CP","SDE","Mixed campus","Chapter mix","CP lab","AI pipeline","Aptitude"]:
        t.select_option("#px_preset",preset)
        click("Try a sample question")
        click("Check sample")
        assert "Select an option" in t.inner_text("#pxTryResult")
        t.locator("input[name=pxTry][value='0']").check()
        click("Check sample")
        assert "Full credit" in t.inner_text("#pxTryResult")
        click("Back to setup")
        click("Start assessment")
        assert "0 answered" in t.inner_text("#pxCounts")
        if preset=="Product Manager":
            click("Next");t.fill("#pxAnswer","10")
        if preset=="Developer sprint":
            click("Next")
            t.fill("#pxCommand","ls");click("Execute")
            assert "state.js" in t.locator("#pxLog").inner_text()
            run("function reduce(s,[request,value]){return request>s.request?{request,value}:s}","3/3")
        if preset=="Development":
            click("Next");click("orders.js")
            click("Run checks");t.locator("#pxOutput").filter(has_text="Checks").wait_for()
            assert "4/4" not in t.locator("#pxOutput").inner_text()
            run("function submit(db,u,k,n){const key=JSON.stringify([u,k]);if(!db.has(key))db.set(key,{id:db.size+1,n});const row=db.get(key);return row.n===n?row.id:'conflict'}","4/4")
        if preset=="Data Analyst":
            click("Next");run("SELECT id FROM orders WHERE NOT EXISTS(SELECT 1 FROM items WHERE items.order_id=id) ORDER BY id","3/3")
            click("Next");click("Next")
            t.fill("#pxCalc0","=C2/B2*100");t.fill("#pxCalc1","=C3/B3*100")
            assert "4 points" in t.inner_text("#pxDelta")
        if preset=="AI Engineer":
            click("Next");run("function solve(a,b){return [...new Set(a.filter(x=>b.includes(x)))].sort((x,y)=>x-y)}","4/4")
        if preset=="DSA & CP":
            click("Next");run("function solve(a,k){return Math.max(...a.slice(k-1).map((x,i)=>a.slice(i,i+k).reduce((a,b)=>a+b)))}","4/4")
            click("Next");run("function solve(n,e){let d=[0],q=[0];for(const u of q)for(const [a,b] of e)if(a===u&&d[b]===undefined){d[b]=d[u]+1;q.push(b)}return d[n-1]??-1}","4/4")
        if preset=="Aptitude":
            click("2");click("Flag")
            assert "1 flagged" in t.inner_text("#pxCounts")
            click("Next unanswered");click("Next flagged")
            assert button("Unflag").is_visible()
            t.evaluate("""()=>{const now=Date.now();Date.now=()=>now+3600000}""")
            button("All history").wait_for()
            assert "Time expired" in t.locator("main").inner_text()
        else:finish()
        assert "Section results" in t.inner_text("main")
        if preset=="Product Manager":
            assert "10 / 100" in t.locator("main").inner_text()
        click("Assessment")
    print("All role launches, timed tests, expiry, starter bug and working fix passed",flush=True)
    for preset in ["Engineering reasoning","Business decisions","AI and logic","Custom test","Adaptive practice","Revision set"]:
        t.select_option("#px_preset",preset)
        click("Try a sample question");click("Back to setup")
    def custom(preset,subject,fmt,n):
        t.select_option("#px_preset",preset)
        t.select_option("#px_subject",subject)
        t.select_option("#px_format",fmt)
        t.select_option("#px_quantity",str(n))
        t.fill("#px_seed","repeatable")
    custom("Revision set","Algorithms","Select all",1)
    assert "0 eligible" in t.inner_text("#oaPool")
    click("Start assessment");assert t.locator("#px_preset").count()
    custom("Custom test","Algorithms","Select all",1)
    click("Start assessment")
    labels=t.locator(".oaCheck").all_inner_texts()
    t.get_by_text("The minimum is at the root",exact=True).click()
    t.reload();t.wait_for_selector("aside .nav");t.evaluate("go('practice')")
    assert t.locator(".oaCheck input:checked").count()==1
    finish()
    assert "50 / 100 reviewed points" in t.inner_text("main")
    assert "repeatable" in t.inner_text("main")
    click("Assessment")
    custom("Revision set","Algorithms","Select all",1)
    assert "1 eligible" in t.inner_text("#oaPool")
    custom("Custom test","Algorithms","Select all",1)
    click("Start assessment")
    assert labels==t.locator(".oaCheck").all_inner_texts()
    for value in ["The minimum is at the root","Every parent is smaller than each of its children"]:
        t.get_by_text(value,exact=True).click()
    finish()
    assert "Since the last comparable test · +50 points" in t.inner_text("main")
    for subject,fmt,answer in [("Data analysis","Number","22.51"),("Data analysis","Fill in code","HAVING"),("Systems","Predict output","A  D C B")]:
        click("Assessment")
        custom("Custom test",subject,fmt,1)
        click("Start assessment");t.fill("#pxAnswer",answer)
        finish()
        assert "100 / 100 reviewed points" in t.inner_text("main"),t.inner_text("main")[:410]
    click("Assessment");t.select_option("#px_preset","Engineering reasoning")
    t.select_option("#px_time","Standard")
    t.check("#px_locked");t.check("#px_negative")
    click("Start assessment")
    assert "Locked" in t.inner_text("main")
    t.get_by_text("The backing array is sorted",exact=True).click()
    click("Clear answer")
    assert not t.locator(".oaCheck input:checked").count()
    t.get_by_text("The backing array is sorted",exact=True).click()
    finish()
    assert "-25%" in t.inner_text("main")
    print("Seeded tests, shortage checks, partial credit, comparison, formats, clear and lock passed",flush=True)
    click("Companies")
    t.evaluate("""interviewStudio.importBank({format:'cadence-company-v1',items:[{id:'sample',company:'Demo',title:'Example',prompt:'Discuss this example.'}]})""")
    click("Import");click("Mark reviewed");click("Bookmark")
    click("Add note");t.fill("#pxNote","Keep my note");click("Save note")
    t.evaluate("""interviewStudio.importBank({format:'cadence-company-v1',items:[{id:'sample',company:'Demo',title:'Example',prompt:'Conflicting raw OCR'}]})""")
    click("Import");t.select_option("#pxState","Bookmarked");click("Filter")
    click("View note");assert t.input_value("#pxNote")=="Keep my note";click("Save note")
    click("Timed set · up to five reviewed")
    assert 'Discuss this example.' in t.locator("main").inner_text()
    t.fill("#pxAnswer","My sample answer")
    finish()
    click("Companies");t.select_option("#pxState","Attempted");click("Filter")
    assert "1 matches" in t.locator("main").inner_text()
    click("Interview")
    t.evaluate("""()=>{Device.hasAiKey=()=>true;Device.askAI=(id,input)=>{
      const evidence=JSON.parse(JSON.parse(input).context)
      const reply=evidence.action==='probe'?{action:'clarify',turnId:id,objectiveId:evidence.objectiveId,eventIds:[evidence.turns.at(-1).eventId],text:'What evidence supports your hypothesis?'}:
      {action:'review',turnId:id,items:evidence.criteria.map(c=>({score:3,quote:'observed',feedback:'Add evidence for '+c}))}
      setTimeout(()=>receiveAI(id,JSON.stringify({text:JSON.stringify(reply)})),20);return true
    }}""")
    start_setup=t.get_by_text("Text interview settings",exact=True);start_setup.click();t.check("#px_ai");start("Product Manager")
    t.fill("#pxAnswer","I observed multiple failures.");click("Send answer")
    t.locator('.pxPrompt').filter(has_text="your hypothesis").wait_for()
    t.fill("#pxAnswer","I observed three delayed requests.");click("Send answer")
    t.get_by_text("AI review recorded.",exact=False).wait_for()
    finish()
    assert "Add evidence" in t.locator("main").inner_text()
    assert not errors,errors[:3]
    print("Company review and simulated AI probe and cited evaluation passed")
    b.close()
