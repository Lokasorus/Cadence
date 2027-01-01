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
        t.locator("main").get_by_role("button", name=s, exact=True).first.click()
    def shot(s):
        t.wait_for_timeout(580)
        if os.getenv("SHOTS"):t.screenshot(path=os.environ["SHOTS"]+"/"+s+".png")
    def width():
        assert ev("document.documentElement.scrollWidth<=innerWidth"),ev("[document.documentElement.scrollWidth,innerWidth]")
    try:
        print(ev("""()=>{
          let checks=0; for (const u of Object.values(subjects).flat()){
           for(let n=1;n<=u.max;n++){
            if(!Object.values(u.run(n)).every(Number.isFinite)) throw Error(u.title)
            checks++;
           }
          }
          if(objectLessons.some(x=>x.results.some(a=>!a.length)))throw Error('No trace');
          return checks+' numerical inputs passed';
        }"""))
        ev("go('book')")
        t.locator('[data-read="round-robin"]').first.click()
        click("☆ Save")
        click("Mark complete")
        t.locator("#rdMemo").fill("preserve <b>my notes</b>")
        click("Save notes")
        click("Revision")
        click("Interview questions")
        click("Read")
        click("Copy")
        assert "0     2" in ev("copied")
        click("All readings")
        t.locator("#rdFilter").select_option("Saved")
        assert t.locator(".rdRow").count()==1
        t.locator(".rdRow").first.click()
        assert t.locator("#rdMemo").input_value()=="preserve <b>my notes</b>"
        ev("window.scrollTo(0, document.documentElement.scrollHeight*0.4)")
        t.wait_for_timeout(600)
        assert ev("JSON.parse(Device.data).workshop['round-robin'].position>0.3")
        click("All readings")
        t.locator(".rdResume").click()
        t.wait_for_function("scrollY > 200")
        click("Focus")
        assert not t.locator("aside").is_visible()
        click("Exit focus")
        click("All readings")
        t.locator("#rdScope").select_option("All subjects")
        t.locator("#rdFilter").select_option("Chapters")
        t.locator("#rdQ").fill("causal softmax")
        t.locator(".rdRow").first.click()
        assert ev("page==='ai' && !!document.querySelector('math')")
        click("All readings")
        click("Course tracker")
        click("All readings")
        ev("""()=>{db.workshop['DBMS.0']={note:'old note',pin:true,passed:true};
                 db.learn['Lab DBMS.0']=true;go('book')}""")
        t.locator("#rdQ").fill("old note")
        t.locator("#rdFilter").select_option("Archive")
        t.locator(".rdRow").first.click()
        assert t.locator("#rdMemo").input_value()=="old note"
        assert ev("db.workshop['DBMS.0'].passed && db.learn['Lab DBMS.0']")
        click("All readings")
        for w in [360,800,1160,1500]:
            t.set_viewport_size(dict(width=w,height=840))
            for dest in ev("[...new Set(chapters.map(c=>c.p))]"):
                ev("go('"+dest+"')")
                width()
                t.locator("#rdQ").fill("")
                t.locator("#rdFilter").select_option("Chapters")
                t.locator("#rdScope").select_option("This subject")
                ids=t.locator(".rdRow").evaluate_all("rows=>rows.map(r=>r.dataset.read)")
                assert ids
                for uid in ids:
                    t.locator('[data-read="'+uid+'"]').first.click()
                    width()
                    assert ev("""async ()=>{const figs=[...document.querySelectorAll('.rdPaper figure img')];await Promise.all(figs.map(i=>i.decode()));return figs.length && figs.every(i=>i.naturalWidth>0)}""")
                    if w in (360,1500) and uid=="round-robin":shot("rr"+str(w))
                    if w==1500 and uid=="shortener":
                        ev("db.theme='Midnight';colorSet();document.querySelector('figure').scrollIntoView({block:'center'})")
                        shot("architecture")
                        ev("db.theme='Iris';colorSet()")
                    assert not t.locator("#wkSlider,#lxinput").count()
                    click("All readings")
        print(ev("""()=>{
          go('book')
          for(let [id,value] of [['rdScope','All subjects'],['rdFilter','Everything']]){
            const sel=document.getElementById(id);sel.value=value;sel.onchange({target:sel})
          }
          let ids=[...document.querySelectorAll('.rdRow')].map(el=>el.dataset.read)
          for(let id of ids){
            let b=document.createElement('button');b.dataset.read=id;document.body.append(b)
            b.click();b.remove()
            if(!document.querySelector('.rdPaper section'))throw Error(id);
          }
          return ids.length
        }"""),'readings opened')
        assert not errors,errors[:4]
    except Exception:
        shot("fail")
        print(errors[:6])
        raise
