from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.path.abspath(os.getenv("CHROME_BIN","chromeHead")),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1280,'height':850})
 t.set_default_timeout(3500)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
 t.add_init_script('''window.Device={data:'{}',load(){return this.data},save(s){this.data=s;return true},index(){return '[]'},status(){return '1|{}'},book(id){return '{}'},shelf(){return '[]'}}''')
 t.goto(Path('app/src/main/assets/index.html').resolve().as_uri())
 def shot(s):
  t.wait_for_timeout(780);t.screenshot(path='pulse-'+s+'.png')
 def click(name):t.get_by_text(name,exact=True).last.click()
 def btn(name):t.get_by_role('button',name=name,exact=True).last.click()
 def nav(name):t.locator('aside').get_by_role('button',name=name,exact=True).click()
 def ev(s):return t.evaluate(s)
 def close():t.keyboard.press('Escape')
 try:
  t.wait_for_timeout(400);assert ev("document.querySelector('#otto img').naturalWidth")==480
  btn("Toggle Drink water");assert ev("rewardStats().total")==10
  assert ev("document.querySelector('.burst')!=null")
  btn("Toggle Drink water");assert ev("rewardStats().total")==0
  for name,time in [("Night reading","21:30"),("Morning review","08:15")]:
   click("Add task");t.fill("#taskTitle",name);t.fill("#taskTime",time);click("Add goal")
  assert ev('Array.from(document.querySelectorAll(".when")).map(n=>n.textContent).join(",")')=="08:15,21:30"
  btn("Open focus timer");click("5 min");click("Start session");click("Pause");assert 295<=ev('db.focusTimer.left')<=300
  click("Resume");close()
  ev("db.focusTimer.end=Date.now()-100;tickClock();tickClock()")
  assert ev("db.minutes[today()]")==5
  ev('''db.tasks.forEach(t=>t.start=offset(day,-10))
  for(let i=0;i<5;i++)db.tasks.push({title:["Revise binary search","Practice SQL joins","Read 10 pages","Review flashcards","Stretch"][i],target:1,start:offset(day,-7),period:i<3?"Habit":"Day",id:uid()})
  for(let i=0;i<7;i++){let d=offset(day,i-6);tasks('Habit',d).slice(0,[2,4,3,5,1,4,3][i]).forEach(t=>db.checks[keyFor(t,d)]=1)}
  db.tasks.push({title:"Solve two graph problems",target:2,id:uid(),start:today(),period:"Day"})
  db.webNotes={ex:{id:"ex",prompt:"DBMS",title:"Database isolation",body:"Transactions",url:"https://example.org",created:Date.now()}}
  volumes=[{title:"Computer Networks",page:105,count:368,id:"0001",size:1000}]
  render()''')
  shot("day")
  btn("Previous week");assert ev("chartWeek")==1
  btn("Next week");click("Reviews");assert ev("metric")==1
  click("Focus");assert ev("metric")==2
  t.locator(".col").nth(1).click();t.locator(".graphfoot button").click();assert ev("day===offset(today(),-5)")
  assert ev("document.querySelectorAll('.cell').length")==84
  t.locator(".heat button").first.click();assert ev("day===offset(today(),-83)")
  nav("Today");click("Goals")
  btn("Appearance");click("Midnight");btn("Reduce motion");assert ev('db.quiet');click("Done");shot("night")
  assert ev('getComputedStyle(document.querySelector("#otto")).animationName')=="none"
  btn("Appearance");btn("Reduce motion");click("Iris");click("Done")
  rect=t.locator('#otto').bounding_box();x,y=rect['x']+rect['width']*.4,rect['y']+rect['height']*.5
  t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+70,y,steps=6);t.mouse.up();assert ev('angle')!=0
  btn("Your progress");shot("awards");close()
  nav("Study map");shot("atlas");btn("DBMS");click("Window functions and tied scores");assert "leaderboard" in t.locator(".rdPaper").inner_text();nav("Study map")
  btn("Operating systems");click("Round robin and preemption");assert 'timer matters' in t.locator(".rdPaper").inner_text()
  nav("Study map");el=t.locator('[data-node="2"] button').bounding_box()
  x,y=el["x"]+12,el["y"]+12;t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+45,y+23,steps=7);t.mouse.up()
  assert ev("!!positions[2]");click("Reset view")
  print("Level, streak, timer, activity, planner, palette, motion, 3D spin, study map and lesson navigation passed.")
  for w,h in [(800,1200),(360,780),(1024,745),(1280,815)]:
   t.set_viewport_size(dict(width=w,height=h))
   for dest in ["Today","Study map","Web notes","Planner","AI studio","System design","Problems","Bookshelf"]:
    nav(dest)
    if dest in ("Study map","Today") and w in (800,360):shot(str(w)+dest)
    assert ev("document.documentElement.scrollWidth")<=w,(w,dest)
  assert not errors,errors
  print("All viewports passed")
 except Exception as e:shot("fail");print(errors);raise
