import {spawnSync} from "node:child_process";
import {readFileSync, writeFileSync} from "node:fs";
import assert from "node:assert/strict";

const win = process.platform === "win32";
function ci() {
  const command = "npm ci --offline --ignore-scripts --no-fund --no-audit";
  const result = win
    ? spawnSync("cmd.exe", ["/d","/c",command], {encoding:"utf8"})
    : spawnSync("npm", command.split(" ").slice(1), {encoding:"utf8"});
  if (result.error) throw result.error;
  return result;
}

const original = readFileSync("package.json","utf8");
const lock = readFileSync("package-lock.json","utf8");
const ok = ci();
assert.equal(ok.status, 0, ok.stderr);
const {label} = await import("study-label");
assert.equal(label(0), "0 lessons");
console.log(label(2));
try {
  const pkg = JSON.parse(original);
  pkg.dependencies["extra-label"] = "file:./label";
  writeFileSync("package.json", JSON.stringify(pkg));
  const rejected = ci();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /in sync|Missing: extra-label/i);
  assert.equal(readFileSync("package-lock.json","utf8"), lock);
  console.log("drift rejected");
} finally {
  writeFileSync("package.json", original);
}
