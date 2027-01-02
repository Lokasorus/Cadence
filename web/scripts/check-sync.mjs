import { DatabaseSync } from "node:sqlite";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import app from "../dist/server/index.js";
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync("drizzle/0000_cadence.sql","utf8"));
sqlite.exec(readFileSync("drizzle/0001_practice.sql","utf8"));
const DB={
  prepare(s){return {bind(...v){
    const q=sqlite.prepare(s),args=v.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);
    return {run:()=>({meta:q.run(...args)}),first:()=>q.get(...args),all:()=>({results:q.all(...args)})}
  }}},
  batch:xs=>xs.map(x=>x.run())
};
async function api(user,path,body,key,code=200){
  const headers={"content-type":"application/json",origin:"https://cadence.test"};
  if(user)Object.assign(headers,{"oai-authenticated-user-id":user,"oai-authenticated-user-email":user+"@example.test"});
  if(key)headers["X-Cadence-Key"]=key;
  const res=await app.fetch(new Request(headers.origin+"/api/"+path,{headers,method:body?"POST":"GET",body:JSON.stringify(body)}),{DB});
  const result=await res.json();assert.equal(res.status,code,path+" "+(result.error||""));return result;
}
await api(null,"journal",undefined,null,401);
const {account}=await api("learner","me");
const doc={version:1,tasks:[],dsa:{"lc:two-sum":{done:true}},workshop:{abc:{note:"hello"}}};
await api("learner","journal",{revision:0,doc,account});
assert.equal((await api("other","journal")).doc,null);
const pair=await api("learner","grant",{scope:"pair"});
const android=await api(null,"pair",{},pair.token);
await api(null,"pair",{},pair.token,401);
assert.deepEqual((await api(null,"journal",undefined,android.token)).doc,doc);
await api(null,"journal",{revision:1,doc:{...doc,checks:{abc:1}},account},android.token);
await api("learner","journal",{revision:1,doc,account},null,409);
assert.equal((await api("learner","journal")).doc.checks.abc,1);
const editor=await api("learner","grant",{scope:"session"});
await api(null,"incoming",{project:"local"},editor.token);
await api(null,"journal",undefined,editor.token,401);
assert.equal((await api("learner","journal")).feeds.session.value.project,"local");
assert.deepEqual((await api("other","journal")).feeds,{});
await api(null,"practice",undefined,null,401)
const id="attempt0001"
const opened=await api("learner","practice",{id,account,op:"start",minutes:45})
const retry=await api(null,"practice",{id,account,op:"start",minutes:80},android.token)
assert.equal(opened.deadline,retry.deadline)
assert.equal((await api("other","practice")).items.length,0)
await api("other","practice",{id,account,op:"delete"},null,401)
const report={label:"SQL",kind:"Assessment",score:"4/4",answered:1,total:1}
const receipt=await api(null,"practice",{id,account,op:"submit",report},android.token)
assert.ok(receipt.submitted)
const second=await api("learner","practice",{id,account,op:"submit",report:{...report,score:"0"}})
assert.equal(second.submitted,receipt.submitted)
assert.deepEqual((await api("learner","practice")).items[0].report,report)
await api("learner","practice",{id,account,op:"delete"})
assert.equal((await api("learner","practice")).items.length,0)
console.log("Attempt deadline, owner isolation, immutable receipt and deletion passed.")
await api("learner","grant",{scope:"android",revoke:true});
await api(null,"journal",undefined,android.token,401);
console.log("SQLite fixture passed. Paired sync, isolation, stale writes, scoped input and revocation.");

