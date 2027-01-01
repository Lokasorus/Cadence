// Compile trusted, repository-authored Markdown. No runtime network or parser.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { Marked } = require("marked"),
  hl = require("highlight.js"),
  katex = require("katex");
const root = path.join(__dirname, "..");
const track = {
  book: "CS core",
  system: "High-level design",
  lld: "Low-level design",
  ai: "AI",
  mern: "MERN full stack",
  devops: "DevOps and testing",
  analysis: "Data analysis",
  product: "Product management",
};
// Materialize each file from the same manifest the exercise harness runs.
function projectSource(id) {
  const dir = path.join(__dirname, "examples", id);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "lesson.json"), "utf8"));
  assert(Object.hasOwn(manifest.files, manifest.entry), id + " missing entry point");
  return Object.entries(manifest.files).map(([name, lang]) => {
    assert(/^[a-zA-Z0-9_.-]+(\/[a-zA-Z0-9_.-]+)*$/.test(name) && !name.split("/").includes(".."), name);
    assert(/^[a-z0-9]+$/.test(lang) && hl.getLanguage(lang), lang);
    const base = manifest.shared?.includes(name) ? path.join(__dirname, "examples", "_shared") : dir;
    const source = fs.readFileSync(path.join(base, name), "utf8").replaceAll("\r\n", "\n").trimEnd();
    assert(source && !/^(```|## )/m.test(source), name);
    return "### `" + name + "`\n\n```" + lang + "\n" + source + "\n```";
  }).join("\n\n");
}

async function build() {
  const viz = await require("@viz-js/viz").instance();
  const chapters = [];
  for (const file of fs.readdirSync(path.join(__dirname, "chapters")).sort()) {
    if (!file.endsWith(".md")) continue;
    const [header, ...rest] = fs
      .readFileSync(path.join(__dirname, "chapters", file), "utf8")
      .split(/\r?\n/);
    const c = JSON.parse(header);
    let md = rest.join("\n");
    assert(
      /^[a-z0-9-]+$/.test(c.id) && !chapters.some((x) => x.id === c.id),
      file,
    );
    assert(
      track[c.p] &&
        c.g &&
        c.title &&
        c.tags?.length &&
        c.prerequisites &&
        c.related,
      file,
    );
    assert(
      ["Beginner", "Intermediate", "Advanced"].includes(c.level) &&
        /^\d{4}-\d\d-\d\d$/.test(c.date),
      file,
    );
    assert(
      Object.keys(c.sources).length &&
        Object.values(c.sources).every(
          (url) => new URL(url).protocol === "https:",
        ),
      file,
    );
    if (c.project) {
      assert.equal(md.match(/^@@project$/gm)?.length, 1, file);
      md = md.replace(/^@@project$/m, () => projectSource(c.id));
    }
    assert.equal((md.match(/^```/gm) || []).length % 2, 0, file);
    assert(/^[\p{L}0-9 ,·'/?&+-]+$/u.test(c.title), file);
    assert(md.trim().startsWith("## "), file);
    assert(/^```dot\n/m.test(md), file + " needs a diagram");
    const interview = md.split(/^## Interview questions\n/m)[1]?.split(/^## /m)[0];
    const answers = interview?.split(/^### /m).slice(1) || [];
    assert(
      answers.length >= 3 && answers.every((part) => {
        const [question, ...answer] = part.split("\n");
        return question.trim().endsWith("?") && answer.join("").trim();
      }),
      file + " needs three answered interview questions",
    );
    assert(
      /^```(python|cpp|sql|java|html|javascript|typescript)\n(?!\/\/ Fragment)/m.test(md) && /^```text\n/m.test(md),
      file + " needs a runnable example and expected output",
    );
    if (["mern", "devops", "analysis", "product"].includes(c.p)) {
      assert(c.g === track[c.p] && c.module && c.id.startsWith(c.p + "-"), file);
    }
    c.sections = [];
    const parser = new Marked({
      renderer: {
        html() {
          throw Error("Raw HTML: " + file);
        },
        link() {
          throw Error("Use sources or related IDs: " + file);
        },
        image({ href, text }) {
          assert(c.project && href === "result.png" && /^[a-z0-9-]+$/.test(c.id), file);
          assert(text && !/[<>"&]/.test(text), file);
          const png = fs.readFileSync(path.join(__dirname, "examples", c.id, href));
          assert(png.length < 300000 && png.subarray(0, 8).toString("hex") === "89504e470d0a1a0a", file);
          return '<img alt="' + text + '" style="max-width:100%;height:auto" src="data:image/png;base64,' +
            png.toString("base64") + '">';
        },
        code({ text, lang }) {
          if (lang === "dot") {
            const svg = viz.renderString(
              'digraph { graph [bgcolor="transparent",pad="0.2",ranksep=0.36]; node [shape=box,style="filled,rounded",color="#7765be",fillcolor="#f1efff",fontname="Arial",fontcolor="#242244",fontsize=14,margin="0.15,0.09"]; edge [color="#867abb",fontname="Arial",fontsize=12,arrowsize=0.7]; ' +
                text +
                " }",
              { format: "svg" },
            );
            return (
              '<figure><img alt="' +
              c.title.replaceAll("&", "&amp;") +
              '" src="data:image/svg+xml;base64,' +
              Buffer.from(svg).toString("base64") +
              '"></figure>'
            );
          }
          if (lang === "math")
            return katex.renderToString(text, {
              output: "mathml",
              displayMode: true,
              throwOnError: true,
            });
          assert(hl.getLanguage(lang), file + ": " + lang);
          return (
            '<pre data-lang="' +
            lang +
            '"><code>' +
            hl.highlight(text, { language: lang }).value +
            "</code></pre>"
          );
        },
      },
    });
    for (const part of md.trim().split(/^## /m).slice(1)) {
      const [name, ...lines] = part.trim().split("\n");
      assert(
        lines.join("").trim() && !c.sections.some((s) => s.name === name),
        file,
      );
      c.sections.push({ name, html: parser.parse(lines.join("\n")) });
    }
    for (const key of [
      "Worked example",
      "Implementation",
      "Interview questions",
      "Revision",
    ])
      assert(
        c.sections.some((s) => s.name === key),
        file + " missing " + key,
      );
    c.minutes = Math.max(1, Math.ceil(md.trim().split(/\s+/).length / 180));
    chapters.push(c);
  }
  for (const c of chapters)
    for (const id of [...c.related, ...(c.requires || [])])
      assert(
        chapters.some((x) => x.id === id && x !== c),
        c.id + " -> " + id,
      );
  require("./inventory.cjs")(chapters);
  fs.writeFileSync(
    path.join(root, "app/src/main/assets/chapters.js"),
    "const chapters = " + JSON.stringify(chapters) + ";\n",
  );
  fs.writeFileSync(
    path.join(root, "SOURCES.md"),
    "# Reading sources\n\n" +
      chapters
        .map(
          (c) =>
            "## " +
            c.title +
            "\n\n" +
            Object.entries(c.sources)
              .map(([name, url]) => "- [" + name + "](" + url + ")")
              .join("\n"),
        )
        .join("\n\n") +
      "\n\nHistorical links are recorded separately in Reading-map.csv and README.md. They have not all been rechecked.\n",
  );
  console.log(chapters.length, "new chapters");
}
build().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
