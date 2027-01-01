import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
const rows = [[4,2],[2,5],[2,1],[2,3]]
  .map(([day,id]) => ({day,id}))
  .sort((a,b) => a.day - b.day || a.id - b.id);
const app = express();
app.get("/tasks",(req,res) => {
  const raw = req.query.after;
  let boundary = null;
  if (raw !== undefined) {
    if (typeof raw !== "string" || !/^\d+\.\d+$/.test(raw))
      return res.sendStatus(400);
    boundary = raw.split(".").map(Number);
    if (!boundary.every(Number.isSafeInteger)) return res.sendStatus(400);
  }
  const window = rows.filter(t => !boundary || t.day > boundary[0] ||
    (t.day === boundary[0] && t.id > boundary[1])).slice(0,3);
  const page = window.slice(0,2);
  const last = page.at(-1);
  const next = window.length > 2 ? last.day + "." + last.id : null;
  res.json({ids:page.map(t => t.id),next});
});

const api = request(app);
const first = await api.get("/tasks").expect(200,{ids:[1,3],next:"2.3"});
const second = await api.get("/tasks").query({after:first.body.next})
  .expect(200,{ids:[5,2],next:null});
assert.deepEqual([...first.body.ids,...second.body.ids],[1,3,5,2]);
await api.get("/tasks?after=4.2").expect(200,{ids:[],next:null});
await api.get("/tasks?after=2").expect(400);
await api.get("/tasks?after=2.3&after=2.5").expect(400);
console.log(JSON.stringify(first.body));
console.log(JSON.stringify(second.body));
