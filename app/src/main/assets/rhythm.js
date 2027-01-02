"use strict";
const rhythm=(()=>{
 const all=FRAZ.flatMap(g=>g.problems);
 const distinct=[...new Map(all.map(p=>[p.id,p])).values()];
 const sheets=[...new Set(FRAZ.map(g=>g.sheet))];
 const mode=["Problems","LeetCode","Include lessons"], stages=["Any status","Unsolved","Completed","Starred","Due"];
 let tab=sheets[0],kind=mode[0],stage=stages[0],query="",opened=new Set(),platform="All platforms";
 const record=p=>db.dsa?.[p.id]||{};
 const due=p=>!!record(p).due&&record(p).due<=today();
 const revisions=()=>distinct.filter(due).sort((a,b)=>record(a).due.localeCompare(record(b).due));
 const external=(label,url,style="soft")=>btn(label,()=>Device.browse(url),style,"link");
 const dateTime=n=>new Date(n).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
 const searchMatch=p=>[p.title,p.sourceTitle,p.topic,p.platform].join(" ").toLowerCase().includes(query.trim().toLowerCase());
 const isMatch=p=>[true,!record(p).done,record(p).done,record(p).star,due(p)][stages.indexOf(stage)]&&searchMatch(p);
 const inMode=p=>kind===mode[2]||(p.kind==="problem"&&(kind===mode[0]||p.platform==="LeetCode"));
 function mark(p,patch){
   const before=record(p);
   (db.dsa??={})[p.id]={...before,...patch};
   if(!save()){db.dsa[p.id]=before;return}
   closeSheet();render();
 }
 function revision(p){
   const r=record(p);
   modal(p.title,()=>'<p>'+E(p.topic)+" · "+E(p.platform)+'</p>'+external("Open problem",p.url)+
     field("Review on","reviewOn",r.due||offset(today(),1),"date")+
     '<div class="actions">'+[1,3,7,14].map(d=>btn("+"+d+" days",()=>{$("#reviewOn").value=offset(today(),d)})).join("")+'</div>'+
     btn("Save review",()=>{if(val("reviewOn"))mark(p,{due:val("reviewOn")})},"primary")+
     (r.due?btn("Clear review",()=>mark(p,{due:null})):""));
 }
 function row(p){
   const r=record(p),label=p.sheetOnly?"LearnYard sheet":p.platform;
   return '<div class="dsRow">'+button(r.done?icon("check"):"",()=>mark(p,{done:!r.done,due:r.done?null:r.due||offset(today(),3)}),"check "+(r.done?"done":""),(r.done?"Unmark ":"Complete ")+p.title)+
   button('<strong>'+E(p.title)+'</strong><small>'+E([p.topic,label].filter(Boolean).join(" · "))+" "+icon("link")+'</small>',()=>Device.browse(p.url),"dsProblem","Open "+p.title+" on "+label)+
   '<span class="dsLevel">'+tag(p.difficulty||p.kind,p.difficulty==="Easy"?"mint":p.difficulty==="Hard"?"peach":"iris")+'</span>'+
   button(r.due?E(due(p)?"Due":fmt(r.due)):icon("clock"),()=>revision(p),"dsReview "+(due(p)?"due":""),"Review "+p.title)+
   sq("star",()=>mark(p,{star:!r.star}),"Star "+p.title,r.star?"dsStar":"clear")+'</div>';
 }
 function sheet(){
   const groups=FRAZ.filter(g=>g.sheet===tab).map(g=>({...g,problems:g.problems.filter(inMode)}));
   const list=groups.flatMap(g=>g.problems), doneCount=ps=>ps.filter(p=>record(p).done).length;
   const complete=doneCount(list);
   const sections=groups.map(g=>{
      const rows=g.problems.filter(isMatch);
      if(!rows.length)return "";
      const open=opened.has(g.name)||((!!query||stage!=="Any status")&&!opened.has("closed:"+g.name));
      const count=doneCount(g.problems);
      return '<section class="dsGroup">'+button(icon(open?"down":"right")+'<b>'+E(g.name)+'</b>'+bar(count,g.problems.length)+'<span>'+count+' / '+g.problems.length+'</span>',()=>{
        opened.delete(open?g.name:"closed:"+g.name);opened.add(open?"closed:"+g.name:g.name);
        render();
      },"dsGroupHead",g.name)+(open?rows.map(row).join(""):"")+'</section>';
   }).join("");
   return head("DSA sheet","Fraz’s LearnYard collection. Repeated problems share a single mark.",external("Original sheet","https://learnyard.com/practice/dsa"))+
    '<div class="stack cadenceTools"><div class="dsTabs">'+sheets.map(s=>btn(s,()=>{tab=s;opened.clear();render()},tab===s?"primary":"")).join("")+'</div>'+
    '<div class="card dsSummary"><div class="between"><h2>'+complete+" of "+list.length+' entries complete</h2><b>'+(complete&&complete*100<list.length?"&lt;1":Math.floor(100*complete/(list.length||1)))+'%</b></div>'+bar(complete,list.length)+
    '<p>Mark a problem to review it in three days. Use the clock to change its date.</p><div class="dsFilters">'+field("Search problems and topics","dsSearch",query,"search")+select("Source","dsMode",mode,kind)+select("Progress","dsStage",stages,stage)+'</div></div>'+
    '<details class="card cpLinks"><summary>Competitive programming &amp; cheatsheets</summary><p>Practice with USACO Guide, CP-31 and CSES. Use Devhints for quick syntax lookups.</p><div class="actions">'+
    [["USACO Guide","https://usaco.guide/"],["CP-31","https://www.tle-eliminators.com/cp-sheet"],["CSES","https://cses.fi/problemset/"],["Devhints","https://devhints.io/"]].map(([title,url])=>external(title,url)).join("")+'</div></details>'+
    '<div class="dsList">'+(sections||empty("No matches. Try another sheet or filter."))+'</div></div>';
 }
 const sources={LeetCode:"https://leetcode.com/contest/",AtCoder:"https://atcoder.jp/contests/",Codeforces:"https://codeforces.com/contests",CodeChef:"https://www.codechef.com/contests"};
 const local=(k)=>{try{return JSON.parse(localStorage.getItem("rhythm-"+k))}catch{return null}};
 const cache=(k,v)=>{try{localStorage.setItem("rhythm-"+k,JSON.stringify(v))}catch{}};
 let schedule=local("contests")||{items:[]}, loading=false,failed=false;
 const upcoming=()=>schedule.items.filter(c=>c.to>Date.now());
 const shortDate=ms=>new Date(ms).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z/,"Z");
 function calendar(c,minutes,repeat=false){
    const esc=s=>s.replace(/([\\;,])/g,"\\$1").replace(/[\r\n]+/g," ");
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Cadence//Planner//EN","BEGIN:VEVENT","UID:"+c.id+"@cadence","DTSTAMP:"+shortDate(Date.now()),"DTSTART:"+shortDate(c.from),"DTEND:"+shortDate(c.to),"SUMMARY:"+esc(c.name),"URL:"+c.url];
    if(repeat)lines.push("RRULE:FREQ=DAILY");
    lines.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+esc(c.name),"TRIGGER:-PT"+minutes+"M","END:VALARM","END:VEVENT","END:VCALENDAR","");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar"}));
    a.download="Cadence-"+c.id+".ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 }
 function alarms(ask=false){
    if(typeof Device.alarms==="function")Device.alarms(JSON.stringify(Object.values(db.reminders||{})),db.briefSettings?.time||"",ask);
 }
 function reminder(c){
    const current=db.reminders?.[c.id];
    modal(c.name,()=>'<p>'+E(dateTime(c.from))+' · '+E(c.site)+'</p>'+select("Minutes before the start","lead",[5,10,15,30,60],current?.minutes||15)+
     '<p>'+(typeof Device.alarms==="function"?"Allow notifications. Android may delay delivery in battery saver.":"Import the downloaded .ics file in your calendar for an alert when Cadence is closed.")+'</p>'+
     btn("Save reminder",()=>{
       const minutes=+val("lead");
       if(c.from<=Date.now()+minutes*60000)return notice("Choose a shorter lead time.");
       (db.reminders??={})[c.id]={...c,minutes};
       if(!save())return;
       if(typeof Device.alarms==="function")alarms(true);else calendar(c,minutes);
       closeSheet();render();notice("Reminder saved");
     },"primary")+(current?btn("Remove reminder",()=>{delete db.reminders[c.id];commit();alarms();notice("Removed from Cadence. Remove any imported calendar event separately.")}):""));
 }
 function contests(){
    const items=upcoming().filter(c=>platform==="All platforms"||platform===c.site);
    const cached=schedule.at?"Last updated "+dateTime(schedule.at):"Schedule not loaded";
    return head("Contests","Times in "+Intl.DateTimeFormat().resolvedOptions().timeZone+". Registration is completed on the organizer’s site.",btn(loading?"Refreshing…":"Refresh",()=>refresh(true),"primary","sync"))+
    '<div class="stack cadenceTools"><div class="between">'+select("Platform","contestPlatform",["All platforms",...Object.keys(sources)],platform)+'<small role="status">'+E((failed?"Offline or feed unavailable. ":"")+cached)+'</small></div>'+
    '<div class="dsList">'+(items.map(c=>{
      const active=c.from<=Date.now(),r=db.reminders?.[c.id];
      const register=c.site==="Codeforces"?c.url.replace("/contest/","/contestRegistration/"):c.url;
      return '<section class="race"><div class="raceTime"><b>'+E(dateTime(c.from))+'</b><small>'+Math.round((c.to-c.from)/60000)+' minutes</small></div><div class="grow">'+tag(c.site,"mint")+(active?tag("Live","peach"):"")+'<h3>'+E(c.name)+'</h3></div><div class="actions">'+
      (active?"":btn(r?"Alert · "+r.minutes+" min":"Remind me",()=>reminder(c),r?"soft":"","clock"))+
      external(active||c.site==="CodeChef"?"Open contest":"Register",active?c.url:register)+'</div></section>';
    }).join("")||empty(loading?"Checking schedules…":"No upcoming contests in this view. Check the organizers below."))+'</div>'+
    '<section class="card stack"><h3>Official schedules</h3><div class="actions">'+Object.entries(sources).map(([s,u])=>external(s,u)).join("")+'</div><small>Schedules from ContestRadar, Contest Hive and CodeChef may change. Check the organizer before competing.</small><div class="actions">'+link("ContestRadar",()=>Device.browse("https://contestradar.vercel.app/developers"))+link("Contest Hive",()=>Device.browse("https://contest-hive.github.io/docs/platforms/all"))+'</div></section></div>';
 }
 async function refresh(force=false){
    if(loading||(!force&&Date.now()-schedule.at<900000))return;
    loading=true;if(page==="contests")render();
    try{
      const next=await cloudUI.request("contests");
      if(!Array.isArray(next.items))throw Error();
      schedule=next;cache("contests",next);failed=false;
      let moved=false;
      for(const c of next.items)if(db.reminders?.[c.id]&&db.reminders[c.id].from!==c.from){
        db.reminders[c.id]={...db.reminders[c.id],...c};moved=true;
      }
      if(moved){save();alarms();notice("Start time changed. Refresh any imported calendar event.")}
    }catch{failed=true}
    finally{loading=false;if(["contests","brief"].includes(page)&&$("#layer").hidden)render()}
 }
 const types=["Interview","Deadline","Important email","Learning goal","Subscription renewal"];
 const items=()=>Object.values(db.briefItems||{}).sort((a,b)=>a.date.localeCompare(b.date));
 const pendingTasks=()=>db.tasks.filter(t=>t.period==="Day"&&t.start<=today()&&!done(t,t.start)).map(t=>t.title);
 function item(type,old={}){
   modal(old.id?"Edit entry":"Add to your brief",()=>select("Type","itemType",types,type)+field("Title","itemName",old.title)+field("Date","itemDate",old.date||today(),"date")+field("Time (optional)","itemTime",old.time||"","time")+field("HTTPS link (optional)","itemUrl",old.url||"","url")+
    btn("Save entry",()=>{
      const x={type:val("itemType"),id:old.id||uid(),title:val("itemName"),date:val("itemDate"),time:val("itemTime"),url:val("itemUrl")};
      if(!x.title||!x.date||(x.url&&!/^https:\/\/[^/]/.test(x.url)))return notice("Check the title, date and link.");
      (db.briefItems??={})[x.id]=x;commit();
    },"primary")+(old.id?btn("Remove",()=>{delete db.briefItems[old.id];commit()}):""));
 }
 function settings(){
   const prefs=db.briefSettings||{};
   modal("Personalize mornings",()=>field("City for Open-Meteo","city",prefs.city||"")+
     field("Daily reminder (clear to disable)","morning",prefs.time||"","time")+
     "<p>Only your city is sent for weather. GitHub uses your linked public username. Choose a morning time for "+(typeof Device.alarms==="function"?"an Android notification. Android may delay alerts.":"a recurring calendar file. Import it once and adjust or delete it in your calendar.")+"</p>"+
     btn("Save preferences",()=>{
       const time=val("morning");
       db.briefSettings={city:val("city"),time};commit();alarms(!!time);loadBrief(true);
       if(time&&typeof Device.alarms!=="function"){
         const d=new Date(today()+"T"+time);
         if(d.getTime()<Date.now())d.setDate(d.getDate()+1);
         calendar({from:+d,to:+d+600000,url:cloudUI.origin+"/#brief",name:"Cadence morning brief",id:"morning"},0,true);
       }
     },"primary"));
 }
 const cleanList=v=>Array.isArray(v)?v.filter(s=>typeof s==="string").slice(0,60):[];
 const incoming=()=>cloudUI.feeds().brief;
 function latest(){
   const source=cloudUI.feeds().session;
   const local=Object.values(db.sessions||{}).sort((a,b)=>b.at-a.at)[0];
   if(!source?.value?.project||source.at<=(local?.at||0))return local;
   const s=source.value;
   return {at:source.at,project:String(s.project),branch:String(s.branch||""),files:cleanList(s.files),tabs:cleanList(s.tabs),tasks:cleanList(s.tasks),notes:String(s.notes||""),next:String(s.next||"")};
 }
 function session(s=latest()||{}){
   const repo=repos.find(r=>!r.star);
   modal("Save coding session",()=>field("Active project","projectName",s.project||repo?.name||"")+
    field("Git branch","branchName",s.branch||"","text",'placeholder="Current working branch"')+
    area("Modified files, one per line","sessionFiles",(s.files||[]).join("\n"))+
    area("Relevant tabs or HTTPS links","sessionTabs",(s.tabs||[]).join("\n"))+
    area("Pending tasks","sessionTasks",(s.tasks||pendingTasks()).join("\n"))+
    area("Development notes","sessionNotes",s.notes||"")+area("Next steps","sessionNext",s.next||"")+
    btn("Save session",()=>{
      if(!val("projectName"))return notice("Enter a project name.");
      const lines=id=>val(id).split("\n").map(x=>x.trim()).filter(Boolean).slice(0,60);
      const row={project:val("projectName"),branch:val("branchName"),files:lines("sessionFiles"),tabs:lines("sessionTabs"),tasks:lines("sessionTasks"),notes:val("sessionNotes"),next:val("sessionNext"),at:Date.now()};
      (db.sessions??={})[uid()]=row;commit();
    },"primary"));
 }
 function resume(){
   const s=latest();
   return '<section class="card stack continueWork"><div class="between"><h2>Continue where I left off</h2>'+btn("Save session",()=>session(),"soft","edit")+'</div>'+
    (s?'<div><h3>'+E(s.project)+'</h3><small>'+E([s.branch,dateTime(s.at)].filter(Boolean).join(" · "))+'</small></div>'+
    (s.next?'<p class="nextTask">'+E(s.next)+'</p>':"")+
    '<details><summary>Files, tabs and notes</summary>'+
    [["Modified files",s.files],["Open tabs",s.tabs],["Pending tasks",s.tasks],["Development notes",[s.notes]]].map(([title,xs])=>'<h3>'+title+'</h3>'+xs.map(x=>/^https:\/\//.test(x)?link(x,()=>Device.browse(x)):'<p>'+E(x)+'</p>').join("")).join("")+
    '</details>':"<p>Save a stopping point here or connect the optional VS Code extension to capture a project when you finish coding.</p>")+
    link("Connection guide",()=>Device.browse(cloudUI.origin+"/connections.html"))+'</section>';
 }
 let weather=null,activity=null,fetching=false;
 const handle=()=>accounts.find(a=>a.key.startsWith("GitHub~"))?.key.split("~")[1];
 // Keep weather requests on the user's device. The public shared host can be rate limited.
 async function forecast(city){
   const read=async url=>{
     const response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000)});
     if(!response.ok)throw Error("Weather unavailable");
     return response.json();
   };
   const place=(await read("https://geocoding-api.open-meteo.com/v1/search?count=1&name="+encodeURIComponent(city))).results?.[0];
   if(!place)throw Error("City not found");
   const conditions=(await read("https://api.open-meteo.com/v1/forecast?current=temperature_2m,precipitation&latitude="+Number(place.latitude)+"&longitude="+Number(place.longitude))).current;
   if(!Number.isFinite(conditions.temperature_2m)||!Number.isFinite(conditions.precipitation)||conditions.precipitation<0)throw Error("Weather unavailable");
   return {city:place.name+", "+place.country,temperature:conditions.temperature_2m,rain:conditions.precipitation,source:"Open-Meteo"};
 }
 function weatherBlock(city){
   if(!city)return link("Choose city",settings);
   if(!weather?.city || weather.term!==city)return '<p>'+E(city)+(weather?.error?" · Unavailable. Refresh to retry.":" · Checking…")+'</p>';
   const met=weather.source==="MET Norway";
   const until=met?" mm forecast over the next hour":" mm precipitation";
   return "<h3>"+E(weather.temperature)+" °C · "+E(weather.city)+"</h3><p>"+E(weather.rain)+until+" · "+E(dateTime(met&&weather.time?Date.parse(weather.time):weather.at))+"</p>"+
   (weather.stale?"<small>Last available reading. Refresh failed.</small>":"")+
   (met?link("Forecast by MET Norway",()=>Device.browse("https://www.met.no/en"))+" · "+link("CC BY 4.0",()=>Device.browse("https://creativecommons.org/licenses/by/4.0/"))+" · ":"")+
   link(met?"City lookup by Open-Meteo":"Open-Meteo",()=>Device.browse("https://open-meteo.com/"));
 }
 async function loadBrief(force=false){
   if(fetching)return;
   fetching=true;
   const city=db.briefSettings?.city,user=handle();
   async function get(path,term,previous){
     if(!term)return null;
     if(!force&&previous?.term===term&&Date.now()-(previous.retryAt||previous.at)<(previous.error||previous.stale?60000:3600000))return previous;
     try{
        const fallback=()=>cloudUI.request(path+encodeURIComponent(term));
        const value=path.startsWith("weather")?await forecast(term).catch(fallback):await fallback();
        return {...value,term,at:Date.now()};
      }catch{
         if(path.startsWith("weather")&&previous?.term===term&&previous.city&&Date.now()-previous.at<10800000)return {...previous,stale:true,retryAt:Date.now()};
         return {error:true,term,at:Date.now()}
      }
   }
   [weather,activity]=await Promise.all([get("weather?city=",city,weather),get("activity?user=",user,activity)]);
   fetching=false;
   if(city!==db.briefSettings?.city||user!==handle())return loadBrief();
   if(page==="brief"&&$("#layer").hidden&&!document.activeElement?.matches("input,textarea"))render();
 }
 function block(title,content,tool=""){
   return '<section class="card briefBlock"><div class="between"><h2>'+E(title)+'</h2>'+tool+"</div>"+content+"</section>";
 }
 const line=(title,meta,fn)=>button("<strong>"+E(title)+"</strong><small>"+E(meta)+"</small>",fn,"briefLine");
 function brief(){
   const yesterday=offset(today(),-1);
   const pending=tasks("Day",yesterday).filter(t=>!done(t,yesterday));
   const data=incoming(),files=data?.value;
   const group=(type,title)=>{
     const custom=items().filter(x=>x.type===type);
     const list=custom.map(x=>'<div class="between">'+line(x.title,[fmt(x.date),x.time,x.date<today()?"Past date":""].filter(Boolean).join(" · "),()=>item(type,x))+(x.url?sq("link",()=>Device.browse(x.url),"Open link"):"")+'</div>');
     if(type==="Interview"||type==="Important email"){
       const feed=type==="Interview"?files?.interviews:files?.emails;
       if(Array.isArray(feed))for(const x of feed){
         if(!x?.title||(type==="Interview"&&x.at<Date.now()-3600000))continue;
         list.push(line(x.title,dateTime(x.at),()=>Device.browse(type==="Interview"?"https://calendar.google.com/":"https://mail.google.com/mail/u/0/#all/"+encodeURIComponent(x.id))));
       }
       list.push(data?'<small>Google update · '+E(dateTime(data.at))+'</small>':link("Connect Google",()=>Device.browse(cloudUI.origin+"/connections.html#google")));
     }
     if(type==="Deadline")for(const t of db.tasks.filter(t=>t.period==="Day"&&t.start>today()&&!done(t,t.start)).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,7))list.push(line(t.title,fmt(t.start),()=>dayPick(t.start)));
     return block(title,list.join("")||"<p>No entries yet.</p>",sq("plus",()=>item(type),"Add "+type,"soft"));
   };
   const dueItems=revisions().map(p=>line(p.title,p.platform+" · "+fmt(record(p).due),()=>revision(p)));
   for(const p of queue().filter(p=>db.reviews[p.id]))dueItems.push(line(p.title,p.site,()=>review(p)));
   const city=db.briefSettings?.city;
   const latestRepos=repos.filter(r=>!r.star&&r.pushed).sort((a,b)=>b.pushed.localeCompare(a.pushed)).slice(0,4);
   const events=activity?.items||latestRepos.map(r=>({action:"Push",name:r.name,time:r.pushed}));
   const gh=events.map(x=>line(x.name,x.action+" · "+dateTime(x.time),()=>Device.browse("https://github.com/"+x.name))).join("");
   const next=upcoming().slice(0,3);
   return head("Morning brief",new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}),btn("Refresh",()=>{loadBrief(true);refresh(true);cloudUI.queue()},"","sync")+btn("Personalize",settings,"primary"))+
   '<div class="cadenceTools briefGrid"><div class="stack">'+
     (interviewStudio.due()?block("Practice",interviewStudio.due()):"")+
   block("Today’s tasks",taskRows("Day")+taskRows("Habit"),sq("plus",()=>taskForm("Day"),"Add task","soft"))+
   block("Yesterday’s unfinished work",pending.map(t=>line(t.title,"Move to today",()=>{db.checks[keyFor(t,today())]=checked(t,yesterday);delete db.checks[keyFor(t,yesterday)];t.start=today();commit()})).join("")||"<p>No unfinished tasks.</p>")+
   group(types[1],"Upcoming deadlines")+group(types[0],"Scheduled interviews")+group(types[2],"Important emails")+
   group(types[4],"Subscription renewals")+'</div><div class="stack">'+resume()+
   block("Weather",weatherBlock(city))+
   block("DSA due for revision",dueItems.join("")||"<p>No reviews due today.</p>",link("Sheet",()=>go("dsa")))+
   group(types[3],"Learning goals")+
   block("GitHub activity",gh||(!handle()?link("Connect GitHub",addAccount):"<p>"+(activity?.error?"Refresh unavailable":"No recent public events")+"</p>"),link("Repos",()=>go("repo")))+
   block("Upcoming contests",next.map(c=>line(c.name,dateTime(c.from),()=>go("contests"))).join("")||"<p>Check the schedule for updates.</p>",link("All",()=>go("contests")))+'</div></div>';
 }
 function todayPanel(){
   const s=latest(),late=tasks("Day",offset(today(),-1)).filter(t=>!done(t,t.start)).length;
   return '<div class="briefStrip">'+button(icon("brief")+'<span><strong>Morning brief</strong><small>'+late+" unfinished · "+revisions().length+" DSA reviews"+(s?" · "+E(s.project):"")+"</small></span>",()=>go("brief"),"briefLaunch")+
    '<div class="actions">'+interviewStudio.resume()+btn("DSA sheet",()=>go("dsa"),"soft")+btn("Contests",()=>go("contests"),"soft")+btn("Save session",()=>session())+"</div></div>";
 }
 let lastPage="";
 function mount(){
   const entered=page!==lastPage;lastPage=page;
   if(page==="brief"&&entered){setTimeout(()=>loadBrief(),0)}
   if(["brief","contests"].includes(page)&&entered)setTimeout(()=>refresh(),0);
   if(page==="contests")$("#contestPlatform").onchange=e=>{platform=e.target.value;render()};
   if(page!=="dsa")return;
   $("#dsMode").onchange=e=>{kind=e.target.value;render()};
   $("#dsStage").onchange=e=>{stage=e.target.value;render()};
   $("#dsSearch").oninput=e=>{
     query=e.target.value;const pos=e.target.selectionStart;
     render();$("#dsSearch").focus({preventScroll:true});$("#dsSearch").setSelectionRange(pos,pos);
   };
 }
 function start(){
    alarms();
    if(typeof Device.destination==="function"&&Device.destination())go(Device.destination());
    if(typeof Device.exchange==="function"||typeof Device.selectJournal==="function"){
      refresh();loadBrief();
      setInterval(()=>{if(!document.hidden){refresh();loadBrief()}},900000);
      addEventListener("online",()=>{refresh(true);loadBrief(true)});
    }
 }
 return {mount,start,sheet,contests,brief,todayPanel,alarms,loadBrief};
})();
