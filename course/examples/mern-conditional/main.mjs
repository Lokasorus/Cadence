import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
const app = express();
app.use(express.json());
const notes = new Map(), replies = new Map();
const tag = row => '"' + row.version + '"';

app.post("/notes",(req,res) => {
  const key = req.get("Idempotency-Key");
  const title = req.body?.title;
  if (!key || typeof title !== "string" || !title.trim())
    return res.sendStatus(400);
  let row = replies.get(key);
  if (row && row.title !== title.trim()) return res.sendStatus(409);
  if (!row) {
    row = {id:String(notes.size + 1),title:title.trim(),version:1};
    notes.set(row.id,row);
    replies.set(key,row);
  }
  res.set("ETag",tag(row)).status(201).json(row);
});
app.put("/notes/:id",(req,res) => {
  const row = notes.get(req.params.id);
  if (!row) return res.sendStatus(404);
  const match = req.get("If-Match");
  if (!match) return res.sendStatus(428);
  if (!/^"\d+"$/.test(match)) return res.sendStatus(400);
  if (match !== tag(row)) return res.sendStatus(412);
  const title = req.body?.title;
  if (typeof title !== "string" || !title.trim()) return res.sendStatus(422);
  const next = {...row,title:title.trim(),version:row.version + 1};
  notes.set(row.id,next);
  res.set("ETag",tag(next)).json(next);
});

const api = request(app);
const create = title => api.post("/notes").set("Idempotency-Key","K").send({title});
const first = await create("Grid").expect(201);
await create("Grid").expect(201,first.body);
await create("Trees").expect(409);
await api.put("/notes/1").send({title:"A"}).expect(428);
const edit = title => api.put("/notes/1").set("If-Match", first.headers.etag)
  .send({title});
const results = await Promise.all([edit("A"),edit("B")]);
const statuses = results.map(r => r.status).sort();
assert.deepEqual(statuses,[200,412]);
assert.equal(notes.size,1);
assert.equal(notes.get("1").version,2);
await create("Grid").expect(201,first.body);
console.log("notes",notes.size,"edits",statuses.join(","),"version",notes.get("1").version);
