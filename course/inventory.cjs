const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
module.exports = (chapters) => {
  const plan = fs
    .readFileSync(path.join(__dirname, "plan.txt"), "utf8")
    .trim()
    .split(/\r?\n/);
  const rows = [],
    seen = new Set();
  let last = "",
    curriculum =
      "# Curriculum\n\nOne item per planned chapter. See CONTENT_PROGRESS.md for current coverage.\n";
  for (const line of plan) {
    const [track, module, topics] = line.split(" | ");
    if (track !== last)
      ((curriculum += "\n## " + track + "\n"), (last = track));
    curriculum += "\n### " + module + "\n\n";
    for (const title of topics.split(";")) {
      const c = chapters.find(
        (x) => x.title === title && (x.g === track || x.g === module),
      );
      const key = JSON.stringify([track, module, title]);
      assert(!seen.has(key), key);
      seen.add(key);
      if (c) {
        c.module = module;
        c.order = rows.length;
        assert(!rows.some((row) => row.id === c.id), title);
      }
      curriculum += "- " + title + "\n";
      rows.push({ track, module, title, id: c?.id });
    }
  }
  assert.equal(
    rows.filter((r) => r.id).length,
    chapters.length,
    "Every chapter needs a matching curriculum entry",
  );
  chapters.sort((a,b) => a.order - b.order);
  const progress =
    "# Chapter progress\n\n" +
    chapters.length +
    " implemented out of " +
    rows.length +
    ". " +
    (rows.length - chapters.length) +
    " pending. Implementation means an offline article exists. See VALIDATION_REPORT.md for checks. The archive is excluded.\n\n|Subject|Module|Topic|Status|Article ID|\n|---|---|---|---|---|\n" +
    rows
      .map(
        (r) =>
          "|" +
          [
            r.track,
            r.module,
            r.title,
            r.id ? "Implemented" : "Pending",
            r.id || "",
          ].join("|") +
          "|",
      )
      .join("\n") +
    "\n";
  for (const [file, contents] of [
    ["CURRICULUM", curriculum],
    ["CONTENT_PROGRESS", progress],
  ])
    fs.writeFileSync(path.join(__dirname, "..", file + ".md"), contents);
};
