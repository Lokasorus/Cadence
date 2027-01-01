import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
class Missing extends Error {}
const app = express();
let serial = 0;
app.use((req,res,next) => {
  res.locals.instance = "/problems/" + ++serial;
  next();
});
app.get("/tasks/:id", async (req,res) => {
  await Promise.resolve();
  if (req.params.id === "fail") throw Error("storage fixture detail");
  if (req.params.id !== "7") throw new Missing();
  res.json({id:"7",title:"Grid"});
});
app.use((req,res,next) => next(new Missing()));
app.use((err,req,res,next) => {
  if (res.headersSent) return next(err);
  const missing = err instanceof Missing;
  const status = missing ? 404 : 500;
  const title = missing ? "Not Found" : "Internal Server Error";
  res.status(status).type("application/problem+json").json({
    type:"about:blank",title,status,instance:res.locals.instance
  });
});

const api = request(app);
await api.get("/tasks/7").expect(200,{id:"7",title:"Grid"});
const seen = new Set();
for (const [path,code] of [["/tasks/8",404],["/other",404],["/tasks/fail",500]]) {
  const r = await api.get(path).expect(code)
    .expect("Content-Type",/application\/problem\+json/);
  assert.equal(r.body.status,r.status);
  assert.equal(r.body.type,"about:blank");
  assert.doesNotMatch(r.text,/fixture|stack/);
  seen.add(r.body.instance);
  console.log(code,r.body.title,r.body.instance);
}
assert.equal(seen.size,3);
