// Run the offline lesson catalogue and simulate interactions without a browser or network.
const fs=require("node:fs"), path=require("node:path"),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../app/src/main/assets');
const src=["mastery","labs","objects","units","fieldnotes","guide"].map(f=>fs.readFileSync(path.join(dir,f+'.js'),'utf8')).join("\n");
let events={},nodes={},clicked="";
const document={addEventListener(k,v){events[k]=v},getElementById(k){return $("#"+k)}};
const $=key=>nodes[key]??(nodes[key]={innerHTML:""});
const E=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const btn=(x,f)=>{clicked=f;return x},Device={browse(x){assert(x.startsWith("https://www.geeksforgeeks.org/"))}};
function press(guide){events.click({target:{closest(){return {dataset:{guide},parentElement:{querySelectorAll(){return []}}}}}})}
eval(src+"\n;("+function(){
 const all=Object.entries({...subjects,"Low-level design":objectLessons}).flatMap(([g,ls])=>ls.map((r,i)=>({...r,g,i}))).concat(topics.map((_,i)=>guide.model(i)));
 assert.equal(all.length,307);
 let count=0,explanations=0;
 const clean=html=>{assert(!/\bNaN\b|\[object Object\]|>undefined<|>\+?Infinity</.test(html),html.slice(0,500))};
 for (const u of all){
   const html=guide.read(u);
   assert(html.includes('Worked example')&&html.includes('How it works')&&html.includes('What to watch for'),u.title);
   clicked();clean(html);
   const run=guide.run(u,1);
   if(run.includes("Calculate this run"))explanations++;
   clean(run);assert(run.includes("Pin current run")&&run.includes("data-guide=\"guess0\""));
   press("pin");
   for(let n of [u.max||3,Math.ceil((u.max||3)/2),1]){
     guide.update(n);
     clean($("#fn-live").innerHTML);
     assert($("#fn-live").innerHTML.includes("Pinned in this session"));
     clean($("#fn-predict").innerHTML);
     press("guess0");
     assert($("#fn-predict .fn-response").innerHTML.includes("Try another setting"));clean($("#fn-predict .fn-response").innerHTML);
     press("again");count++;
   }
   press("clear");
   if(!u.results)for (let n of [1,u.max,Math.ceil(u.max/2)])assert(Object.values(u.run(n)).every(Number.isFinite),u.title);
 }
 console.log(all.length,"Read + Run lessons,",count,"comparison and prediction cycles,",explanations,"AI calculation guides");
 assert.equal(explanations,76);
}+")()")
