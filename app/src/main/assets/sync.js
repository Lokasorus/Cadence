"use strict";
const cloudUI = (() => {
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const map = (x) => x && typeof x === "object" && !Array.isArray(x);
  const rejectKey = (k) =>
    ["__proto__", "prototype", "constructor"].includes(k);
  function valid(j) {
    if (
      !map(j) ||
      j.version !== 1 ||
      !Array.isArray(j.tasks) ||
      j.tasks.some(
        (t) =>
          typeof t?.title !== "string" ||
          !Number.isInteger(t.target) ||
          typeof t.start !== "string" ||
          typeof t.id !== "string",
      ) ||
      new Set(j.tasks.map((t) => t.id)).size !== j.tasks.length
    )
      throw Error("Invalid journal");
    for (let k of Object.keys(fresh()))
      if (!["tasks", "version"].includes(k) && !map(j[k]))
        throw Error("Invalid journal");
    JSON.stringify(j, (k, v) => {
      if (rejectKey(k)) throw Error("Invalid field");
      return v;
    });
    return j;
  }
  function project(j) {
    let out = {};
    for (const k of [
      ...Object.keys(fresh()),
      "minutes",
      "webNotes",
      "designStats",
      "workshop",
      "theme",
      "quiet",
      "freeModel",
      "dsa", "reminders", "briefItems", "briefSettings", "sessions",
    ])
      if (k in j) out[k] = j[k];
    return out;
  }
  function merge(base, local, remote, conflicts = [], path = "") {
    if (equal(local, remote) || equal(remote, base)) return local;
    if (equal(local, base)) return remote;
    if (path === "/tasks") {
      const byID = (rows) =>
        Object.fromEntries((rows || []).map((t) => [t.id, t]));
      return Object.values(
        merge(byID(base), byID(local), byID(remote), conflicts, "/rows"),
      );
    }
    if (map(local) && map(remote)) {
      let out = {};
      for (let k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
        if (rejectKey(k)) throw Error("Unsafe key");
        let value = merge(
          base?.[k],
          local[k],
          remote[k],
          conflicts,
          path + "/" + k,
        );
        if (value !== undefined) out[k] = value;
      }
      return out;
    }
    if (
      Array.isArray(local) &&
      Array.isArray(remote) &&
      (path.endsWith("/marks") || path.startsWith("/logs/"))
    )
      return [...new Set([...local, ...remote])].filter(
        (x) =>
          !(base || []).includes(x) ||
          (local.includes(x) && remote.includes(x)),
      );
    conflicts.push(path);
    return remote;
  }
  const origin=typeof Device.cadenceSite==="function"?Device.cadenceSite():"https://cadence-study-labs.ceruleanray128.chatgpt.site";
  const native=()=>typeof Device.exchange==="function";
  const web=()=>typeof Device.selectJournal==="function";
  let me=null, busy=false, timer, status="", pending=new Map(), feeds={}, last=0;
  const key=k=>"cadence-"+k+"-"+me?.account;
  const recall=k=>web()?Device.get(key(k)):JSON.parse(localStorage.getItem(key(k))||"null");
  function keep(k,value){
    if(web()){
      // The web cache retains references. Keep the shared baseline independent of live edits.
      if(!Device.keep(key(k),structuredClone(value)))throw Error("Could not save the sync state.");
    } else localStorage.setItem(key(k),JSON.stringify(value));
  }
  function show(msg){
    status=msg;
    const el=document.getElementById("syncState");
    if(el)el.textContent=status;
  }
  async function request(path,body){
    let reply;
    if(native()){
      reply=await new Promise((resolve,reject)=>{
        const id=crypto.randomUUID();
        const expiry=setTimeout(()=>{pending.delete(id);reject(Error("Connection timed out."))},35000);
        pending.set(id,value=>{clearTimeout(expiry);resolve(value)});
        Device.exchange(id,path,body?JSON.stringify(body):"");
      });
    }else{
      const resp=await fetch("/api/"+path,{cache:"no-store",signal:AbortSignal.timeout(18000),
        ...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});
      reply={code:resp.status,data:await resp.json()};
    }
    if(reply.code!==200)throw Object.assign(Error(reply.data?.error||"Unable to connect."),{code:reply.code});
    return reply.data;
  }
  function receive(id,response){
    pending.get(id)?.(JSON.parse(response));pending.delete(id);
  }
  async function prepare(){
    if(!web())return;
    try{
      const auth=await request("me");
      me=auth.account?auth:null;
      if(me)sessionStorage.setItem("activeCadence",me.account);
      else sessionStorage.removeItem("activeCadence");
    }catch{
      const id=sessionStorage.getItem("activeCadence");
      if(id)me={account:id,email:"Offline account"};
      status="Offline. Changes stay on this device.";
    }
    if(me)Device.selectJournal(key("journal"));
  }
  function queue(){
    if(!me)return;
    clearTimeout(timer);timer=setTimeout(sync,1600);
  }
  const editing=()=>!$("#layer").hidden || document.activeElement?.matches("input,textarea,select,[contenteditable]") || Device.isStale?.();
  async function sync(){
    if(!me||Device.isStale?.())return;
    if(busy||editing()){queue();return}
    busy=true;
    show("Checking for changes…");
    try{
      for(let attempt=0;attempt<3;attempt++){
        const remote=await request("journal");
        if(remote.account!==me.account)throw Error("Account changed. Reload to continue.");
        if(editing()){queue();return}
        const local=valid(project(JSON.parse(JSON.stringify(db)))), conflicts=[];
        const base=recall("base")||{};
        const next=remote.doc?valid(merge(base,local,valid(remote.doc),conflicts)):local;
        if(conflicts.length)keep("recovery",local);
        if(!equal(next,remote.doc)){
          try{await request("journal",{account:me.account,revision:remote.revision,doc:next})}
          catch(e){if(e.code===409)continue;throw e}
        }
        // Rebase edits made while the conditional upload was in flight.
        if(Device.isStale?.())throw Error("Reload this tab before syncing.");
        const current=project(db);
        const applied=valid(merge(local,next,current));
        const changed=!equal(current,applied);
        if(changed){
          const updated={...db};
          for(const k of Object.keys(current))delete updated[k];
          Object.assign(updated,applied);
          if(!Device.save(JSON.stringify(updated)))throw Error("Save a backup and check device storage.");
          db=updated;
        }
        keep("base",next);
        const newFeeds=!equal(feeds,remote.feeds);
        feeds=remote.feeds||{};keep("feeds",feeds);
        last=Date.now();
        show((conflicts.length?"Conflict copy saved. ":"")+"Synced "+new Date(last).toLocaleTimeString());
        if(!equal(applied,next))queue();
        if(changed){colorSet();rebuild();rhythm.alarms();rhythm.loadBrief()}
        if(!editing()&&(changed||newFeeds||page==="account")&&!workshop.has(page))render();
        return;
      }
      show("Another device is editing. Retrying…");queue();
    }catch(e){show(e.code===401?"Session expired. Sign in again.":e.message+" Local changes retained.")}
    finally{busy=false}
  }
  async function start(){
    if(!native()&&!web())return;
    if(native()){
      const id=Device.linkedAccount();
      if(id)me={account:id,email:"Linked Android device"};
    }
    if(me){
      feeds=recall("feeds")||{};
      if(page==="brief"||page==="today")render();
      sync();
    }
    addEventListener("online",sync);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});
    setInterval(()=>{if(!document.hidden)sync()},90000);
    if(web()&&new URLSearchParams(location.search).has("accounts"))go("account");
  }
  async function grant(scope,revoke=false){
    try{
      const result=await request("grant",{scope,revoke});
      if(revoke){notice("Access revoked");sync();return}
      modal(scope==="pair"?"Connect Android":"Private connection key",()=>
        "<p>"+(scope==="pair"?"Paste this one-time code in the Android app within five minutes.":"Paste only into your own "+(scope==="brief"?"Google Apps Script properties":"Cadence editor extension")+". Expires in 90 days. This key can only write this feed.")+"</p>"+
        '<input readonly aria-label="Connection code" value="'+E(result.token)+'">'+
        btn("Copy",()=>Device.copy(result.token),"primary"));
    }catch(e){notice(e.message)}
  }
  async function pair(){
    const code=val("pairCode");
    if(!/^[a-f0-9]{32}$/.test(code))return notice("Paste the full Android link code.");
    try{
      await request("pair",{code});
      closeSheet();me={account:Device.linkedAccount(),email:"Linked Android device"};render();sync();
    }catch(e){notice(e.message)}
  }
  function signout(){
    if(busy)return notice("Wait for sync to finish.");
    ask("Sign out?","Local data remains on this device. Sync any offline changes before leaving.","Sign out",async()=>{
      clearTimeout(timer);
      if(native()){
        try{await request("unlink",{})}catch{Device.clearLink()}
        me=null;feeds={};show("");commit();
      }else{
        sessionStorage.removeItem("activeCadence");
        location.assign("/signout-with-chatgpt?return_to=%2F");
      }
    });
  }
  function guest(){
    const local=Device.get("journal");
    if(!local)return;
    ask("Bring in offline progress?","Merge this browser’s guest journal into your account. Existing account values win conflicts.","Merge",()=>{
      db={...db,...valid(merge({},valid(JSON.parse(local)),project(db)))};
      rebuild();commit();
    });
  }
  function view(){
    const login="/signin-with-chatgpt?return_to=%2F%3Faccounts%3D1";
    return '<section class="card stack"><div class="between"><h2>Cadence account</h2>'+tag(me?"Connected":"Local only",me?"mint":"iris")+'</div>'+
      (me?'<strong>'+E(me.email)+'</strong><div class="actions">'+btn("Sync now",sync,"primary","sync")+btn("Sign out",signout)+
        (web()?btn("Link Android",()=>grant("pair"),"soft")+ (Device.get("journal")?btn("Merge guest progress",guest):""):"")+
        (recall("recovery")?btn("Export recovery",()=>Device.backup(JSON.stringify({cadence:1,journal:recall("recovery")}))):"")+'</div>'+
        (web()?'<details><summary>Devices and connected tools</summary><p>New keys replace older keys for the same tool. Revoke to stop updates and remove its latest feed.</p>'+
        [["android","Android devices"],["session","VS Code"],["brief","Gmail and Calendar"]].map(([scope,title])=>'<div class="row"><b class="grow">'+title+'</b>'+(scope!=="android"?btn("Create key",()=>grant(scope)):"")+btn("Revoke",()=>ask("Revoke "+title+"?","This stops access on your linked tools.","Revoke",()=>{closeSheet();grant(scope,true)}))+'</div>').join("")+'</details>':""):
        '<p>Sign in or create an account with ChatGPT. Sync tasks, problem marks, study progress, notes and sessions across devices. Files and provider credentials stay local.</p>'+
        (native()?btn("Open sign-in",()=>Device.browse(origin+login),"primary")+
          "<p>Choose Link Android in your browser. Paste its code here to merge your local journal into that account. This journal stays linked to that account after sign-out.</p>"+
          field("One-time code","pairCode","","password",'autocomplete="off"')+btn("Link and sync",pair,"soft"):
          '<a class="btn primary" target="_top" href="'+login+'">Sign in or sign up</a>'))+
      '<small id="syncState" role="status">'+E(status)+'</small><small>Use a personal device. Back up before merging. When edits conflict, the cloud value wins and a local recovery copy is kept.</small></section>';
  }
  return {user:()=>me?.account||"",start,prepare,queue,view,request,receive,valid,merge,origin,feeds:()=>feeds};
})();
const browserSync=cloudUI;
