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
        ev("go('ai')");shot("ai14")
        click("Open lesson")
        click("Practice");t.locator("#wkQuery").fill("TCP window");click("Retrieve")
        assert "TCP" in t.locator(".wkExample").first.inner_text()
        click("All lessons");click("Agentic AI")
        t.locator("#wkFind").fill("checkpoint")
        t.locator('.wkCell:visible').first.click()
        t.locator("#wkSlider").press("End");click("☆ Save")
        click("Practice");click("Search notes");click("Draft a task");click("Approve private task");click("Commit once")
        assert "steps left · Done" in t.locator("main").inner_text()
        click("Read");width();click("Code");width()
        click("Quiz")
        ev("""()=>{const u=subjects['Agentic AI'].find(u=>u.title===document.querySelector('main h1').innerText);[...document.querySelectorAll('main button')].find(e=>e.textContent===u.right).click()}""")
        click("Recall");click("Reveal answer");t.locator("#wkMemo").fill('test <script> & persistence'); click("Save notes");click("Mark complete")
        assert ev("Object.values(JSON.parse(Device.data).workshop).some(x=>x.pin&&x.passed&&x.note.includes('persistence'))")
        ev("backApp()");t.locator("#wkFilter").select_option("Saved")
        assert t.locator(".wkCell:visible").count()==1
        click("Course tracker");click("Back to workshops")
        ev("go('lld')");t.locator('.wkCell').first.click();click("Oversell");click("Next line");shot("lld14");click("Practice");click("Race two clients")
        assert "Oversold" in t.locator("main").inner_text()
        click("Reset inventory");click("Serialize claims");click("Code");click("Copy");assert 'int main' in ev('window.copied')
        ev("go('book')");click("DBMS");t.locator('.wkCell:visible').first.click()
        click("Maximum");shot("db14");click("Practice")
        assert t.locator("tbody tr").count()==5
        click("Filter in ON");assert t.locator("tbody tr").count()==4
        click("All lessons")
        for w in [360,800,1200]:
            t.set_viewport_size({"width":w,"height":840})
            for dest in ("book","ai","lld"):
                ev("go('"+dest+"')");width()
                if not t.locator('#wkFind').count():click("All lessons")
                if dest!="lld":click("All")
                t.locator('#wkFind').fill("")
                t.locator("#wkFilter").select_option("Everything")
                width()
                if w==360:shot(dest+"360")
                t.locator('.wkCell:visible').last.click()
                for mode in ['Run','Read','Code','Practice','Quiz','Recall']:
                    click(mode);width()
                click("All lessons")
        print(ev("""()=>{
          let count=0;
          for(let p of ['lld','book','ai']){
            go(p);
            let n=document.querySelectorAll('.wkCell').length;
            for(let i=0;i<n;i++){
               document.querySelectorAll('.wkCell button')[i].click()
               if(!document.querySelector('.lxscreen'))throw Error('run');
               for(let tab of ['Read','Code','Practice','Quiz','Recall']) {
                 Array.from(document.querySelectorAll('.wk .pill')).find(x=>x.textContent===tab).click();
                 if(!document.querySelector('main h1'))throw Error('missing lesson');
               }
               backApp();count++;
            }
          } return count;
        }"""),'workshops tested')
        assert not errors, errors[:4]
    except Exception:
        shot('wk-fail')
        print(errors[:6])
        raise
