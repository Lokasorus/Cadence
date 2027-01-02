// Identity comes from Sites dispatch or a revocable, scope-limited device grant.
const encode = s => new TextEncoder().encode(s);
const digest = async s => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encode(s))), x=>x.toString(16).padStart(2,"0")).join("");
const randomId = () => crypto.randomUUID().replaceAll("-","");
const unpack = async (bytes, method) => new Response(new Response(bytes).body.pipeThrough(method));
const denied = () => json({error:"Sign in or reconnect your device."},401);

async function service(req,env,url) {
  const action = url.pathname.slice(5);
  if (action==="contests" && req.method==="GET") return contestList();
  if(action==="weather" && req.method==="GET")return cityWeather(url.searchParams.get("city")?.trim());
  if(action==="activity" && req.method==="GET"){
    const user=url.searchParams.get("user");
    if(!/^[\w-]{1,39}$/.test(user||"")) return json({error:"Check handle."},400);
    const items=await remote("https://api.github.com/users/"+user+"/events/public?per_page=5");
    return json({items:items.map(x=>({name:x.repo.name,action:x.type.replace(/Event$/,""),time:x.created_at}))});
  }
  const key = req.headers.get("X-Cadence-Key");
  const user = req.headers.get("oai-authenticated-user-id");
  const who = user && req.headers.has("oai-authenticated-user-email") ? user : null;
  if(req.method==="POST"){
    if(req.headers.get("content-type")?.split(";")[0]!=="application/json" ||
       (!key && req.headers.get("origin")!==url.origin)) return json({error:"Invalid request."},403);
    if(+req.headers.get("content-length")>11*1024*1024) return json({error:"Journal too large."},413);
  }else if(req.method!=="GET") return json({},405);
  const sql=(query,...values)=>env.DB.prepare(query).bind(...values);
  const now=Date.now();
  const hash=key?await digest(key):null;
  const grant=key?await sql("SELECT owner,scope FROM connections WHERE digest=? AND expires>?",hash,now).first():null;
  if(key && !grant) return denied();
  if(action==="pair" && req.method==="POST" && grant?.scope==="pair"){
    const used=await sql("DELETE FROM connections WHERE digest=? AND scope='pair' AND expires>? RETURNING owner",hash,now).first();
    if(!used) return denied();
    const token=randomId()+randomId();
    await sql("INSERT INTO connections VALUES(?,?,?,?)",await digest(token),used.owner,"android",now+90*86400000).run();
    return json({token,account:await digest(used.owner)});
  }
  if(grant && grant.scope!=="android"){
    if(action!=="incoming" || req.method!=="POST" || !["brief","session"].includes(grant.scope))return denied();
    const value=await req.json();
    const data=JSON.stringify({at:now,value});
    if(!value||typeof value!=="object"||data.length>32000)return json({error:"Check snapshot."},400);
    await sql("INSERT INTO incoming VALUES(?,?,?) ON CONFLICT(owner,scope) DO UPDATE SET data=excluded.data",grant.owner,grant.scope,data).run();
    return json({ok:true});
  }
  const owner=grant?.owner||who;
  if(!owner) return action==="me"?json({account:null}):denied();
  const account=await digest(owner);
  if(action==="practice"){
    if(req.method==="GET"){
      const rows=await sql("SELECT id,started,deadline,submitted,report FROM practice_attempts WHERE owner=? ORDER BY started DESC LIMIT 50",owner).all();
      return json({account,now,items:rows.results.map(r=>({...r,report:r.report?JSON.parse(r.report):null}))});
    }
    const b=await req.json();
    if(b.account!==account)return denied();
    if(typeof b.id!=="string"||!/^[a-z0-9]{8,64}$/.test(b.id))return json({error:"Invalid attempt"},400);
    const id=b.id;
    if(b.op==="delete"){
      await sql("DELETE FROM practice_attempts WHERE owner=? AND id=?",owner,id).run();
      return json({account,id,removed:true});
    }
    if(b.op==="start"){
      const mins=b.minutes;
      if(!Number.isInteger(mins)||mins<1||mins>360)return json({error:"Invalid duration"},400);
      await sql("INSERT OR IGNORE INTO practice_attempts(owner,id,started,deadline) VALUES(?,?,?,?)",owner,id,now,now+mins*60000).run();
    }else if(b.op==="submit"){
      const r=b.report;
      if(!r||!["Interview","Assessment"].includes(r.kind)||typeof r.label!=="string"||r.label.length>150||typeof r.score!=="string"||r.score.length>120||!Number.isInteger(r.answered)||!Number.isInteger(r.total)||r.answered<0||r.answered>r.total||r.total>100||r.total<1)return json({error:"Invalid summary"},400);
      const report=JSON.stringify({label:r.label,score:r.score,kind:r.kind,total:r.total,answered:r.answered});
      await sql("UPDATE practice_attempts SET submitted=?,report=? WHERE owner=? AND id=? AND submitted IS NULL",now,report,owner,id).run();
    }else if(b.op!=="status")return json({error:"Invalid action"},400);
    const row=await sql("SELECT started,deadline,submitted FROM practice_attempts WHERE owner=? AND id=?",owner,id).first();
    if(!row)return json({error:"No attempt"},404);
    return json({account,id,now,...row,late:!!row.submitted&&row.submitted>row.deadline});
  }
  if(action==="me") return json({account,email:grant?"Linked Android device":req.headers.get("oai-authenticated-user-email")});
  if(action==="grant" && req.method==="POST" && !grant){
    const {scope,revoke}=await req.json();
    if(!["pair","session","brief","android"].includes(scope))return json({},400);
    if(scope==="android"&&!revoke)return denied();
    const token=randomId()+(scope==="pair"?"":randomId());
    const commands=[sql("DELETE FROM connections WHERE owner=? AND (scope=? OR expires<=?)",owner,scope,now)];
    if(revoke)commands.push(sql("DELETE FROM incoming WHERE owner=? AND scope=?",owner,scope));
    else commands.push(sql("INSERT INTO connections VALUES(?,?,?,?)",await digest(token),owner,scope,now+(scope==="pair"?300000:90*86400000)));
    if(revoke&&scope==="android")commands.push(sql("DELETE FROM connections WHERE owner=? AND scope='pair'",owner));
    await env.DB.batch(commands);
    return json(revoke?{ok:true}:{token});
  }
  if(action==="unlink" && grant && req.method==="POST"){
    await sql("DELETE FROM connections WHERE digest=?",hash).run();
    return json({ok:true});
  }
  if(action!=="journal")return json({},404);
  if(req.method==="GET"){
    const row=await sql("SELECT revision,data FROM journals WHERE owner=?",owner).first();
    const feeds=await sql("SELECT scope,data FROM incoming WHERE owner=?",owner).all();
    const doc=row?await (await unpack(new Uint8Array(row.data),new DecompressionStream("gzip"))).json():null;
    return json({account,revision:row?.revision||0,doc,feeds:Object.fromEntries(feeds.results.map(f=>[f.scope,JSON.parse(f.data)]))});
  }
  const {doc,revision,account:expected}=await req.json();
  if(expected!==account)return denied();
  if(doc?.version!==1||!Array.isArray(doc.tasks)||!Number.isSafeInteger(revision)||revision<0)return json({error:"Invalid journal."},400);
  const raw=encode(JSON.stringify(doc));
  if(raw.length>10485760)return json({error:"Journal exceeds 10 MB."},413);
  const packed=await (await unpack(raw,new CompressionStream("gzip"))).arrayBuffer();
  if(packed.byteLength>1800000)return json({error:"Compressed journal exceeds 1.8 MB. Export a backup."},413);
  const saved=revision===0
    ? await sql("INSERT OR IGNORE INTO journals VALUES(?,1,?)",owner,packed).run()
    : await sql("UPDATE journals SET data=?, revision=revision+1 WHERE owner=? AND revision=?",packed,owner,revision).run();
  return saved.meta.changes===1?json({revision:revision+1}):json({error:"Newer version"},409);
}

async function remote(url){
  const r=await fetch(url,{headers:{"User-Agent":"CadenceStudy/2.0","Accept":"application/json"},signal:AbortSignal.timeout(9000),cf:{cacheTtl:900,cacheEverything:true}});
  if(!r.ok)throw Error("Feed unavailable");
  return r.json();
}
const providers = {
  leetcode:["LeetCode",/^https:\/\/leetcode\.com\/contest\/[\w-]+\/?$/],
  codeforces:["Codeforces",/^https:\/\/codeforces\.com\/contest\/\d+\/?$/],
  atcoder:["AtCoder",/^https:\/\/atcoder\.jp\/contests\/[\w-]+\/?$/],
  codechef:["CodeChef",/^https:\/\/(www\.)?codechef\.com\/[A-Z0-9_]+\/?$/]
};
async function contestList(){
  const [radar,hive,chef]=await Promise.all(["https://contestradar.vercel.app/api/v1/contests","https://contest-hive.vercel.app/api/all","https://www.codechef.com/api/list/contests/all"].map(u=>remote(u).catch(()=>null)));
  const records=new Map();
  function add(site,name,url,start,end){
    const p=providers[site],from=Date.parse(start),to=Date.parse(end);
    if(!p||!p[1].test(url)||!name||!(to>from&&to>Date.now()))return;
    const id=site+"-"+url.replace(/\/$/,"").split("/").pop();
    records.set(id,{id,site:p[0],name:String(name).slice(0,180),url,from,to});
  }
  for(const x of radar?.data||[])add(x.platformKey,x.name,x.url,x.startTime,x.endTime);
  for(const site of Object.keys(providers))for(const x of hive?.data?.[site]||[])add(site,x.title,x.url,x.startTime,x.endTime);
  for(const x of [...(chef?.present_contests||[]),...(chef?.future_contests||[])])add("codechef",x.contest_name,"https://www.codechef.com/"+x.contest_code,x.contest_start_date_iso,x.contest_end_date_iso);
  if(!records.size)return json({error:"No fresh schedule. Check organizers."},503);
  return json({at:Date.now(),items:[...records.values()].sort((a,b)=>a.from-b.from)});
}

// Coordinates come from the city search, never a personal location or arbitrary URL.
async function cityWeather(city) {
  if(!city||city.length>70||/[\x00-\x1f]/.test(city))return json({error:"Check city."},400);
  const search=encodeURIComponent(city.normalize("NFC"));
  const read=async(url)=>{
    const response=await fetch(url,{
      redirect:"error",signal:AbortSignal.timeout(4100),
      headers:{"User-Agent":"CadenceInterviews/1.11 (https://cadence-interviews.onwardflea256.chatgpt.site)","Accept":"application/json"},
      cf:{cacheTtlByStatus:{"200-299":900,"400-599":0},cacheEverything:true}
    });
    if(!response.ok)throw Error("Upstream did not return a forecast.");
    return response.json();
  };
  let place;
  try{
    const found=await read("https://geocoding-api.open-meteo.com/v1/search?name="+search+"&count=1&language=en&format=json");
    place=found.results?.[0];
    if(!place)return json({error:"City not found."},404);
    if(!Number.isFinite(place.latitude)||!Number.isFinite(place.longitude)||Math.abs(place.latitude)>90||Math.abs(place.longitude)>180)throw Error();
  }catch{
    return json({error:"City search is temporarily unavailable. Retry shortly."},503);
  }
  const lat=place.latitude.toFixed(4),lon=place.longitude.toFixed(4);
  const name=[place.name,place.country].filter(Boolean).join(", ");
  const valid=(temperature,rain)=>Number.isFinite(temperature)&&temperature>=-100&&temperature<=70&&Number.isFinite(rain)&&rain>=0;
  try{
    const data=await read("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+"&current=temperature_2m,precipitation&timezone=GMT");
    const temperature=data.current?.temperature_2m,rain=data.current?.precipitation;
    if(valid(temperature,rain))return json({city:name,temperature,rain,source:"Open-Meteo",interval:data.current.interval||900});
  }catch{}
  try{
    const data=await read("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat="+lat+"&lon="+lon);
    const now=Date.now();
    const point=data.properties?.timeseries?.find(x=>Date.parse(x.time)<=now&&Date.parse(x.time)>now-3600000);
    const temperature=point?.data?.instant?.details?.air_temperature,rain=point?.data?.next_1_hours?.details?.precipitation_amount;
    if(valid(temperature,rain))return json({city:name,temperature,rain,source:"MET Norway",forecast:true,time:point.time,interval:3600});
  }catch{}
  return json({error:"Weather providers are temporarily unavailable. Try again shortly."},503);
}
