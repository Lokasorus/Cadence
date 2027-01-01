import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
function repository() {
  const rows = [];
  return {
    count(owner) { return rows.filter(t => t.owner === owner && !t.done).length; },
    add(owner,title) {
      const task = {id:rows.length + 1,owner,title,done:false};
      rows.push(task);
      return {...task};
    }
  };
}
function service(repo) {
  return function create(owner, title) {
    if (typeof title !== "string" || !title.trim()) return {kind:"invalid"};
    if (repo.count(owner) >= 2) return {kind:"full"};
    return {kind:"created",task:repo.add(owner,title.trim())};
  };
}
function application(create) {
  const app = express();
  app.use(express.json());
  app.post("/tasks", (req,res) => {
    const result = create("A",req.body?.title);
    if (result.kind === "invalid") return res.sendStatus(422);
    if (result.kind === "full") return res.sendStatus(409);
    const {id,title} = result.task;
    res.status(201).json({id,title});
  });
  return app;
}

const repo = repository();
const create = service(repo);
assert.equal(create("A","Grid").kind,"created");
const api = request(application(create));
const add = title => api.post("/tasks").send({title});
await add(" Flex ").expect(201,{id:2,title:"Flex"});
await add("Loops").expect(409);
await add(" ").expect(422);
assert.equal(create("B","Grid").kind,"created");
assert.equal(repo.count("A"),2);
console.log("open",repo.count("A"),repo.count("B"));
console.log("import at limit",create("A","Extra").kind);
