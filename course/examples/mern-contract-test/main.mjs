import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {z} from "zod";

const summary = z.object({
  id:z.string().min(1),title:z.string().trim().min(1)
});
const items = z.array(summary);
const absent = z.object({code:z.literal("workspace_missing")});
function labels(body) {
  return items.parse(body).map(t => t.id + " " + t.title);
}
assert.deepEqual(labels([]),[]);
assert.deepEqual(labels([{id:"7",title:" Grid ",color:"blue"}]),["7 Grid"]);
assert.throws(() => labels([{id:7,title:"Grid"}]),z.ZodError);
assert.throws(() => labels([{id:"7"}]),z.ZodError);

function provider(rows) {
  const app = express();
  app.get("/v1/workspaces/:id/tasks",(req,res) => {
    if (req.params.id !== "A")
      return res.status(404).json({code:"workspace_missing"});
    res.json(rows);
  });
  return app;
}
async function verify(app) {
  const api = request(app);
  const success = await api.get("/v1/workspaces/A/tasks")
    .expect(200).expect("Content-Type",/application\/json/);
  assert.deepEqual(labels(success.body),["7 Grid"]);
  const missing = await api.get("/v1/workspaces/B/tasks").expect(404);
  absent.parse(missing.body);
}
await verify(provider([{id:"7",title:"Grid",color:"green"}]));
await assert.rejects(verify(provider([{id:7,title:"Grid"}])),z.ZodError);
console.log("compatible provider passed");
console.log("numeric id rejected by consumer");
