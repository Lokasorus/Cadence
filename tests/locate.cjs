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
];
const articles = [
  {id:"pub", p:"lld", g:"Machine coding", title:"Pub/sub"},
  {id:"messages", p:"system", g:"Messaging", title:"Pub/sub"},
  {id:"db", p:"system", g:"Databases", title:"Replication"},
  {id:"agent", p:"ai", g:"Agentic AI", module:"Projects", title:"Evaluation"},
  {id:"model", p:"ai", g:"Generative AI", title:"Evaluation"},
];
const find = locate(plan, articles);
assert.equal(find("High-level design", "Messaging", "Pub/sub").id, "messages");
assert.equal(find("Low-level design", "Machine coding", "Pub/sub").id, "pub");
assert.equal(find("High-level design", "Distributed systems", "Replication"), undefined);
assert.equal(find("Agentic AI", "Projects", "Evaluation").id, "agent");
assert.equal(find("Generative AI", "Projects", "Evaluation").id, "model");
assert.throws(() => locate(plan, [{...articles[0], p:"system"}]), /check route/);
assert.throws(() => locate(plan, [{...articles[3], module:undefined}]), /check route/);
assert.throws(() => locate(plan, [...articles, articles[1]]), /Duplicate article/);
console.log("Track, route, module and duplicate checks passed");
