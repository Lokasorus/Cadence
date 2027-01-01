import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
const titles = new Map([[1,"Grid"],[2,"SQL"]]);
app.get("/api/lessons/:id",(req,res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.sendStatus(400);
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id)) return res.sendStatus(400);
  if (!titles.has(id)) return res.sendStatus(404);
  res.json({id,title:titles.get(id)});
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
