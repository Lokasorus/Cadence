import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import {MongoClient} from "mongodb";
import {MongoMemoryServer} from "mongodb-memory-server-core";
const mongo = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(mongo.getUri());
await client.connect();
const inbox = client.db("lab").collection("inbox");
await inbox.insertOne({_id:7,title:"Grid",revision:1,claimed:false});
function send(res,row) {
  return res.set("ETag",'"' + row.revision + '"')
    .set("Cache-Control","no-store").json({title:row.title,claimed:row.claimed});
}
app.get("/api/inbox/7",async (req,res) => send(res,await inbox.findOne({_id:7})));
app.put("/api/inbox/7",async (req,res) => {
  const tag = req.get("If-Match");
  if (!tag) return res.sendStatus(428);
  if (!/^"[1-9]\d{0,8}"$/.test(tag)) return res.sendStatus(400);
  const revision = Number(tag.slice(1,-1));
  const row = await inbox.findOneAndUpdate(
    {_id:7,revision,claimed:false},
    {$set:{claimed:true},$inc:{revision:1}},
    {returnDocument:"after"});
  if (!row) return res.sendStatus(412);
  send(res,row);
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
async function stop() {
  server.close();
  server.closeAllConnections();
  await client.close();
  await mongo.stop();
}
process.once("SIGINT",stop);
process.stdin.once("end",stop);
process.stdin.resume();
