import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import {Draft,Created} from "./schema.js";
const rows = [];
app.post("/api/tasks",(req,res) => {
  const parsed = Draft.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({field:"title"});
  const task = Created.parse({id:rows.length + 1,...parsed.data});
  rows.push(task);
  res.status(201).json(task);
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
