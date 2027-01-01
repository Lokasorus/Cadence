import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {z} from "zod";
const app = express();
app.use(express.json({limit:"8kb"}));
const notes = new Map();
const content = z.string().trim().min(1).max(500);
const tag = n => '"v2-' + n.revision + '"';

function router(version) {
  const old = version === 1;
  const schema = old ? z.strictObject({text:content}) :
    z.strictObject({body:content});
  const api = express.Router();
  function send(res,n) {
    if (old) return res.json({id:n.id,text:n.body});
    return res.set("ETag",tag(n)).json(n);
  }
  api.post("/",(req,res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.sendStatus(422);
    const id = String(notes.size + 1);
    const body = old ? parsed.data.text : parsed.data.body;
    const n = {id,body,revision:1};
    notes.set(id,n);
    res.location(req.baseUrl + "/" + id).status(201);
    return send(res,n);
  });
  api.get("/:id",(req,res) => {
    const n = notes.get(req.params.id);
    if (!n) return res.sendStatus(404);
    return send(res,n);
  });
  if (!old) api.put("/:id",(req,res) => {
    const n = notes.get(req.params.id);
    if (!n) return res.sendStatus(404);
    if (!req.get("If-Match")) return res.sendStatus(428);
    if (req.get("If-Match") !== tag(n)) return res.sendStatus(412);
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.sendStatus(422);
    const next = {...n,body:parsed.data.body,revision:n.revision + 1};
    notes.set(n.id,next);
    return send(res,next);
  });
  return api;
}
app.use("/v1/notes",router(1));
app.use("/v2/notes",router(2));

const api = request(app);
const made = await api.post("/v1/notes").send({text:" Grid "})
  .expect(201,{id:"1",text:"Grid"});
assert.equal(made.headers.location,"/v1/notes/1");
const uri = "/v2/notes/1";
const read = await api.get(uri).expect(200,{id:"1",body:"Grid",revision:1});
const edit = body => api.put(uri).set("If-Match",read.headers.etag).send({body});
const changed = await edit("Flex").expect(200,{id:"1",body:"Flex",revision:2});
await edit("Late").expect(412);
await api.put(uri).send({body:"Late"}).expect(428);
const legacy = await api.get(made.headers.location).expect(200,{id:"1",text:"Flex"});
await api.post("/v2/notes").send({text:"wrong field"}).expect(422);
await api.get("/v1/notes/99").expect(404);
assert.equal(notes.size,1);
console.log("new",JSON.stringify(changed.body));
console.log("old",JSON.stringify(legacy.body));
