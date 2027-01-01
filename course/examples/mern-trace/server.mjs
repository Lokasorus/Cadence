import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import {AsyncLocalStorage} from "node:async_hooks";
import {randomUUID} from "node:crypto";
import {setTimeout as wait} from "node:timers/promises";
const context = new AsyncLocalStorage();
function stage(name) {
  const store = context.getStore();
  store.events.push({name,id:store.id});
}
app.use("/api",(req,res,next) => {
  const id = randomUUID();
  res.set("X-Request-Id",id).set("Cache-Control","no-store");
  context.run({id,events:[]},next);
});
app.get("/api/tasks",async (req,res) => {
  const start = context.getStore();
  stage("start");
  await wait(req.query.slow === "1" ? 60 : 1);
  stage("complete");
  if (start.events.length !== 2 || start.events.some(e => e.id !== start.id))
    return res.sendStatus(500);
  res.json({id:context.getStore().id,count:2});
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
