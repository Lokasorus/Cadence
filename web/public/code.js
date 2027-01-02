"use strict";
const sites = ["LeetCode", "Codeforces", "AtCoder", "CodeChef", "GeeksforGeeks", "GitHub"],
  limits = [
    "Latest 20 accepted submissions per sync. Import older solves below.",
    "Accepted problems from the latest 10,000 Codeforces submissions.",
    "Up to 2,500 submissions via AtCoder Problems, starting with the earliest.",
    "Public solved section. Some titles only link to your profile.",
    "Public solved problems and levels.",
    "Repositories and stars. Choose Build guide for source notes and matching solutions. An optional read token lasts until reload.",
  ];
let filter = "All",
  qtext = "",
  pmax = 40,
  repoMode = "My repos",
  rtext = "";
function rebuild() {
  let map = new Map();
  repos = [];
  function merge(p) {
    let b = map.get(p.id) || {};
    map.set(p.id, {
      ...b,
      ...p,
      at: Math.max(b.at || 0, p.at || 0),
      code: p.code || b.code,
      title: b.at && !p.at ? b.title : p.title,
    });
  }
  accounts.forEach((a) => {
    Object.values(a.solves || {}).forEach(merge);
    repos.push(...(a.repos || []));
  });
  Object.values(db.manual).forEach(merge);
  problems = [...map.values()].sort((a, b) => b.at - a.at || a.title.localeCompare(b.title));
  attachSources();
}
function pull() {
  let s = Device.status(),
    i = s.indexOf("|"),
    v = s.slice(0, i);
  progress = JSON.parse(s.slice(i + 1));
  if (rev !== v) {
    rev = v;
    accounts = JSON.parse(Device.index());
    rebuild();
    if ($("#layer").hidden && ["account", "code", "repo", "today", "ai"].includes(page)) render();
  }
  if (page === "account") paintStatus();
  if (lastDay !== today() && $("#layer").hidden) {
    lastDay = today();
    if (page === "today") day = lastDay;
    render();
  }
}
function paintStatus() {
  document.querySelectorAll("[data-profile]").forEach((el) => {
    let a = accounts.find((x) => x.key === el.dataset.profile);
    if (a)
      el.textContent =
        progress[a.key] ||
        a.error ||
        (a.updated ? "Updated " + new Date(a.updated).toLocaleString() : "Waiting for sync");
  });
}
function addAccount() {
  modal(
    "Link coding profile",
    () =>
      `<p>Use your public username. Cadence refreshes linked accounts roughly once a day while this page is open.</p>${select("Platform", "site", sites, "LeetCode")}${field("Username", "handle", "", "text", 'autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Your handle"')}<div class="box" id="scope">${limits[0]}</div>${btn(
        "Connect and sync",
        () => {
          let h = val("handle");
          if (!/^[a-zA-Z0-9_.-]{1,70}$/.test(h)) return notice("Enter your username without a URL or @");
          if (Device.add(val("site") + "~" + h)) {
            go("account");
            pull();
          } else notice("Unable to add this account");
        },
        "primary",
        "sync",
      )}<small>Use accounts you control. No passwords needed. GitHub source is indexed when you select Build guide.</small>`,
  );
  $("#site").onchange = () => ($("#scope").textContent = limits[sites.indexOf(val("site"))]);
}
function connections() {
  return (
    head(
      "Accounts",
      "Manage sync and your coding profiles.",
      (accounts.length
        ? btn(
            "Sync all",
            () => {
              Device.refresh("*");
              pull();
            },
            "",
            "sync",
          )
        : "") + btn("Link coding profile", addAccount, "soft", "plus"),
    ) +
    `<div class="stack">${cloudUI.view()}<div class="grid">${
      accounts
        .map((a) => {
          let [s, u] = a.key.split("~"),
            count = Object.keys(a.solves || {}).length;
          return `<section class="card stack"><div class="between"><div class="grow"><div class="eyebrow">${E(s)}</div><h2 class="wrap">${E(u)}</h2></div>${sq(
            "sync",
            () => {
              Device.refresh(a.key);
              pull();
            },
            "Refresh " + u,
            "soft",
          )}</div>
 <div><b>${s === "GitHub" ? (a.repos || []).filter((x) => !x.star).length + " repositories · " + count + " problem folders" : count + " indexed" + (a.total ? " / " + a.total + " reported" : "")}</b><small data-profile="${E(a.key)}"></small>${a.missed ? tag(a.missed + " archives unavailable", "peach") : ""}</div>
 <small>${limits[sites.indexOf(s)]}</small><div class="actions">${s === "GitHub" ? btn("GitHub access", () => Device.githubKey(a.key)) : ""}${s === "LeetCode" ? btn("Import history", historyHelp) : ""}${button(
   "Disconnect",
   () =>
     ask(
       "Disconnect " + u + "?",
       "Remove cached data for this account. Imported records and personal notes remain on this browser.",
       "Disconnect",
       () => {
         Device.remove(a.key);
         closeSheet();
         pull();
         render();
       },
     ),
   "text danger",
 )}</div></section>`;
        })
        .join("") ||
      `<div class="card stack"><h2>Start with a public profile</h2><p>${sites.join(" · ")}</p>${btn("Choose a platform", addAccount, "soft")}</div><div class="card stack"><h2>Local storage</h2><p>Cadence stores your work on this browser. Review notes stay separate from imported source, so syncing preserves your edits.</p></div>`
    }</div>
 <section class="card stack"><h2>Import and backup</h2><p>Export tasks, notes, reviews, edits, imported problems and lesson progress. Web notes are included. Books, bookmarks, reading positions, accounts, tokens and downloaded files are excluded. Keep backups private.</p><div class="actions">${btn("Import history", historyHelp)}${btn("Save backup", () => Device.backup(JSON.stringify({ cadence: 1, journal: db })), "primary")}${btn("Restore backup", () => Device.choose(2))}</div></section>
 <div class="card"><h3>Sync coverage</h3>${sites.map((s, i) => `<div class="row"><div><strong>${s}</strong><small>${limits[i]}</small></div></div>`).join("")}</div></div>`
  );
}
function historyHelp() {
  modal(
    "Import accepted solutions",
    () => `<p>LeetCode only exposes a short public feed. Open the link in a browser signed into LeetCode. If your data appears, save the JSON response as a file and import it here. Cadence reads entries marked “ac” in that file. It contains titles and levels, not your source code.</p>
 ${btn("Open my LeetCode data", () => Device.browse("https://leetcode.com/api/problems/all/"), "", "link")}
 <p>For any platform you can also import an array of solved problems. Use a slug matching the platform ID. Include code to infer the approach automatically.</p>
 <pre>[{
 "site":"LeetCode",
 "title":"Two Sum",
 "slug":"two-sum",
 "code":"..."
}]</pre>${btn("Choose JSON file", () => Device.choose(1), "primary")}<small>Up to 10 MB. Never import cookies, passwords or tokens.</small>`,
  );
}
function acceptFile(text, type) {
  try {
    if(type===6)return interviewStudio.importBank(JSON.parse(text.replace(/^\uFEFF/,"")));
    let x = JSON.parse(text.replace(/^\uFEFF/, ""));
    if (type === 2) {
      if(x.version===1&&x.tasks)x={cadence:1,journal:x};
      if(x.journal)browserSync.valid(x.journal);
      if (
        x.cadence !== 1 ||
        !x.journal ||
        x.journal.version !== 1 ||
        !Array.isArray(x.journal.tasks) ||
        Object.keys(fresh()).some((k) => x.journal[k] == null) ||
        x.journal.tasks.some(
          (t) =>
            typeof t.title !== "string" || !Number.isInteger(t.target) || typeof t.start !== "string",
        )
      )
        throw Error();
      return ask(
        "Restore backup?",
        "This replaces this browser’s journal and learning progress. Connected accounts are unchanged.",
        "Restore",
        () => {
          let old = db;
          db = x.journal;
          if (!save()) {
            db = old;
            return;
          }
          rebuild();
          go("today");
          notice("Restored");
        },
      );
    }
    let rows = x.stat_status_pairs
      ? x.stat_status_pairs
          .filter((a) => a.status === "ac")
          .map((a) => ({
            title: a.stat.question__title,
            slug: a.stat.question__title_slug,
            difficulty: ["", "Easy", "Medium", "Hard"][a.difficulty.level],
          }))
      : Array.isArray(x)
        ? x
        : x.submissions || x.problems;
    if (!Array.isArray(rows)) throw Error();
    let out = {},
      notes = {};
    for (let p of rows) {
      if (!p || typeof p !== "object") continue;
      let verdict = p.verdict || p.status_display || p.status;
      if (verdict && !["accepted", "ac", "ok", "10"].includes(String(verdict).toLowerCase())) continue;
      let site = p.site || p.platform || "LeetCode",
        title = p.title || p.name || p.titleSlug || p.title_slug,
        slug = p.slug || p.titleSlug || p.title_slug;
      if (!sites.slice(0, 5).includes(site) || !title) continue;
      if (!slug)
        slug = String(title)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      let id = site + "~" + slug;
      out[id] = {
        id,
        site,
        title: String(title),
        code: String(p.code || p.source_code || ""),
        tags: String(p.tags || ""),
        difficulty: String(p.difficulty || ""),
        at: Number(p.timestamp || p.at) || 0,
        url: String(
          p.url ||
            (site === "LeetCode"
              ? "https://leetcode.com/problems/" + encodeURIComponent(slug) + "/"
              : ""),
        ),
      };
      if (p.intuition && !db.notes[id]) notes[id] = { intuition: String(p.intuition) };
    }
    let n = Object.keys(out).length;
    if (!n) return notice("No accepted rows found. Check the file format.");
    ask(
      "Import " + n + " problems?",
      "Matching IDs are combined. Personal notes and review dates are preserved.",
      "Import",
      () => {
        let old = db;
        db = { ...db, manual: { ...db.manual }, notes: { ...db.notes, ...notes } };
        for (let [id, p] of Object.entries(out)) {
          if (!p.code && db.manual[id]) p.code = db.manual[id].code;
          db.manual[id] = p;
        }
        if (!save()) {
          db = old;
          return;
        }
        rebuild();
        filter = "All";
        qtext = "";
        go("code");
        notice("Imported " + n + " problems");
      },
    );
  } catch (e) {
    notice("Use a valid Cadence backup or supported problem JSON.");
  }
}
function queue() {
  return problems
    .filter((p) => !db.reviews[p.id] || db.reviews[p.id].due <= today())
    .sort((a, b) => (db.reviews[a.id]?.due || "9999").localeCompare(db.reviews[b.id]?.due || "9999"));
}
function coding() {
  let due = queue();
  return (
    head(
      "Problems",
      problems.length + " unique problems · " + due.length + " ready for review",
      btn("Add problem", manualProblem, "", "plus") +
        (due.length
          ? btn("Review next", () => review(due[0]), "primary", "go")
          : btn("Import", historyHelp, "primary")),
    ) +
    problemPulse() +
    `<div class="tabs">${["All", "Due", "Saved", "With code", "Needs code", ...sites.slice(0, 5)]
      .map((t) =>
        button(
          t,
          () => {
            filter = t;
            pmax = 40;
            render();
          },
          "pill " + (t === filter ? "on" : ""),
        ),
      )
      .join("")}</div>
 <div class="card"><input type="search" id="ps" placeholder="Search titles, tags, difficulty or your intuition" value="${E(qtext)}"><section id="rows"></section></div>`
  );
}
function problemRows() {
  let a = problems.filter(
    (p) =>
      [
        p.title,
        p.tags,
        p.difficulty,
        db.notes[p.id]?.intuition,
        p.site,
        p.approach?.title,
        p.approach?.text,
      ]
        .join(" ")
        .toLowerCase()
        .includes(qtext.toLowerCase()) &&
      (filter === "All" ||
        filter === p.site ||
        (filter === "Saved" && db.saved[p.id]) ||
        (filter === "Due" && (!db.reviews[p.id] || db.reviews[p.id].due <= today())) ||
        (filter === "Needs code" && !p.approach) ||
        (filter === "With code" && (db.notes[p.id]?.code || p.code))),
  );
  $("#rows").innerHTML =
    a
      .slice(0, pmax)
      .map(
        (p) =>
          `<div class="row">${tile("code", p.site === "LeetCode" ? "peach" : "mint")}${button(`<strong>${E(p.title)}</strong><small>${E([p.site, p.difficulty, p.approach?.title || p.tags, p.approach ? "" : "Needs code"].filter(Boolean).join(" · "))}</small>`, () => review(p), "grow")}${db.saved[p.id] ? icon("star") : ""}${tag(db.reviews[p.id] ? (db.reviews[p.id].due <= today() ? "Due" : fmt(db.reviews[p.id].due)) : "New", "mint")}${sq("right", () => review(p), "Open " + p.title)}</div>`,
      )
      .join("") +
    (a.length > pmax
      ? btn("Show more", () => {
          pmax += 40;
          problemRows();
        })
      : "") +
    (a.length
      ? ""
      : problems.length
        ? empty("No matches in this view.")
        : `<div class="stack" style="padding:24px 5px"><h2>Bring in your solved problems</h2><p>Link a coding account, import a JSON file or enter your first problem above.</p><div class="actions">${btn("Link coding profile", addAccount, "primary")}${btn("Import history", historyHelp)}</div></div>`);
  $("#ps").oninput = (e) => {
    qtext = e.target.value;
    pmax = 40;
    problemRows();
  };
}
function manualProblem() {
  modal(
    "Add problem",
    () => `${select("Platform", "platform", sites.slice(0, 5), "LeetCode")}${field("Problem title", "pt")}${field("Problem URL (optional)", "url", "", "url")}${field("Topic or tags", "tags")}${area("Solution code", "source", "", "code")}${btn("Choose source file", () => Device.choose(5), "soft", "code")}<div id="preview"></div><details><summary>Personal notes (optional)</summary>${area("My notes", "intuition")}</details>
 ${btn(
   "Save problem",
   () => {
     let title = val("pt"),
       site = val("platform"),
       url = val("url");
     if (!title) return notice("Add a problem title");
     let slug =
         (url.match(/leetcode.com\/problems\/([^/?]+)/) || [])[1] ||
         title
           .toLowerCase()
           .replace(/[^a-z0-9]+/g, "-")
           .replace(/^-|-$/g, "") ||
         uid(),
       id = site + "~" + slug;
     if (problems.some((p) => p.id === id)) return notice("Already indexed. Edit its notes instead.");
     db.manual[id] = { id, title, site, url, tags: val("tags"), at: Math.floor(Date.now() / 1000) };
     db.notes[id] = { intuition: val("intuition"), code: val("source") };
     rebuild();
     qtext = "";
     filter = "All";
     commit();
   },
   "primary",
 )}`,
  );
  previewApproach("source", "preview");
}
function clue(p) {
  const c = p.code || db.notes[p.id]?.code || "",
    s = (p.title + " " + (p.tags || "")).toLowerCase();
  if (/repeated digits/.test(s))
    return "Count the complement. Count positive numbers with distinct digits by length, then walk the matching prefix of n. A bitmask rules out used digits. For each smaller legal next digit, count remaining permutations. Stop on a repeated prefix digit. Include n only if its digits are distinct.";
  if (/priority_queue|heapq|PriorityQueue/.test(c))
    return "A heap keeps the next candidate accessible. Trace one push and pop, then identify why an item can safely leave the heap. Bound the cost using the maximum heap size.";
  if (/lower_bound|upper_bound|binary search/.test(c + s))
    return "Identify the monotone boundary. Write down which side contains a valid answer and test equality on a two-element input.";
  if (/unordered_map|HashMap|Counter\(/.test(c))
    return "Name the meaning of each key and its value before the current iteration. Can a previous observation replace a second scan? Check when the current item enters the map.";
  if (/dp\[|memo\[|dynamic programming|\bdp\b/.test(c + s))
    return "Define the state in one sentence. Derive transitions by fixing a first or last choice. Check the empty state and iteration order.";
  if (/bfs|queue<|deque\(/.test(c))
    return "Trace the first two queue layers. What does a visited entry guarantee? Marking a state on insertion can prevent duplicate work.";
  if (/sort\(|greedy/.test(c + s))
    return "Ask what becomes ordered after sorting. Try exchanging the first choice in an optimal answer with yours. Can you prove the answer never gets worse?";
  if (/join |select /i.test(c))
    return "State what one output row represents. Check whether a join duplicates rows and what happens when a related row is missing.";
  return "Start with the smallest nontrivial input. Explain the brute-force bottleneck, the information you can reuse, and one edge case that breaks a tempting shortcut.";
}
function review(p) {
  let n = db.notes[p.id] || {},
    r = db.reviews[p.id],
    code = n.code || p.code || "";
  function remember() {
    db.notes[p.id] = { intuition: val("idea"), code: val("myCode") };
    p.approach = inferCode(db.notes[p.id].code || p.code);
    return save();
  }
  function rate(mult) {
    let days = mult === 0 ? 1 : Math.min(120, (r?.days || 1) * mult);
    if (!remember()) return;
    db.reviews[p.id] = { days, due: offset(today(), days) };
    (db.logs[today()] || (db.logs[today()] = [])).push(p.title);
    commit();
    notice("Next review · " + fmt(db.reviews[p.id].due));
  }
  modal(
    p.title,
    () => `<div class="actions">${tag(p.site, "mint")}${tag(r ? "Due " + r.due : "First review")}${btn(
      "Bookmark",
      () => {
        db.saved[p.id] = !db.saved[p.id];
        save();
        $("#pin").textContent = db.saved[p.id] ? "Saved" : "";
        render();
      },
      "",
      "star",
    )}<small id="pin">${db.saved[p.id] ? "Saved" : ""}</small>${p.url ? btn("Problem", () => Device.browse(p.url), "", "link") : ""}</div>
 ${showApproach(p)}
 ${btn(
   "Ask about solution",
   () => {
     if (remember())
       startChat(
         val("myCode") || p.code
           ? "Infer the likely intuition from my solution. Explain why it works, its complexity and one edge case."
           : "How would you approach " + p.title + "? Tell me if you need the problem statement.",
         p.title,
         val("myCode") || p.code,
         p.url,
       );
   },
   "soft",
   "ai",
 )}
 <div class="card">
 ${n.intuition ? '<h3>Personal notes</h3><p class="note">' + E(n.intuition) + "</p>" : ""}
 ${
   code
     ? `<details><summary>Solution · ${E(n.code ? "personal" : p.source || "imported")}</summary><pre>${E(code)}</pre>${link(
         "Copy code",
         () => {
           Device.copy(code);
           notice("Copied");
         },
       )}</details>`
     : "<small>Code can also come from an imported JSON file.</small>"
 }</div>
 <details ${code ? "" : "open"}><summary>Edit my notes and code</summary>${area("Local solution override", "myCode", n.code || "", "code")}${btn("Choose source file", () => Device.choose(5), "soft", "code")}<div id="preview"></div>${area("Personal notes (optional)", "idea", n.intuition || "")}${btn(
   "Save notes",
   () => {
     if (remember()) {
       rebuild();
       render();
       review(problems.find((x) => x.id === p.id) || p);
       notice("Notes saved");
     }
   },
   "soft",
 )}</details>
 ${btn(
   "Explore in Web notes",
   () => {
     if (remember()) research(p.approach && !p.approach.partial ? p.approach.title : p.title);
   },
   "",
   "notes",
 )}
 <div class="card stack"><h3>How did recall go?</h3><small>Rating saves your notes and schedules a review.</small><div class="actions">${btn("Again · 1d", () => rate(0))}${btn("Good · " + Math.min(120, (r?.days || 1) * 3) + "d", () => rate(3), "primary")}${btn("Easy · " + Math.min(120, (r?.days || 1) * 7) + "d", () => rate(7))}</div></div>
 ${
   db.manual[p.id]
     ? btn(
         "Remove imported copy",
         () =>
           ask(
             "Remove this copy?",
             "Linked sources can still supply this problem. Personal notes are kept.",
             "Remove",
             () => {
               delete db.manual[p.id];
               rebuild();
               commit();
             },
           ),
         "danger",
       )
     : ""
 }`,
  );
  previewApproach("myCode", "preview");
}
