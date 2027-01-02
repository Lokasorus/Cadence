import assert from "node:assert/strict";
import app from "../dist/server/index.js";
const calls=[];
let queue=[];
globalThis.fetch=async (url,options)=>{
  calls.push(new URL(url));
  assert.equal(options.redirect,"error");
  const item=queue.shift();
  if(item===undefined)throw Error("offline");
  return Response.json(item,{status:typeof item==="number"?item:200});
};
async function weather(city,...answers){
  calls.length=0;queue=answers;
  const url=new URL("https://example.test/api/weather");
  if(city!==null)url.searchParams.set("city",city);
  const response=await app.fetch(new Request(url),{});
  return {status:response.status,body:await response.json()};
}
const geo={results:[{name:"Dhanbad",country:"India",latitude:23.8,longitude:86.4}]};
const primary={current:{temperature_2m:0,precipitation:0}};
const point=(age)=>({time:new Date(Date.now()-age).toISOString(),data:{instant:{details:{air_temperature:15}},next_1_hours:{details:{precipitation_amount:1.1}}}});
const fallback={properties:{timeseries:[point(7200000),point(600000)]}};
for(const bad of [null,"  ","a".repeat(71),"a\nb"]){
  assert.equal((await weather(bad)).status,400);
  assert.equal(calls.length,0);
}
assert.equal((await weather("Unknown",{})).status,404);
const ok=await weather("Dhanbad & test",geo,primary);
assert.equal(ok.body.temperature,0);
assert.equal(ok.body.rain,0);
assert.equal(calls[0].searchParams.get("name"),"Dhanbad & test");
assert.equal(calls.length,2);
assert.equal((await weather("Unknown",503)).status,503);
for(const failure of [429,503,{current:{temperature_2m:null,precipitation:1}}]){
  const backup=await weather("Dhanbad",geo,failure,fallback);
  assert.equal(backup.status,200);
  assert.equal(backup.body.source,"MET Norway");
  assert.equal(backup.body.forecast,true);
  assert.equal(backup.body.time,fallback.properties.timeseries[1].time);
  assert.equal(backup.body.rain,1.1);
}
assert.equal((await weather("Dhanbad",geo,429,{properties:{timeseries:[point(7200000)]}})).status,503);
assert.equal((await weather("Dhanbad",geo,429,503)).status,503);
console.log("Weather validation, zero values, rate limits, fallback and stale readings passed.");

