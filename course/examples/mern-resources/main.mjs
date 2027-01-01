import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
const app = express();
app.use(express.json({limit:"8kb"}));
const store = new Map();
let sequence = 0;
app.get("/tasks", (req,res) => res.json([...store.values()]));
app.post("/tasks", (req,res) => {
  const title = req.body?.title;
  if (typeof title !== "string" || !title.trim())
    return res.status(422).json({error:"title required"});
  const task = {id:String(++sequence),title:title.trim()};
  store.set(task.id,task);
  res.location("/tasks/" + task.id).status(201).json(task);
});
app.get("/tasks/:id", (req,res) => {
  const row = store.get(req.params.id);
  if (!row) return res.sendStatus(404);
  res.json(row);
});
app.delete("/tasks/:id", (req,res) => {
  if (!store.delete(req.params.id)) return res.sendStatus(404);
  res.status(204).end();
});

const api = request(app);
await api.get("/tasks").expect(200,[]);
const made = await api.post("/tasks").send({title:" Grid "})
  .expect(201,{id:"1",title:"Grid"});
const uri = made.headers.location;
assert.equal(uri,"/tasks/1");
await api.get(uri).expect(200,made.body);
const removed = await api.delete(uri).expect(204);
assert.equal(removed.text,"");
await api.delete(uri).expect(404);
await api.post("/tasks").send({title:" "}).expect(422);
await api.get("/tasks").expect(200,[]);
console.log(made.status,uri,JSON.stringify(made.body));
console.log("delete",removed.status,"remaining",store.size);
