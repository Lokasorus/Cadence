import assert from "node:assert/strict";
import {MongoMemoryReplSet} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryReplSet.create({binary:{version:"8.3.16"},replSet:{count:1}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const slots = db.collection("slots");
  await slots.insertOne({_id:1,remaining:1});
  await db.createCollection("reservations");
  const bookings = db.collection("reservations");

  async function book(learner,interrupt=false) {
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        const result = await slots.updateOne({_id:1,remaining:{$gt:0}},
          {$inc:{remaining:-1}},{session});
        if (!result.matchedCount) throw Error("full");
        if (interrupt) throw Error("simulated interruption");
        await bookings.insertOne({_id:"1-" + learner,slot:1,learner},{session});
      },{readConcern:{level:"snapshot"},writeConcern:{w:"majority"}});
    } finally {
      await session.endSession();
    }
  }
  async function state() {
    const row = await slots.findOne({_id:1});
    return [row.remaining,await bookings.countDocuments({slot:1})];
  }
  await assert.rejects(book("A",true),/interruption/);
  assert.deepEqual(await state(),[1,0]);
  console.log("after abort",(await state()).join(","));
  await book("A");
  await assert.rejects(book("B"),/full/);
  assert.deepEqual(await state(),[0,1]);
  assert.equal((await bookings.findOne({slot:1})).learner,"A");
  console.log("after commit",(await state()).join(","));
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
