import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import {randomUUID,randomBytes} from "node:crypto";
import session from "express-session";
import {csrfSync} from "csrf-sync";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient} from "mongodb";
const mongo = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(mongo.getUri());
await client.connect();
const slots = client.db("lab").collection("slots");
await slots.insertOne({_id:7,remaining:1,members:[]});
app.use(session({secret:randomBytes(32).toString("hex"),name:"seat.sid",
  resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax"}}));
const {generateToken,csrfSynchronisedProtection} = csrfSync();
function send(req,res,row,status=200) {
  res.status(status).set("Cache-Control","no-store").json({
    remaining:row.remaining,mine:row.members.includes(req.session.visitor),
    proof:generateToken(req)
  });
}
app.get("/api/seat",async (req,res) => {
  req.session.visitor ??= randomUUID();
  send(req,res,await slots.findOne({_id:7}));
});
app.post("/api/seat",csrfSynchronisedProtection,async (req,res) => {
  const id = req.session.visitor;
  if (!id) return res.sendStatus(401);
  const won = await slots.findOneAndUpdate(
    {_id:7,remaining:{$gt:0},members:{$ne:id}},
    {$inc:{remaining:-1},$addToSet:{members:id}},
    {returnDocument:"after"});
  if (won) return send(req,res,won,201);
  const row = await slots.findOne({_id:7});
  send(req,res,row,row.members.includes(id) ? 200 : 409);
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
