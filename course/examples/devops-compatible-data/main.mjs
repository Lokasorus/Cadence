import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const tasks = db.collection("tasks");
  await tasks.insertMany([
    {_id:1,title:"Grid",revision:1},
    {_id:2,title:"Flex",revision:1}
  ]);
  const repair = () => tasks.updateMany(
    {title:{$type:"string"}},
    [{$set:{label:"$title"}}]
  );
  const mismatch = () => tasks.countDocuments({$or:[
    {label:{$exists:false}},{$expr:{$ne:["$label","$title"]}}
  ]});
  assert.equal((await repair()).modifiedCount,2);
  assert.equal((await repair()).modifiedCount,0);
  await tasks.updateOne({_id:1},{$set:{title:"CSS Grid"},$inc:{revision:1}});
  const mixed = await tasks.findOne({_id:1});
  assert.equal(mixed.title,"CSS Grid");
  assert.equal(mixed.label,"Grid");
  assert.equal(await mismatch(),1);
  console.log("old reader",mixed.title,"premature new reader",mixed.label);

  assert.equal((await repair()).modifiedCount,1);
  assert.equal(await mismatch(),0);
  const rename = rev => tasks.updateOne({_id:1,revision:rev},
    {$set:{title:"Layout",label:"Layout"},$inc:{revision:1}});
  assert.equal((await rename(2)).matchedCount,1);
  assert.equal((await rename(2)).matchedCount,0);
  const updated = await tasks.findOne({_id:1});
  assert.equal(updated.title,updated.label);
  assert.equal(updated.revision,3);
  console.log("compatible",updated.label,updated.revision);

  await tasks.updateOne({_id:1},{$unset:{title:""}});
  const final = await tasks.findOne({_id:1});
  assert.equal(final.title,undefined);
  assert.equal(final.label,"Layout");
  console.log("old reader incompatible after contraction");
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
