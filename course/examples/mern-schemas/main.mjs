import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {z} from "zod";
const app = express();
const accepted = [];
const contract = z.strictObject({
  title:z.string().trim().min(1).max(80),
  minutes:z.number().int().min(1).max(180)
});
function media(req,res,next) {
  if (!req.is("application/json")) return res.sendStatus(415);
  next();
}
function validate(req,res,next) {
  const result = contract.safeParse(req.body);
  if (!result.success) {
    const fields = result.error.issues.map(i => i.path.join(".") || "body");
    return res.status(422).json({fields});
  }
  res.locals.input = result.data;
  next();
}
app.post("/tasks",media,express.json({limit:"8kb"}),validate,(req,res) => {
  accepted.push(res.locals.input);
  res.status(201).json(res.locals.input);
});
app.use((err,req,res,next) => {
  if (err.type === "entity.parse.failed") return res.sendStatus(400);
  next(err);
});

const post = body => request(app).post("/tasks").send(body);
await post({title:" Grid ",minutes:30}).expect(201,{title:"Grid",minutes:30});
await post({title:"JS",minutes:180}).expect(201);
const bad = await post({title:" ",minutes:"30"}).expect(422);
assert.deepEqual(bad.body.fields,["title","minutes"]);
await post({title:"JS",minutes:1,owner:"demo"}).expect(422,{fields:["body"]});
await request(app).post("/tasks").type("json").send("{").expect(400);
await post("plain").expect(415);
assert.equal(accepted.length,2);
console.log(JSON.stringify(accepted));
console.log("invalid fields", bad.body.fields.join(","));
