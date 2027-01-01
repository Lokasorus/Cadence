import {readFileSync} from "node:fs";
try {
  const rows = JSON.parse(readFileSync(process.env.TASK_FILE ?? "tasks.json","utf8"));
  const done = rows.filter(x=>x.done === true).length;
  console.log(done+" of "+rows.length);
} catch (e) {
  if (e.code !== "ENOENT") throw e;
  console.error("missing task file");
  process.exitCode = 2;
}
