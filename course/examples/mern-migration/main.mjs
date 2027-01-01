import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const notes = db.collection("notes");
  await notes.insertMany([
    {_id:1,schemaVersion:1,text:"Grid"},
    {_id:2,schemaVersion:2,body:"JS"}
  ]);
  const migrate = () => notes.updateMany(
    {schemaVersion:1,text:{$type:"string"},body:{$exists:false}},
    [{$set:{body:"$text",schemaVersion:2}},{$unset:"text"}]);
  const first = await migrate();
  const again = await migrate();
  assert.equal(first.modifiedCount,1);
  assert.equal(again.modifiedCount,0);
  const schema = {
    bsonType:"object",required:["schemaVersion","body"],
    properties:{schemaVersion:{enum:[2]},body:{bsonType:"string",minLength:1}}
  };
  assert.equal(await notes.countDocuments({$nor:[{$jsonSchema:schema}]}),0);
  assert.deepEqual(await notes.findOne({_id:1}),{_id:1,schemaVersion:2,body:"Grid"});
  await db.command({collMod:"notes",validator:{$jsonSchema:schema},
    validationLevel:"strict",validationAction:"error"});
  const invalid = e => e.code === 121;
  await assert.rejects(notes.insertOne({schemaVersion:1,text:"old"}),invalid);
  await assert.rejects(notes.updateOne({_id:1},{$set:{body:""}}),invalid);
  await notes.insertOne({_id:3,schemaVersion:2,body:"SQL"});
  console.log("changed",first.modifiedCount,"rerun",again.modifiedCount);
  console.log("valid records",await notes.countDocuments({}));
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
