const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path"),vm=require("node:vm");
const scripts=["practice-bank","computer-lab","case-labs","flex-bank","assessment"];
const {assessment:a,flexBank:bank,practiceBank:all}=vm.runInNewContext(scripts.map(f=>fs.readFileSync(path.join(__dirname,"../app/src/main/assets",f+".js"),"utf8")).join("\n")+"\n;({assessment,flexBank,practiceBank})");
assert.equal(bank.items.length,24);
assert.equal(new Set(bank.items.map(x=>x.id)).size,24);
for(const t of bank.items) {
 const answer=t.type==="Select all"?{selected:t.key}:{draft:String(Array.isArray(t.key)?t.key[0]:t.key)};
 assert.equal(a.grade({...t,...answer},false),1,t.id);
 assert.equal(a.grade({...t,draft:" "},true),0,t.id);
 assert.equal(a.grade({...t,draft:"not an answer"},true),0,t.id);
 if(t.options){
   assert.equal(a.grade({...t,selected:[t.key[0]]},true),.5);
   assert.equal(a.grade({...t,selected:[...t.key,t.options.at(-1)]},true),-.25);
 }
 if(t.tolerance){
   assert.equal(a.grade({...t,draft:String(t.key+t.tolerance)},false),1,t.id);
   assert.equal(a.grade({...t,draft:String(t.key+t.tolerance*1.01)},false),0,t.id);
 }
}
for(const [label,sections] of Object.entries(all.presets)){
 assert.equal(sections.reduce((s,r)=>s+r[2],0),100,label);
 const ids=sections.flatMap(r=>r.slice(3));
 assert(ids.every(id=>all.tasks[id]),label);
 assert.equal(ids.length,new Set(ids).size,label);
}
const cfg={preset:"Custom test",format:"All formats",subject:"All subjects",quantity:40};
const pick=seed=>a.choose(cfg,[],seed).picked.map(t=>t.id).join(" ");
assert.equal(pick("test"),pick("test"));
assert.notEqual(pick("test"),pick("other"));
const history=[{kind:"Assessment",finished:12,id:"foo",items:[{id:"q0",grade:0},{id:"q1",grade:1,flags:true},{id:"q2",grade:1}]}];
assert.equal(a.choose({...cfg,preset:"Revision set"},history,"seed").picked.map(t=>t.id).join(","),"q0,q1");
assert.equal(a.choose({...cfg,preset:"Adaptive practice"},history,"seed").picked[0].id,"q0");
const attempt=history[0];attempt.manifest=a.manifest(attempt,15,"label");
const next={...attempt,id:"b",finished:24};
assert(a.comparable(next,attempt));
for (const delta of [{negative:true},{minutes:10},{bank:"old"},{scoring:"bad"}])
 assert(!a.comparable({...next,manifest:{...next.manifest,...delta}},attempt));
console.log(Object.keys(all.tasks).length,"authored items,",Object.keys(all.presets).length,"presets. All answer formats, scoring, order, uniqueness and comparisons passed.");
