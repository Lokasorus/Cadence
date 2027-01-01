import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const courses = db.collection("courses");
  const tasks = db.collection("tasks");
  await courses.insertOne({_id:"C",name:"Web"});
  const course = await courses.findOne({_id:"C"});
  await tasks.insertOne({
    _id:7,courseId:course._id,receiptLabel:course.name,
    steps:[{key:"read",done:false},{key:"test",done:false}]
  });

  async function view() {
    const task = await tasks.findOne({_id:7});
    const current = await courses.findOne({_id:task.courseId});
    return [current?.name ?? "Unavailable",task.receiptLabel,
            task.steps.filter(s => s.done).length];
  }
  assert.deepEqual(await view(),["Web","Web",0]);
  await courses.updateOne({_id:"C"},{$set:{name:"Frontend"}});
  const result = await tasks.updateOne(
    {_id:7,"steps.key":"read"},{$set:{"steps.$.done":true}});
  assert.equal(result.modifiedCount,1);
  assert.deepEqual(await view(),["Frontend","Web",1]);
  console.log((await view()).join(" | "));
  await courses.deleteOne({_id:"C"});
  assert.deepEqual(await view(),["Unavailable","Web",1]);
  console.log((await view()).join(" | "));
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
