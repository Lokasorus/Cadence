const assert = require("node:assert/strict");
const locate = require("../course/locate.cjs");
const plan = [
  "Low-level design | Machine coding | Pub/sub",
  "High-level design | Messaging | Pub/sub",
  "High-level design | Databases | Replication",
  "High-level design | Distributed systems | Replication",
  "Agentic AI | Tools | Evaluation",
  "Agentic AI | Projects | Evaluation",
  "Generative AI | Projects | Evaluation",
  "MERN full stack | Frontend | Forms",
  "MERN full stack | Backend | Forms",
  "Product management | Discovery | Forms",
];
const articles = [
  {id:"pub", p:"lld", g:"Machine coding", title:"Pub/sub"},
  {id:"messages", p:"system", g:"Messaging", title:"Pub/sub"},
  {id:"db", p:"system", g:"Databases", title:"Replication"},
  {id:"agent", p:"ai", g:"Agentic AI", module:"Projects", title:"Evaluation"},
  {id:"model", p:"ai", g:"Generative AI", title:"Evaluation"},
];
const form = { id: "mern-forms", p: "mern", g: "MERN full stack", module: "Frontend", title: "Forms" };
articles.push(form, {...form, id:"pm-form", p:"product", g:"Product management", module:"Discovery"});
const find = locate(plan, articles);
assert.equal(find("MERN full stack", "Frontend", "Forms").id, "mern-forms");
assert.equal(find("Product management", "Discovery", "Forms").id, "pm-form");
assert.throws(() => locate(plan, [{...form, module: undefined}]), /check route/);
assert.throws(() => locate(plan, [{...form, p: "product"}]), /check route/);
assert.equal(find("High-level design", "Messaging", "Pub/sub").id, "messages");
assert.equal(find("Low-level design", "Machine coding", "Pub/sub").id, "pub");
assert.equal(find("High-level design", "Distributed systems", "Replication"), undefined);
assert.equal(find("Agentic AI", "Projects", "Evaluation").id, "agent");
assert.equal(find("Generative AI", "Projects", "Evaluation").id, "model");
assert.throws(() => locate(plan, [{...articles[0], p:"system"}]), /check route/);
assert.throws(() => locate(plan, [{...articles[3], module:undefined}]), /check route/);
assert.throws(() => locate(plan, [...articles, articles[1]]), /Duplicate article/);
console.log("Track, route, module and duplicate checks passed");
