import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
function createApp() {
  const app = express();
  const rows = new Map();
  app.use(express.json({limit:"4kb"}));
  app.post("/tasks",(req,res) => {
    const {id,title} = req.body ?? {};
    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id) ||
        typeof title !== "string" || !title.trim())
      return res.status(422).json({error:"invalid"});
    if (rows.has(id)) return res.status(409).json({error:"exists"});
    const task = {id,title:title.trim()};
    rows.set(id,task);
    res.location("/tasks/" + id).status(201).json(task);
  });
  app.get("/tasks/:id",(req,res) => {
    const row = rows.get(req.params.id);
    if (!row) return res.sendStatus(404);
    res.json(row);
  });
  return app;
}
const api = request(createApp());
const expected = {id:"7",title:"Grid"};
const first = await api.post("/tasks").send({id:"7",title:" Grid "})
  .expect("Content-Type",/application\/json/).expect(201,expected);
const path = first.headers.location;
assert.equal(path,"/tasks/7");
await api.get(path).expect(200,expected);
await api.post("/tasks").send({id:"7",title:"Other"}).expect(409,{error:"exists"});
await api.post("/tasks").send({id:"8",title:" "}).expect(422,{error:"invalid"});
await api.get("/tasks/8").expect(404);
await api.get(path).expect(200,expected);
await request(createApp()).get(path).expect(404);
console.log("created",path,"conflict preserved Grid, fresh app empty");
