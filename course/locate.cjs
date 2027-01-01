const assert = require("node:assert/strict");
const routes = new Map([
  ["CS core", "book"],
  ["Low-level design", "lld"],
  ["High-level design", "system"],
  ["Generative AI", "ai"],
  ["Agentic AI", "ai"],
  ["MERN full stack", "mern"],
  ["DevOps and testing", "devops"],
  ["Data analysis", "analysis"],
  ["Product management", "product"],
]);

// Resolve against the entire plan before writing computed module fields.
module.exports = (plan, chapters) => {
  const topics = new Map();
  const index = new Map();
  const key = (...parts) => JSON.stringify(parts);
  for (const line of plan) {
    const [track, group, titles] = line.split(" | ");
    assert(routes.has(track), "Unknown track " + track);
    for (const title of titles.split(";")) {
      if (!topics.has(title)) topics.set(title, []);
      topics.get(title).push({ track, group });
    }
  }
  for (const c of chapters) {
    const matches = (topics.get(c.title) || []).filter(({ track, group }) =>
      routes.get(track) === c.p &&
      (c.g === track || (["book","lld","system"].includes(c.p) && c.g === group)) &&
      (c.module === undefined || c.module === group)
    );
    assert.equal(matches.length, 1, c.id + ": check route, group and module for " + c.title);
    const [{ track, group }] = matches;
    const id = key(track, group, c.title);
    assert(!index.has(id), "Duplicate article for " + id);
    index.set(id, c);
  }
  return (...parts) => index.get(key(...parts));
};
