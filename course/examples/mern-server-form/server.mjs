import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
const keys = new Set(["grid"]);
app.post("/api/tasks",(req,res) => {
  const raw = req.body?.title;
  if (typeof raw !== "string" || !raw.trim() || raw.trim().length > 60)
    return res.status(422).json({field:"title",code:"invalid"});
  const title = raw.trim(), key = title.toLowerCase();
  if (keys.has(key)) return res.status(409).json({field:"title",code:"taken"});
  keys.add(key);
  res.status(201).json({title});
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
