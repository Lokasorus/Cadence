import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const sessions = db.collection("sessions");
  await sessions.insertMany([
    {owner:"A",complete:true,minutes:30,tags:["CSS","exam"]},
    {owner:"A",complete:true,minutes:25,tags:["CSS"]},
    {owner:"A",complete:false,minutes:40,tags:["JS"]},
    {owner:"B",complete:true,minutes:90,tags:["CSS"]}
  ]);
  const match = {$match:{owner:"A",complete:true}};
  const sum = {$group:{_id:null,total:{$sum:"$minutes"},count:{$sum:1}}};
  const expanded = {$unwind:"$tags"};
  const [bad] = await sessions.aggregate([match,expanded,sum]).toArray();
  const [good] = await sessions.aggregate([match,sum]).toArray();
  const byTag = await sessions.aggregate([
    match,expanded,{$group:{_id:"$tags",minutes:{$sum:"$minutes"}}},
    {$sort:{_id:1}}
  ]).toArray();
  assert.deepEqual([bad.count,bad.total],[3,85]);
  assert.deepEqual([good.count,good.total],[2,55]);
  assert.deepEqual(byTag,[{_id:"CSS",minutes:55},{_id:"exam",minutes:30}]);
  const empty = await sessions.aggregate([{$match:{owner:"C"}},sum]).toArray();
  assert.equal(empty.length,0);
  console.log("expanded",bad.total,"session total",good.total);
  console.log(JSON.stringify(byTag));
  console.log("empty",empty[0]?.total ?? 0);
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
