import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import SwaggerParser from "@apidevtools/swagger-parser";
const item = {
  type:"object",required:["id","title"],
  properties:{id:{type:"string"},title:{type:"string"}}
};
const schema = {type:"array",items:item};
const spec = {
  openapi:"3.0.3",
  info:{title:"Revision API",version:"1.0.0"},
  paths:{"/v1/tasks":{get:{
    operationId:"listTasks",
    responses:{"200":{
      description:"All visible tasks",
      content:{"application/json":{schema}}
    }}
  }}}
};
const valid = await SwaggerParser.validate(structuredClone(spec));
const broken = structuredClone(spec);
delete broken.info;
await assert.rejects(SwaggerParser.validate(broken));
const op = valid.paths["/v1/tasks"].get;
const shape = op.responses["200"].content["application/json"].schema;

function verify(rows) {
  assert.equal(shape.type,"array");
  assert.ok(Array.isArray(rows));
  for (const row of rows) {
    assert.ok(row && typeof row === "object" && !Array.isArray(row));
    for (const key of shape.items.required) {
      assert.ok(Object.hasOwn(row,key));
      assert.equal(typeof row[key],shape.items.properties[key].type);
    }
  }
}
const app = express();
app.get("/v1/tasks",(req,res) => res.json([{id:"7",title:"Grid"}]));
const result = await request(app).get("/v1/tasks").expect(200)
  .expect("Content-Type",/application\/json/);
verify(result.body);
verify([]);
verify([{...result.body[0],color:"blue"}]);
assert.throws(() => verify([{id:7,title:"Grid"}]));
assert.throws(() => verify([{id:"7"}]));
console.log(op.operationId, result.status, JSON.stringify(result.body));
console.log("missing field and changed type detected");
