import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
import app from "../dist/server/index.js";
const get = (path) => app.fetch(new Request("https://example.org/" + path));
for (const f of readdirSync("public")) {
  const r = await get(f);
  assert.equal(r.status, 200);
  assert(
    Buffer.from(await r.arrayBuffer()).equals(readFileSync("public/" + f)),
    f,
  );
}
assert.equal((await get("sw.js")).status, 200);
assert.equal((await get("private-key")).status, 404);
assert.equal((await get("api/profile?site=GitHub&user=foo")).status, 400);
assert.equal((await get("api/profile?site=AtCoder&user=../")).status, 400);
const original = globalThis.fetch;
try {
  const fixtures = {
    LeetCode: {
      data: {
        matchedUser: {
          submitStats: { acSubmissionNum: [{ difficulty: "All", count: 10 }] },
        },
        recentAcSubmissionList: [
          { title: "Two Sum", titleSlug: "two-sum", timestamp: "10" },
        ],
      },
    },
    Codeforces: {
      status: "OK",
      result: [
        { verdict: "OK", problem: { contestId: 12, index: "A", name: "Demo" } },
      ],
    },
    AtCoder: [
      { result: "AC", problem_id: "abc_a", contest_id: "abc", epoch_second: 1 },
    ],
    GeeksforGeeks: { result: { Easy: { x: { pname: "Sum", slug: "sum" } } } },
    CodeChef:
      '<section class="rating-data-section problems-solved"><a href="/problems/DEMO">Demo</a></section>',
  };
  for (let [site, fixture] of Object.entries(fixtures)) {
    globalThis.fetch = async () =>
      typeof fixture === "string"
        ? new Response(fixture)
        : Response.json(fixture);
    const data = await (
      await get("api/profile?site=" + site + "&user=example")
    ).json();
    assert.equal(Object.values(data.solves)[0].site, site);
  }
} finally {
  globalThis.fetch = original;
}
const { merge } = runInNewContext(
  readFileSync("public/sync.js", "utf8") + "\nbrowserSync",
  { setInterval: () => {} },
);
const result = merge(
  { tasks: [], notes: {} },
  { tasks: [{ id: "a" }], notes: { abc: "A" } },
  { tasks: [{ id: "b" }], notes: { xyz: "B" } },
);
assert.equal(result.tasks.length, 2);
assert.equal(Object.keys(result.notes).length, 2);
const conflicts = [];
assert.equal(merge({ a: 0 }, { a: 1 }, { a: 2 }, conflicts).a, 2);
assert.equal(conflicts.length, 1);
console.log(
  "Asset round-trip, profile fixtures, journal conflict and disjoint merge checks passed.",
);
