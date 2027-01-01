import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";

const run = promisify(execFile);
if (process.env.PLANNER_CONTAINER !== "0" || !process.env.TEST_PYTHON)
  throw Error("use check.py");
const folder = await mkdtemp(join(tmpdir(),"planner-drill-"));
const archive = "--archive="+join(folder,"planner.gz");
async function base(service) {
  if (!service.server.listening) await once(service.server,"listening");
  return "http://127.0.0.1:"+service.server.address().port;
}
async function status(url) {
  const response = await fetch(url,{signal:AbortSignal.timeout(7000)});
  await response.text();
  return response.status;
}
async function browser(file,url) {
  const p = await run(process.env.TEST_PYTHON,[file,url],{timeout:90000});
  console.log(p.stdout.trim());
}
let snapshot, started;
try {
  const original = await import("./server.mjs?initial");
  try {
    const url = await base(original);
    await browser("browser.py",url);
    snapshot = await original.tasks.find().sort({_id:1}).toArray();
    assert.equal(snapshot.length,4);
    await run("mongodump",["--uri="+original.mongo.getUri(),
      "--db=planner_lab",archive,"--gzip"],{timeout:30000});
    started = performance.now();
    await original.mongo.stop();
    assert.equal(await status(url+"/live"),200);
    assert.equal(await status(url+"/ready"),503);
    console.log("live 200 ready 503");
  } finally {
    await original.stop();
  }
  const recovery = await import("./server.mjs?replacement");
  try {
    const url = await base(recovery);
    assert.equal(await status(url+"/ready"),200);
    assert.equal(await recovery.tasks.countDocuments(),0);
    console.log("fresh ready 200, zero tasks");
    await run("mongorestore",["--uri="+recovery.mongo.getUri(),
      archive,"--gzip","--stopOnError","--nsInclude=planner_lab.tasks"],{timeout:30000});
    assert.deepEqual(await recovery.tasks.find().sort({_id:1}).toArray(),snapshot);
    const indexes = await recovery.tasks.indexes();
    assert(indexes.some(x=>x.key.owner===1 && x.key.key===1 && x.key._id===1));
    console.log("four records verified, search index present");
    await browser("verify.py",url);
    assert.equal((await recovery.tasks.findOne({title:"Grid"})).revision,3);
    console.error("drill elapsed ms",Math.round(performance.now()-started));
  } finally {
    await recovery.stop();
  }
} finally {
  await rm(folder,{recursive:true,force:true});
}
