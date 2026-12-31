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
            return true
        }""")
        t.locator("#rdFilter").select_option("Archive")
        t.locator("#rdQ").fill("kafka partitions")
        t.locator('.rdRow[data-read="hld.45"]').click()
        click("Mark complete")
        assert ev('db.learn["System lab 46"]')
        click("All readings")
        t.locator("#rdQ").fill("Rate Limiter")
        t.locator('.rdRow[data-read="hld.0"]').click()
        t.wait_for_selector(".lxread img")
        assert ev("$('.lxread img').naturalWidth>0")
        assert "demo.py" in t.locator(".rdPaper").inner_text()
        width()
        assert not errors,errors
        print("40 diagrams, HLD search, completion and code passed")
    except Exception:
        shot("fail")
        print(errors[:5])
        raise
