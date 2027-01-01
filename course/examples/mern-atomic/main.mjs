import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const slots = db.collection("slots");
  await slots.insertMany([
    {_id:1,capacity:1,remaining:1,members:[]},
    {_id:2,capacity:2,remaining:2,members:[]}
  ]);
  async function reserve(slot, learner) {
    const result = await slots.updateOne({
      _id:slot,remaining:{$gt:0},members:{$ne:learner}
    },{$inc:{remaining:-1},$addToSet:{members:learner}});
    return result.matchedCount === 1;
  }
  const attempts = Array.from({length:8},(_,i) => reserve(1,"learner-" + i));
  const outcomes = await Promise.all(attempts);
  const won = outcomes.filter(Boolean).length;
  assert.equal(won,1);
  const row = await slots.findOne({_id:1});
  assert.equal(row.remaining,0);
  assert.deepEqual(row.members,["learner-" + outcomes.indexOf(true)]);
  assert.equal(await reserve(2,"repeat"),true);
  assert.equal(await reserve(2,"repeat"),false);
  assert.equal(await reserve(99,"unknown"),false);
  for (const slot of await slots.find().toArray()) {
    assert.equal(slot.remaining + slot.members.length,slot.capacity);
    assert.equal(new Set(slot.members).size,slot.members.length);
  }
  console.log("accepted",won,"rejected",outcomes.length - won);
  console.log("second balance",(await slots.findOne({_id:2})).remaining);
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
