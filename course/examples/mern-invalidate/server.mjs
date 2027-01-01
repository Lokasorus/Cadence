import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
const tasks = ["Grid"];
app.get("/api/tasks",(req,res) => res.set("Cache-Control","no-store").json(tasks));
app.post("/api/tasks",(req,res) => {
  if (tasks.includes("JS")) return res.sendStatus(409);
  tasks.push("JS");
  res.status(201).json({title:"JS"});
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
