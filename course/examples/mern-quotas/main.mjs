import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {rateLimit} from "express-rate-limit";
let now = Date.parse("2027-01-01T23:59:30Z");
const usage = new Map();
const burst = rateLimit({
  windowMs:60000,limit:2,standardHeaders:"draft-7",legacyHeaders:false,
  keyGenerator:req => req.learner,
  message:{reason:"burst"}
});
function appFor(learner) {
  const app = express();
  app.post("/export",(req,res,next) => {
    req.learner = learner;
    next();
  },burst,(req,res) => {
    const day = Math.floor(now / 86400000);
    const id = req.learner + "/" + day;
    if (usage.has(id)) {
      const seconds = Math.ceil(((day + 1) * 86400000 - now) / 1000);
      return res.set("Retry-After",String(seconds)).status(429)
        .json({reason:"daily"});
    }
    usage.set(id,1);
    res.status(201).json({created:true});
  });
  return request(app);
}
const a = appFor("A"), b = appFor("B");
await a.post("/export").expect(201);
const daily = await a.post("/export").expect(429,{reason:"daily"});
assert.equal(daily.headers["retry-after"],"30");
const fast = await a.post("/export").expect(429,{reason:"burst"});
assert.ok(Number(fast.headers["retry-after"]) > 0);
await b.post("/export").expect(201);
now += 30000;
await b.post("/export").expect(201);
assert.equal(usage.size,3);
console.log("daily wait",daily.headers["retry-after"],"seconds");
console.log("burst",fast.status,"units",usage.size);
