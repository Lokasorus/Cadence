// Offline regression checks. Run from the project root with Node.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const api = {};
vm.runInNewContext(fs.readFileSync("app/src/main/assets/intuition.js", "utf8"), api);
function test(src, tag) {
  const a = api.inferCode(src);
  assert.equal(a.title, tag);
  assert(a.rows.length);
  for(const [row, snippet] of a.rows)assert(src.split("\n")[row-1].includes(snippet));
}
assert.equal(api.inferCode(""),null);
assert.equal(api.inferCode("// use a priority_queue"),null);
test("seen = {}\nif target - x in seen:\n    return seen[target - x], i","Complement lookup");
test("while (lo <= hi) {\nint mid = lo + (hi-lo)/2;\nif(ok(mid)) lo = mid+1;\n}", "Binary search");
test("SELECT city,count(*) FROM users GROUP BY city", "Relational query");
test("for x in a:\n    dp[x] = dp[x-d] + 1", "Subsequence by ending value");
test("int pivot = a[k];\nswap(a[left],a[k]);\nint j = partition(a,pivot);", "Quickselect");
test("ans += 9 * perm(9,len-1);\nstring x = to_string(n);\nif(mask & (1<<digit)) return n-ans;\nreturn n-ans-1;", "Count the complement");
assert(api.inferCode("return 5;").partial);
console.log("Source-based approach checks passed.");
