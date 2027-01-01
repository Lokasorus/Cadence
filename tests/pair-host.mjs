import {createServer} from "node:http";
import {Readable} from "node:stream";
import { DatabaseSync } from "node:sqlite";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {default:app}=await import(pathToFileURL("dist/server/index.js"));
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
const server=createServer(async(req,res)=>{
 const chunks=[];for await (const c of req)chunks.push(c);
 const h=req.headers;
 if(!h["x-cadence-key"]){
  h["oai-authenticated-user-id"]="demo";
  h["oai-authenticated-user-email"]="demo@example.test";
 }
 const r=await app.fetch(new Request("http://127.0.0.1:"+server.address().port+req.url,{headers:h,method:req.method,body:chunks.length?Buffer.concat(chunks):undefined}),{DB});
 res.writeHead(r.status,Object.fromEntries(r.headers));Readable.fromWeb(r.body).pipe(res)
}).listen(0,"127.0.0.1",()=>console.log(server.address().port));
