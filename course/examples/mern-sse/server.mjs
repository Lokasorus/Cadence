import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
let revision = 0;
const listeners = new Set();
function snapshot(res) {
  const data = JSON.stringify({revision});
  res.write("id: " + revision + "\ndata: " + data + "\n\n");
}
app.get("/api/events",(req,res) => {
  res.set({"Content-Type":"text/event-stream","Cache-Control":"no-cache"});
  res.flushHeaders();
  listeners.add(res);
  res.on("close",() => listeners.delete(res));
  snapshot(res);
});
app.post("/api/publish",(req,res) => {
  revision++;
  for (const listener of listeners) snapshot(listener);
  res.status(204).end();
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
