import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
const app = express();
const router = express.Router();
app.use((req,res,next) => {
  res.locals.trace = ["app"];
  next();
});
router.use((req,res,next) => {
  res.locals.trace.push("router");
  next();
});
router.get("/summary", (req,res) => {
  res.json({count:1,trace:[...res.locals.trace,"summary"]});
});
router.get("/:id", (req,res) => {
  const found = req.params.id === "7";
  res.status(found ? 200 : 404).json({
    name:found ? "Grid" : null,trace:[...res.locals.trace,"member"]
  });
});
app.use("/tasks",router);
app.use((req,res) =>
  res.status(404).json({trace:[...res.locals.trace,"fallback"]}));

const api = request(app);
for (const [path,status,trace] of [
  ["/tasks/summary",200,"app/router/summary"],
  ["/tasks/7",200,"app/router/member"],
  ["/tasks/8",404,"app/router/member"],
  ["/other",404,"app/fallback"]
]) {
  const response = await api.get(path).expect(status);
  assert.equal(response.body.trace.join("/"),trace);
  if (path.endsWith("summary")) assert.equal(response.body.count,1);
  console.log(path,status,trace);
}
