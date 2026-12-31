from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ["CHROME_BIN"],args=['--no-sandbox'])
    t=b.new_page(viewport={'width':1160,'height':820})
    t.set_default_timeout(3500)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
    t.add_init_script("""window.Device={data:'{}',load(){return this.data},save(s){this.data=s;return true},index(){return '[]'},status(){return '1|{}'},book(id){return '{}'},shelf(){return '[]'},copy(s){window.copied=s}}""")
    t.goto(Path('app/src/main/assets/index.html').resolve().as_uri())
    ev=t.evaluate
    def click(s):
        t.get_by_text(s,exact=True).last.click()
    def shot(s):
        t.wait_for_timeout(580)
        if os.getenv("SHOTS"):t.screenshot(path=os.environ["SHOTS"]+"/"+s+".png")
    def width():
        assert ev("document.documentElement.scrollWidth<=innerWidth"),ev("[document.documentElement.scrollWidth,innerWidth]")
    try:
        t.locator("aside").get_by_text("System design").click()
        assert ev("topics.length===100 && incidents.length===89")
        checks=ev("""() => {
            let samples=0;
            for(const [t,l,max,init,desc,f] of topics)for(let n of [1,init,max]){
              if(!Object.values(f(n)).every(x=>Number.isFinite(x)&&x>=0))throw Error(t);samples++}
            const valid=[[2,1,0,1,0,0,0,0,0,0,0],[2,1,1,1,0,0,0,1,0,0,0],[4,2,1,1,1,0,1,0,0,0,0],[8,3,1,1,0,0,1,0,0,0,1],[7,3,1,1,1,0,1,1,2,0,1]];
            return [samples,valid.map((c,i)=>labs.evaluate(labs.waves[i],c).issues)]
        }""")
        assert checks==[300,[[],[],[],[],[]]],checks
        print("300 numerical examples and five simulator builds passed")
        assert ev("mastery.units.every((u,i)=>u.doc.length&&u.pic.length&&u.files['demo.py']&&(i>=35||u.quiz.length==4&&u.cards.length==8))")
        assert ev("incidents.every(x=>x.length===3&&topics[+x[0]-1])")
        assert ev("""async () => {
            for (const u of mastery.units) {
                let img=new Image();img.src=u.pic;await img.decode();
                if(!img.naturalWidth)return false
            }
            for(let i=0;i<topics.length;i++){
                labs.open("topic",i)
                if(!document.querySelector("#lxout .lxbar")) return false
                labs.back()
            }
            return true
        }""")
        print("40 offline diagrams and 100 working lab views passed")
        shot('home');width()
        t.fill("#lxfind","kafka")
        assert t.locator(".lxitem:visible").count()==1
        t.locator(".lxitem:visible").click()
        click("Maximum");assert ev("$('#lxinput').value==12")
        click("Mark complete");click("Code");click("Copy code");assert ev("copied.includes('Math.min')")
        click("Back");t.fill("#lxfind","")
        t.locator(".lxitem").first.click()
        shot('model')
        click("Read");t.wait_for_selector(".lxread img");assert ev("$('.lxread img').naturalWidth>0")
        click("Quiz");ev("document.querySelector('.card.stack .btn').click()")
        assert ev("Object.keys(db.designStats).some(k=>k.startsWith('q'))")
        click("Flashcards");t.locator(".lxflip summary").first.click()
        click("Code");click("demo.py");assert ev("$('.lxcode').textContent.includes('import')")
        click("Back");click("Incidents");t.locator(".lxitem").first.click()
        click("Measure peak requests and sustainable worker throughput.")
        assert ev("db.designStats.d0===0")
        t.locator(".lxright").wait_for()
        click("Back");click("Interviews");t.locator(".lxitem").first.click();t.locator(".lxread").wait_for()
        click("Back");click("Designs");t.locator(".lxitem").first.click();click("Code");click("Back")
        click("Simulator");click("Run traffic")
        t.get_by_role("button",name="Add Worker",exact=True).click()
        t.get_by_role("button",name="Add Read cache",exact=True).click()
        click("Run traffic");assert ev("db.designStats.w0")
        for w,h in [(360,780),(800,1200),(1280,815)]:
            t.set_viewport_size(dict(width=w,height=h))
            for dest in ["Review","Simulator","Incidents","Designs","Topics"]:
                click(dest);width()
            t.locator(".lxitem").first.click()
            for dest in ["Read","Code","Quiz","Flashcards","Run"]:
                click(dest);width()
            click("Back")
        assert ev("JSON.parse(Device.data).learn['System lab 46']")
        assert not errors,errors
        print("All lab UI and persistence checks passed")
    except Exception:
        print(errors,ev('document.body.innerText.slice(0,300)'))
        shot("fail")
        raise
    b.close()
