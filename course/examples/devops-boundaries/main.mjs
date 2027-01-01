import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
const original = {id:"a",done:false};
const complete = task => ({...task,done:true});
const next = complete(original);
assert.equal(original.done,false);
assert.equal(next.done,true);
assert.deepEqual(complete(next),next);
console.log("unit transition stable");

const rows = new Map([["a",original]]);
const app = express();
app.route("/tasks/:id")
  .all((req,res,next) => {
    if (!rows.has(req.params.id)) return res.status(404).json({error:"missing"});
    next();
  })
  .put((req,res) => {
    const id = req.params.id;
    rows.set(id,complete(rows.get(id)));
    res.json(rows.get(id));
  })
  .get((req,res) => res.json(rows.get(req.params.id)));

function contract(row) {
  assert.equal(typeof row.id,"string");
  assert.equal(typeof row.done,"boolean");
}
for (let i=0; i<2; i++) {
  const r = await request(app).put("/tasks/a").expect(200);
  contract(r.body);
  assert.deepEqual(r.body,next);
}
await request(app).get("/tasks/a").expect(200,next);
await request(app).put("/tasks/b").expect(404,{error:"missing"});
assert.equal(rows.size,1);
assert.throws(() => contract({id:"a",done:"true"}),assert.AssertionError);
console.log("HTTP readback passed, string rejected");
