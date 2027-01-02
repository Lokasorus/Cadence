const patterns = [
  [
    /\b(express\(|FastAPI\(|Flask\(|createServer\(|NestFactory\.create|SpringApplication\.run)/,
    "Server startup",
    "This creates the application or server. Follow the registrations here to find middleware and request handlers.",
  ],
  [
    /\b(router|app)\.(get|post|put|patch|delete|use)\(|@(app|router)\.(get|post|put|patch|delete)\(/i,
    "HTTP routing",
    "A method and path select a handler. Check whether authentication runs before the handler and where it sends the response.",
  ],
  [
    /mongoose\.|prisma\.|\.findOne\(|\.findById\(|\.save\(|\bSELECT\s+.+\bFROM\b/i,
    "Storage",
    "This operation crosses the data layer. Inspect its filter, returned fields and the case where the record does not exist.",
  ],
  [
    /Schema\(|@Entity\b|class \w+\(BaseModel\)/,
    "Data model",
    "The schema describes the shape of data. Compare required fields with what the calling code actually provides.",
  ],
  [
    /\b(fetch|axios\.|useQuery\(|requests\.|httpClient\.)/,
    "Remote calls",
    "Trace the request inputs and response shape. Find the timeout and decide what the caller sees after a network failure.",
  ],
  [
    /useState\(|useReducer\(|useState</,
    "UI state",
    "A state setter schedules another render. Reading the captured value in the same callback still observes that render’s snapshot.",
  ],
  [
    /useEffect\(/,
    "React effects",
    "The dependency array determines when this effect runs again. Check its cleanup when dependencies change or the component unmounts.",
  ],
  [
    /async\s+(function|\(|\w+)|\bawait\b/,
    "Asynchronous work",
    "Await suspends this function until the operation settles. Independent awaits in sequence can add avoidable latency.",
  ],
  [
    /\.emit\(|WebSocket|socket\.on\(/,
    "Events",
    "Find the producer and subscriber for this event. Look for reconnect behavior and duplicate delivery.",
  ],
  [
    /RunnableParallel|RunnableSequence|RunnableBranch|\.invoke\(|\.stream\(/,
    "Runnable pipeline",
    "Track the shape of each input and output. A sequence passes its result forward, whereas parallel branches receive the same input.",
  ],
  [
    /ChatPromptTemplate|PromptTemplate|MessagesPlaceholder/,
    "Prompt construction",
    "A template binds runtime values to prompt slots. Check which messages contain trusted instructions and which contain user data.",
  ],
  [
    /as_retriever|similarity_search|Embeddings|Chroma\(|FAISS/,
    "Retrieval",
    "Follow the document chunks into the vector index and inspect the query, top-k and document metadata passed to generation.",
  ],
  [
    /StateGraph|add_conditional_edges|ToolNode|bind_tools/,
    "Agent control",
    "Identify the state update, tool boundary and stop condition. Consider how repeated tool failure affects the next step.",
  ],
  [
    /\b(class|interface|type)\s+\w+/,
    "Types and contracts",
    "Inspect fields and method signatures to see which operations the caller can rely on. Static types alone do not validate external input.",
  ],
  [
    /\bdef\s+\w+\(/,
    "Python functions",
    "A def statement binds a function object to its name. Trace parameter defaults and the returned value. A missing return yields None.",
  ],
  [
    /=>/,
    "Arrow functions",
    "An arrow uses its enclosing this. A single expression returns implicitly, while a block needs an explicit return.",
  ],
  [
    /\b(vector|unordered_map|map|set|priority_queue)</,
    "C++ containers",
    "The template argument fixes the stored type. A vector is contiguous, a map orders its keys, and an unordered_map uses hashing.",
  ],
  [
    /(\bfor\b|\bwhile\b).*(\(| in )/,
    "Iteration",
    "Identify the progress condition and the invariant that is true after each pass. Account for work performed inside nested calls.",
  ],
  [
    /\b(try\s*[:{]|catch\s*\(|except\b)/,
    "Errors",
    "Identify which failures are handled here, which are propagated and whether the caller can distinguish a partial result.",
  ],
];
const baseName = (p) => p.split("/").pop(),
  stem = (p) => baseName(p).replace(/\.[^.]+$/, "");
function analyze(files) {
  let byName = new Map(),
    groups = {},
    languages = {},
    roles = {};
  files.forEach((f, i) => {
    f.i = i;
    let k = stem(f.path);
    if (!byName.has(k)) byName.set(k, []);
    byName.get(k).push(i);
  });
  for (let f of files) {
    let path = f.path,
      ext = path.split(".").pop().toLowerCase(),
      s = f.body,
      folder = path.includes("/") ? path.split("/")[0] : "Root";
    groups[folder] = (groups[folder] || 0) + 1;
    languages[ext] = (languages[ext] || 0) + 1;
    f.linesArr = s.split("\n");
    f.uses = [];
    f.clues = [];
    f.signatures = [];
    let seen = new Set();
    f.linesArr.forEach((l, j) => {
      if (!l.trim() || l.length > 1400) return;
      if (
        f.signatures.length < 20 &&
        /^\s*(export\s+)?(default\s+)?(async\s+)?(function |class |def |interface |type |(const|let) \w+.*=>|(?:public |private |static )*(void|bool|int|long|string|double|String|float|List<.*>) \w+\s*\()/.test(
          l,
        )
      )
        f.signatures.push([j + 1, l.trim().slice(0, 150)]);
      let imp = l.match(
        /(?:from\s+|import\s+|require\(\s*|import\(\s*)['"]([^'"]+)['"]|^\s*(?:from|import)\s+([\w.]+)/,
      );
      if (imp) {
        let ref = imp[1] || imp[2],
          k = imp[2] ? ref.split(".").pop() : baseName(ref).replace(/\.(jsx?|tsx?|py|mjs)$/, "");
        let cand = byName.get(k) || [];
        if (cand.length === 1 && cand[0] !== f.i && !f.uses.includes(cand[0])) f.uses.push(cand[0]);
      }
      if (!/^(mdx?|txt|html|json)$/.test(ext))
        patterns.forEach(([re, title, desc]) => {
          if (!seen.has(title) && re.test(l)) {
            seen.add(title);
            roles[title] = (roles[title] || 0) + 1;
            f.clues.push([j + 1, title, desc, l.trim().slice(0, 170)]);
          }
        });
    });
    f.intro = s
      .split("\n")
      .map((x) => x.trim())
      .filter((x) => /^(# |## |\/\/ |\/\*\*|"""|-- )/.test(x))
      .slice(0, 3)
      .join(" · ")
      .slice(0, 260);
    f.priority =
      (/^(main|server|index|app|manage|layout|page|start|program)\./i.test(baseName(path)) ? 80 : 0) +
      (/readme.md$/i.test(path) ? 12 : 0) +
      f.uses.length * 4 +
      f.clues.length -
      path.split("/").length;
  }
  for (let f of files) f.usedBy = files.filter((t) => t.uses.includes(f.i)).map((t) => t.i);
  let order = files.slice().sort((a, b) => b.priority - a.priority),
    top = (obj, n = 6) =>
      Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .slice(0, n);
  return { ordered: order, groups: top(groups, 14), languages: top(languages), roles: top(roles, 9) };
}
function repoRows(a) {
  return a
    .map(
      (
        r,
      ) => `<div class="card stack"><div class="between">${tile(r.star ? "star" : "repo", r.star ? "peach" : "mint")}${tag(r.language || "Repository")}</div><div><h3 class="wrap">${E(r.name)}</h3><p class="tagline">${E((r.desc || "").slice(0, 130))}</p></div>
 <div class="actions">${r.star ? tag("Starred", "peach") : tag((r.files || 0) + " files")}${db.tracks[r.rid] ? tag(db.tracks[r.rid], "purple") : ""}${r.issue ? tag(r.issue, "peach") : ""}</div>
 <div class="actions" style="margin-top:auto">${r.star ? btn("Open GitHub", () => Device.browse("https://github.com/" + r.name), "soft", "link") : r.files ? btn("Read notes", () => readRepo(r), "primary", "book")+btn("Rebuild guide",()=>Device.scan(r),"soft") : btn("Build guide",()=>Device.scan(r),"primary","book")}${btn("Organize", () => organize(r))}</div></div>`,
    )
    .join("");
}
function organize(r) {
  modal(
    r.name,
    () =>
      `${select("Study track", "track", ["Unassigned", "System design", "GenAI", "Agentic AI", "CS core"], db.tracks[r.rid] || "Unassigned")}${area("My reading notes", "reading", db.notes[r.rid] || "")}${btn(
        "Save",
        () => {
          let t = val("track");
          if (t === "Unassigned") delete db.tracks[r.rid];
          else db.tracks[r.rid] = t;
          db.notes[r.rid] = val("reading");
          commit();
        },
        "primary",
      )}${btn("Open on GitHub", () => Device.browse("https://github.com/" + r.name), "", "link")}`,
  );
}
function repository() {
  let a = repos.filter(
    (r) => r.star === (repoMode === "Stars") && r.name.toLowerCase().includes(rtext.toLowerCase()),
  );
  return (
    head(
      "Repositories",
      "Build a guide from up to 100 source files per repository. GitHub rate limits can shorten a scan.",
      btn("Connect", addAccount, "", "plus"),
    ) +
    `<div class="tabs">${["My repos", "Stars"]
      .map((k) =>
        button(
          k + " · " + repos.filter((r) => r.star === (k === "Stars")).length,
          () => {
            repoMode = k;
            rtext = "";
            render();
          },
          "pill " + (k === repoMode ? "on" : ""),
        ),
      )
      .join("")}</div>
 <div class="stack"><input id="repoSearch" placeholder="Search repositories" value="${E(rtext)}"><div class="grid" id="repoRows">${repoRows(a) || '<div class="card"><h2>No matching repositories</h2>' + empty("Add GitHub in Accounts to index your code and stars.") + link("Open accounts", () => go("account")) + "</div>"}</div></div>`
  );
}
document.addEventListener("input", (e) => {
  if (e.target.id === "repoSearch") {
    rtext = e.target.value;
    $("#repoRows").innerHTML =
      repoRows(
        repos.filter(
          (r) => r.star === (repoMode === "Stars") && r.name.toLowerCase().includes(rtext.toLowerCase()),
        ),
      ) || empty("No matches.");
  }
});
function readRepo(r) {
  const files = JSON.parse(Device.book(r.rid)).files || [];
  if (!files.length) return notice("No supported files in this snapshot. See GitHub or refresh.");
  const a = analyze(files);
  function fileBtn(f, desc = "") {
    return button(
      `<div class="grow"><strong>${E(f.path)}</strong><small>${E(
        desc ||
          f.clues
            .map((c) => c[1])
            .slice(0, 3)
            .join(" · ") ||
          f.lines + " lines",
      )}</small></div>${icon("right")}`,
      () => detail(f),
      "row",
    );
  }
  function detail(f) {
    let k = r.rid + "|" + f.path;
    modal(
      baseName(f.path),
      () => `<div class="between">${link("← Code guide", overview)}${btn("GitHub", () => Device.browse("https://github.com/" + r.name + "/blob/" + r.branch + "/" + f.path.split("/").map(encodeURIComponent).join("/")), "", "link")}</div><div class="box">${E(f.path)} · ${f.lines} lines</div>
 <div class="card"><h3>Reading guide</h3><div class="actions">${(f.signals || []).map((x) => tag(x, "mint")).join("")}</div><p>${E(f.intro || "Start with the declarations and trace the inputs through this file.")}</p>
 ${f.clues.map(([l, title, desc, line]) => `<div class="space"></div><b>${E(title)} · L${l}</b><pre>${E(line)}</pre><p>${E(desc)}</p>`).join("")}
 ${f.signatures.length ? `<details><summary>Declarations</summary>${f.signatures.map(([l, t]) => `<pre>${l}  ${E(t)}</pre>`).join("")}</details>` : ""}</div>
 ${f.uses.length || f.usedBy.length ? `<div class="card"><h3>Likely local dependencies</h3>${f.uses.map((i) => fileBtn(files[i], "Imported here")).join("")}${f.usedBy.map((i) => fileBtn(files[i], "Imports this file")).join("")}</div>` : ""}
 ${btn(
   "Ask about this file",
   () => {
     db.notes[k] = val("fileNote");
     if (save())
       startChat(
         "Explain the key syntax and trace one execution path through this file.",
         f.path,
         f.body,
         "https://github.com/" + r.name,
       );
   },
   "soft",
   "ai",
 )}
 <details><summary>Read indexed source</summary><pre>${E(f.linesArr.map((l, j) => j + 1 + "  " + l).join("\n"))}</pre></details>
 ${area("My file notes", "fileNote", db.notes[k] || "")}${btn(
   "Save file notes",
   () => {
     db.notes[k] = val("fileNote");
     if (save()) notice("Saved");
   },
   "primary",
 )}`,
    );
  }
  function results() {
    let q = val("findCode").toLowerCase(),
      terms = q
        .split(/[^a-z0-9_]+/)
        .filter(
          (t) =>
            t.length > 1 &&
            !["is", "are", "where", "how", "what", "does", "the", "of", "this", "in", "my"].includes(t),
        );
    let ranked = a.ordered
      .map((f) => {
        let hay = (f.path + " " + f.clues.map((c) => c[1]).join(" ")).toLowerCase(),
          content = f.body.toLowerCase(),
          score = 0;
        for (let t of terms) score += hay.includes(t) ? 6 : content.includes(t) ? 2 : 0;
        return { f, score };
      })
      .filter((v) => !terms.length || v.score)
      .sort((x, y) => y.score - x.score);
    let n = 0,
      display = () => {
        let data = ranked.slice(0, (n += 50));
        $("#matches").innerHTML =
          `<small>${ranked.length} matching files</small>` +
          data
            .map(({ f }) => {
              let ix = terms.length
                ? f.linesArr.findIndex((l) => terms.some((t) => l.toLowerCase().includes(t)))
                : -1;
              return fileBtn(
                f,
                ix >= 0 ? "L" + (ix + 1) + "  " + f.linesArr[ix].trim().slice(0, 115) : "",
              );
            })
            .join("") +
          (n < ranked.length
            ? btn("More files", () => {
                inSheet = true;
                display();
                inSheet = false;
              })
            : "");
      };
    display();
  }
  function overview() {
    modal(
      r.name,
      () => `<div class="card stack"><div class="eyebrow">Architecture · local analysis</div>
 <p>${E(r.desc || r.name.split("/")[1])}</p><div class="actions">${a.languages.map(([k, n]) => tag(k + " · " + n, "mint")).join("")}</div>
 <p>${files.length} files indexed. ${E(a.groups.map(([k, v]) => k + " (" + v + ")").join(", "))}.</p>
 ${r.cut ? tag(r.cut + " files truncated or skipped", "peach") : ""}
 <small>Static analysis estimates links by import name. It skips dependencies, secrets, binaries and unsupported files. Notebook references use extracted cell lines.</small></div>
 ${architecture(files, a)}
 ${btn(
   "Ask about architecture",
   () =>
     startChat(
       "Walk me through the architecture and data flow. Cite files and flag gaps in these excerpts.",
       r.name,
       a.ordered
         .slice(0, 5)
         .map((f) => f.path + "\n" + f.body.slice(0, 2600))
         .join("\n\n"),
       "https://github.com/" + r.name,
     ),
   "soft",
   "ai",
 )}
 <div class="card"><h3>Where to start</h3>${a.ordered
   .slice(0, 4)
   .map((f) =>
     fileBtn(
       f,
       f.uses.length
         ? "Follow " +
             f.uses
               .slice(0, 3)
               .map((i) => baseName(files[i].path))
               .join(", ")
         : "",
     ),
   )
   .join("")}</div>
 ${
   a.roles.length
     ? `<div class="card"><h3>How the pieces fit</h3>${a.roles
         .map(([k, n]) => {
           let related = a.ordered.filter((f) => f.clues.some((c) => c[1] === k));
           return `<details><summary>${E(k)} · ${n} files</summary><p>${E(patterns.find((x) => x[1] === k)[2])}</p>${related
             .slice(0, 6)
             .map((f) => fileBtn(f))
             .join("")}</details>`;
         })
         .join("")}</div>`
     : ""
 }
 <div class="card"><h3>Find code and explanations</h3><div class="space"></div><input id="findCode" placeholder="Try booking, retrieval, routes or a function"><div class="scroll" id="matches"></div></div>
 ${db.notes[r.rid] ? `<p class="box note">${E(db.notes[r.rid])}</p>` : ""}${btn("Organize and annotate", () => organize(r), "soft")}`,
    );
    $("#findCode").oninput = () => {
      inSheet = true;
      try {
        results();
      } finally {
        inSheet = false;
      }
    };
    $("#findCode").oninput();
  }
  overview();
}
function architecture(files, a) {
  const categories = [
    [
      "UI",
      /\.(jsx|tsx|vue|svelte|html)$|\/screens?\//i,
      "Start at a screen or component. Look for the event that initiates a read or write.",
    ],
    [
      "Requests",
      /\b(fetch\(|axios\.|useQuery\()/,
      "Find the URL and payload here, then compare it to the route handler.",
    ],
    [
      "Routes",
      /\b(?:app|router)\.(?:get|post|use|put|delete|patch)\s*\(/,
      "Check which middleware and handlers run in order.",
    ],
    [
      "Application logic",
      /(?:controllers?|services?|handlers?)\//i,
      "Inspect validation, business rules and the success or error response.",
    ],
    [
      "Persistence",
      /(?:models?|schemas?|migrations?|prisma|repositories)\//i,
      "Read the data model and identify constraints and indexes.",
    ],
    [
      "Model inputs",
      /PromptTemplate|MessagesPlaceholder|ChatPromptTemplate/,
      "Follow the template variables and the shape of each message.",
    ],
    [
      "Document pipeline",
      /TextSplitter|DocumentLoader|Loader\(|Embeddings|as_retriever/,
      "Identify the source documents and how chunks become retrieval candidates.",
    ],
    [
      "Model calls",
      /\.invoke\(|\.stream\(|\.predict\(/,
      "Check how the model is invoked and how the returned object is parsed.",
    ],
    [
      "Verification",
      /\btests?\/|\.spec\.|\.test\.|test_\w+.py/i,
      "Look for the expectations that catch a broken contract.",
    ],
  ];
  const parts = categories
    .map(([title, pattern, explain]) => {
      let candidates = a.ordered.filter(
        (f) =>
          pattern.test(
            ["UI", "Application logic", "Persistence", "Verification"].includes(title) ? f.path : f.body,
          ) && !f.path.endsWith(".md"),
      );
      if (!candidates.length) return "";
      let f = candidates[0],
        ix = f.linesArr.findIndex((l) => pattern.test(l)),
        anchor = f.path + (ix >= 0 ? " · L" + (ix + 1) : "");
      return (
        '<div class="space"></div><b>' +
        title +
        " · " +
        candidates.length +
        "</b><p>" +
        explain +
        '</p><small class="wrap">' +
        E(anchor) +
        "</small>"
      );
    })
    .filter(Boolean);
  let paths = [];
  function walk(f, seen) {
    const next = f.uses.map((i) => files[i]).filter((x) => !seen.includes(x));
    if (seen.length >= 5 || !next.length) {
      if (seen.length > 1) paths.push(seen);
      return;
    }
    next.slice(0, 4).forEach((x) => walk(x, [...seen, x]));
  }
  a.ordered.slice(0, 14).forEach((f) => walk(f, [f]));
  paths.sort((a, b) => b.length - a.length);
  let chosen = [],
    visited = new Set();
  for (let path of paths) {
    if (!visited.has(path[0].path)) {
      chosen.push(path);
      visited.add(path[0].path);
    }
    if (chosen.length === 3) break;
  }
  return (
    (parts.length
      ? '<div class="card"><h3>Read by responsibility</h3><small>Suggested reading order based on file names and code patterns.</small>' +
        parts.join("") +
        "</div>"
      : "") +
    (chosen.length
      ? '<div class="card"><h3>Follow an import chain</h3><small>Candidate local imports, not runtime execution order.</small>' +
        chosen.map((path) => "<pre>" + path.map((f) => E(f.path)).join("\n  → ") + "</pre>").join("") +
        "</div>"
      : "")
  );
}
