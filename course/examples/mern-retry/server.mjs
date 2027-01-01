import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
let calls = 0;
app.get("/api/tasks",(req,res) => {
  res.set("Cache-Control","no-store");
  calls++;
  if (calls === 1) return res.status(503).json({error:"temporary"});
  res.json(calls === 2 ? [] : ["Grid"]);
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
