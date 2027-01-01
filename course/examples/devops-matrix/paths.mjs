import path from "node:path";
import assert from "node:assert/strict";
assert.equal(process.versions.node,process.env.EXPECT_NODE,"runtime mismatch");
const report = path.join("planner","exports","day.json");
assert.equal(path.basename(report),"day.json");
assert.equal(path.dirname(report),path.join("planner","exports"));
console.log("path passed");
