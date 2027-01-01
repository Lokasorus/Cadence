import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
let job = null, created = 0;
function attempt() {
  job.state = "running";
  job.attempts++;
  if (job.attempts === 1) {
    job.state = "queued";
    return setTimeout(attempt,100);
  }
  job.state = "ready";
}
app.post("/api/export",(req,res) => {
  if (!job) {
    created++;
    job = {state:"queued",attempts:0};
    setTimeout(attempt,100);
  }
  res.location("/api/jobs/demo").status(job.state === "ready" ? 200 : 202).json(job);
});
app.get("/api/jobs/demo",(req,res) => {
  if (!job) return res.sendStatus(404);
  res.set("Cache-Control","no-store").json(job);
});
app.get("/api/stats",(req,res) => res.json({created}));
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
