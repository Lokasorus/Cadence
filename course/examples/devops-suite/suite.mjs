import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
import assert from "node:assert/strict";

if (process.env.PLANNER_CONTAINER !== "0" || !process.env.TEST_PYTHON)
  throw new Error("use check.py for a disposable run");
const {mongo,tasks,server,stop} = await import("./server.mjs");
try {
  if (!server.listening) await once(server,"listening");
  const base = "http://127.0.0.1:"+server.address().port;
  async function status(path) {
    const res = await fetch(base+path,{signal:AbortSignal.timeout(6000)});
    await res.text();
    return res.status;
  }
  assert.equal(await tasks.countDocuments(),0);
  const seed = await tasks.insertOne({owner:"fixture",title:"Old",key:"old",note:""});
  const migrate = () => tasks.updateMany({revision:{$exists:false}},{$set:{revision:1}});
  assert.equal((await migrate()).modifiedCount,1);
  assert.equal((await migrate()).modifiedCount,0);
  assert.equal((await tasks.findOne({_id:seed.insertedId})).revision,1);
  assert.equal((await tasks.deleteOne({_id:seed.insertedId})).deletedCount,1);
  assert.equal(await status("/api/tasks"),401);
  assert.equal(await status("/ready"),200);
  console.log("migration 1 then 0, anonymous list rejected");

  const run = await promisify(execFile)(process.env.TEST_PYTHON,
    ["browser.py",base],{timeout:90000});
  console.log(run.stdout.trim());
  assert.equal(await tasks.countDocuments(),4);
  const before = await tasks.findOne({title:"Grid"});
  assert.equal(before.revision,2);
  assert.equal(before.note,"Mira updated");

  await mongo.stop({doCleanup:false,force:false});
  assert.equal(await status("/live"),200);
  assert.equal(await status("/ready"),503);
  console.log("database stopped, live 200 ready 503");
  await mongo.start(true);
  const until = performance.now()+20000;
  while (await status("/ready") !== 200) {
    if (performance.now() >= until) throw new Error("readiness timeout");
    await delay(200);
  }
  assert.deepEqual(await tasks.findOne({_id:before._id}),before);
  assert.equal((await tasks.deleteMany({})).deletedCount,4);
  assert.equal(await tasks.countDocuments(),0);
  console.log("recovered revision 2, four tasks removed");
} finally {
  await stop();
}
