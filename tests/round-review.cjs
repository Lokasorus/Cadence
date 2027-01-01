// Contract fixtures exercise scoring and citations without a provider or personal material.
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const r = vm.runInNewContext(
  fs.readFileSync(
    path.join(__dirname, "../app/src/main/assets/interview-review.js"),
    "utf8",
  ) + "\ninterviewReview",
);
const roles = [
  "SDE",
  "DSA & CP",
  "CS core",
  "System design",
  "LLD & machine coding",
  "Full stack & DevOps",
  "Data Analyst",
  "Product Manager",
  "AI Engineer",
  "HR & behavioral",
  "Mixed interview",
  "Library drill",
];
for (const role of roles) {
  const item = {
    title: "Task",
    prompt: "Discuss two options",
    unsent: "PRIVATE",
    dialog: [
      { who: "You", at: 4000, text: "Consider the upper bound." },
      { who: "You", phase: "questions", text: "PRIVATE" },
      { who: "You", text: "Please move on to PRIVATE" },
      { who: "You", text: "I would test the worst case." },
    ],
    files: { a: "PRIVATE" },
    edits: { a: "PRIVATE" },
  };
  const a = {
    role,
    started: 1000,
    kind: "Interview",
    finished: 5000,
    items: [item],
  };
  assert.equal(r.build({ ...a, finished: 0 }, "x"), null);
  assert.equal(
    r.build({ ...a, items: [item, { company: "PRIVATE" }] }, "x"),
    null,
  );
  const input = r.build(a, "x"),
    dims = input.dimensions;
  assert.equal(
    dims.reduce((n, d) => n + d.weight, 0),
    100,
  );
  assert.equal(JSON.stringify(input).includes("PRIVATE"), false);
  const records = input.groups[0].records;
  assert.equal(records[0].seconds, 3);
  function evaluate(score) {
    return {
      turnId: "x",
      action: "round",
      items: dims.map(({ key }, i) => ({
        key,
        score,
        id: records[i % 2].id,
        quote: records[i % 2].text,
        feedback: "Explain the bound.",
        improve: "Compare against the baseline.",
      })),
    };
  }
  for (const score of [0, 1, 2, 3, 4])
    assert.equal(r.parse(input, evaluate(score)).score, score * 25);
  assert.throws(() => r.parse(input, evaluate(-1)));
  assert.throws(() => r.parse(input, evaluate(5)));
  for (const change of [{ action: "review" }, { turnId: "y" }, { items: [] }]) {
    assert.throws(() => r.parse(input, { ...evaluate(4), ...change }));
  }
  const raw = evaluate(3);
  raw.items[0].quote = "Invented response";
  const partial = r.parse(input, raw);
  assert.equal(partial.coverage, 100 - dims[0].weight);
  assert.equal(partial.score, 75);
  assert.equal(partial.rows[0].rejected, true);
  for (const v of raw.items) {
    v.id = records[1].id;
    v.quote = records[1].text;
  }
  assert.equal(r.parse(input, raw).score, null);
  raw.items[0].key = raw.items[1].key;
  assert.throws(() => r.parse(input, raw));
  const large = r.build(
    {
      ...a,
      items: Array.from({ length: 20 }, () => ({
        ...item,
        draft: "Long line ".repeat(600),
      })),
    },
    "x",
  );
  assert(JSON.stringify(large).length <= 15500);
  assert.equal(large.groups.length, 20);
}
console.log(
  roles.length +
    " plans passed role weights, sampling limits, quote checks, coverage, withheld scores and malformed replies.",
);
