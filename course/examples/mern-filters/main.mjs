import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {z} from "zod";
const tasks = [
  {id:1,title:"C++ maps",done:false,tags:["code","exam"]},
  {id:2,title:"C++ sets",done:true,tags:["code"]},
  {id:3,title:"JS",done:false,tags:["code"]}
];
const tag = z.string().regex(/^[a-z]{1,20}$/);
const params = z.strictObject({
  q:z.string().max(80).optional(),
  done:z.enum(["true","false"]).optional(),
  tag:z.union([tag,z.array(tag).max(8)]).optional()
});
const app = express();
app.set("query parser","simple");
app.get("/tasks",(req,res) => {
  const parsed = params.safeParse(req.query);
  if (!parsed.success) return res.sendStatus(400);
  const {q="",done,tag=[]} = parsed.data;
  const terms = [...new Set(Array.isArray(tag) ? tag : [tag])];
  const text = q.trim().toLowerCase();
  const selected = tasks.filter(t =>
    (done === undefined || t.done === (done === "true")) &&
    t.title.toLowerCase().includes(text) &&
    terms.every(key => t.tags.includes(key)));
  res.json(selected.map(t => t.id));
});

const api = request(app);
const query = new URLSearchParams({q:" C++ ",done:"false"});
query.append("tag","code");
query.append("tag","exam");
const result = await api.get("/tasks?" + query).expect(200,[1]);
await api.get("/tasks?tag=code").expect(200,[1,2,3]);
await api.get("/tasks?q=.*").expect(200,[]);
await api.get("/tasks?done=true&done=false").expect(400);
await api.get("/tasks?dn=false").expect(400);
assert.equal(result.body.length,1);
console.log(query.toString(),JSON.stringify(result.body));
