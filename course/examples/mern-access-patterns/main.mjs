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
    [1,"A",2,false,"CSS"], [2,"A",5,false,"SQL"],
    [3,"A",2,false,"JS"], [4,"A",1,true,"HTML"],
    [5,"B",1,false,"Other"]
  ].map(([_id,owner,day,done,title]) =>
    ({_id,owner,day,done,title,body:"long private detail"})));
  await tasks.createIndex({owner:1,done:1,day:1,_id:1});

  function next(owner) {
    return tasks.find({owner,done:false},
      {projection:{_id:1,title:1,day:1}})
      .sort({day:1,_id:1}).limit(2).toArray();
  }
  const before = await next("A");
  assert.deepEqual(before.map(t => t._id),[1,3]);
  assert.ok(before.every(t => !("body" in t)));
  const finish = id => tasks.updateOne({_id:id,owner:"A"},{$set:{done:true}});
  assert.equal((await finish(5)).matchedCount,0);
  assert.equal((await finish(1)).modifiedCount,1);
  const after = await next("A");
  assert.deepEqual(after.map(t => t._id),[3,2]);
  assert.deepEqual(await next("C"),[]);
  console.log("before",before.map(t => t.title).join(","));
  console.log("after",after.map(t => t.title).join(","));
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
