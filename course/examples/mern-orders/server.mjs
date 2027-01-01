import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import {MongoMemoryReplSet} from "mongodb-memory-server-core";
import {MongoClient} from "mongodb";
const mongo = await MongoMemoryReplSet.create({
  binary:{version:"8.3.16"},replSet:{count:1}
});
const client = new MongoClient(mongo.getUri());
await client.connect();
const db = client.db("orders");
const stock = db.collection("stock");
await stock.insertOne({_id:"guide",left:3});
const orders = await db.createCollection("orders");

app.post("/api/orders",async (req,res) => {
  const id = req.body?.id;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))
    return res.sendStatus(400);
  const session = client.startSession();
  try {
    const created = await session.withTransaction(async () => {
      if (await orders.findOne({_id:id},{session})) return false;
      const result = await stock.updateOne({_id:"guide",left:{$gte:2}},
        {$inc:{left:-2}},{session});
      if (!result.matchedCount) throw Error("out of stock");
      await orders.insertOne({_id:id,sku:"guide",units:2},{session});
      return true;
    });
    res.status(created ? 201 : 200).json({id});
  } catch (error) {
    res.sendStatus(error.message === "out of stock" ? 409 : 500);
  } finally { await session.endSession(); }
});
app.get("/api/summary",async (req,res) => {
  const row = await stock.findOne({_id:"guide"});
  res.set("Cache-Control","no-store").json({
    left:row.left,count:await orders.countDocuments()
  });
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
