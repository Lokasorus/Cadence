import assert from "node:assert/strict";
import {createRequire} from "node:module";
import formatter from "./formatter.cjs";

const require = createRequire(import.meta.url);
const legacy = require("./formatter.cjs");
assert.equal(formatter, legacy);
assert.equal(legacy.count(), 0);
console.log(formatter.label(" Grid "), legacy.count());
assert.throws(() => legacy.label(" "), /empty title/);
assert.equal(formatter.count(), 1);
console.log(legacy.label("DOM"), formatter.count());
await assert.rejects(import("./absent.mjs"), {code:"ERR_MODULE_NOT_FOUND"});
