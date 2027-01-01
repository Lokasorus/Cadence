import http from "node:http";
import {MongoClient} from "mongodb";
const client = new MongoClient("mongodb://db:27017",{serverSelectionTimeoutMS:2000});
const db = client.db("study_demo");
const tasks = db.collection("tasks");
await tasks.updateOne({_id:"grid"},{ $set:{title:"Grid"} },{upsert:true});
const app = http.createServer(async (req,res) => {
  try {
    if (req.url === "/ready") {
      await db.command({ping:1});
      return res.end("ready");
    }
    if (req.url === "/count") return res.end(String(await tasks.countDocuments()));
    res.writeHead(404).end();
  } catch {
    console.log("database unavailable");
    res.writeHead(503).end("offline");
  }
});
app.listen(8080);
process.once("SIGTERM",() => app.close(() => client.close()));
