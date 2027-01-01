"use strict";
const workshop = (() => {
  // Expose each new track only once it has readable material.
  const paths = Object.fromEntries(Object.entries({
    mern: "MERN full stack",
    devops: "DevOps and testing",
    analysis: "Data analysis",
    product: "Product management",
  }).filter(([key]) => chapters.some(c => c.p === key)));
  const names = {
    ...paths,
    book: "CS core",
    lld: "Low-level design",
    system: "High-level design",
    ai: "Generative & agentic AI",
  };
  const library = chapters.map((c) => ({ ...c, key: "Chapter " + c.id }));
  const archive = (u) =>
    library.push({ ...u, legacy: true, key: u.key || "Lab " + u.id });
  const high = "High-level design";
  for (const [g, rows] of Object.entries({
    ...subjects,
    "Low-level design": objectLessons,
  })) {
    const p =
      g === "Low-level design" ? "lld" : /AI|internals/.test(g) ? "ai" : "book";
    rows.forEach((u, i) =>
      archive({ ...u, g, i, p, id: g + "." + i, notes: lessonNotes[g][i] }),
    );
  }
  topics.forEach(([title, param, max, init, lab, run], i) =>
    archive({
      title,
      param,
      max,
      init,
      lab,
      run,
      p: "system",
      g: high,
      id: "hld." + i,
      key: "System lab " + (i + 1),
      notes: lessonNotes[high][i],
      chapter: i < 35 ? mastery.units[i] : null,
    }),
  );
  for (const [g, rows] of [
    ["Case studies", mastery.units.slice(35)],
    ["Design interviews", mastery.interviews],
  ])
    rows.forEach((chapter, i) =>
      archive({
        p: "system",
        g,
        title: chapter.title,
        id: g + "." + i,
        chapter,
      }),
    );
  for (const [g, rows] of Object.entries(lessons))
    for (const [title, question, right, example] of rows)
      archive({
        g: "Quick notes · " + g,
        p: g === "System design" ? "system" : g.includes("AI") ? "ai" : "book",
        id: "quick." + g + title,
        key: g + title,
        quick: true,
        title,
        question,
        right,
        example,
      });
  const byId = new Map(library.map((u) => [u.id, u]));
  const plain = (s) =>
    (s || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .replaceAll("&amp;", "&")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">");
  const index = new Map(
    library.map((u) => [
      u.id,
      [
        u.title,
        u.g,
        u.module,
        u.note,
        u.question,
        u.right,
        u.example,
        u.lab,
        u.code,
        ...(u.notes || []),
        ...(u.tags || []),
        plain(u.chapter?.doc),
        ...Object.values(u.chapter?.files || {}),
        ...(u.sections || []).map((s) => s.name + " " + plain(s.html)),
      ]
        .join(" ")
        .toLowerCase(),
    ]),
  );
  const screens = Object.fromEntries(
    Object.keys(names).map((p) => [
      p,
      {
        q: "",
        filter: "Chapters",
        group: "All modules",
        level: "All levels",
        global: false,
      },
    ]),
  );
  const has = (p) => !!screens[p],
    state = () => screens[page],
    record = (u) => db.workshop?.[u.id] || {},
    note = (u) => (u.quick ? db.notes[u.key] : record(u).note),
    done = (u) => !!db.learn[u.key];
  function update(u, patch) {
    db.workshop ??= {};
    db.workshop[u.id] = { ...record(u), ...patch };
    return save();
  }
  function open(u, resume = false) {
    Object.assign(screens[u.p], {
      u,
      tracker: false,
      mode: "Read",
      focus: false,
    });
    update(u, { seen: Date.now() });
    go(u.p);
    if (resume) {
      const fraction = record(u).position || 0;
      Promise.allSettled(
        [...document.querySelectorAll(".rdPaper img")].map((img) =>
          img.decode(),
        ),
      ).then(() => {
        if (has(page) && state().u === u) scrollTo(0, fraction * extent());
      });
    }
  }
  function back() {
    const s = state();
    if (!s.u && !s.tracker) return false;
    Object.assign(s, { u: null, tracker: false, focus: false });
    go(page);
    return true;
  }
  function map(i, add) {
    const groups = [
      ["Operating systems", "Computer architecture"],
      ["DBMS"],
      ["OOP"],
      ["Networks"],
      [],
      ["Generative AI", "GenAI", "Model internals"],
      ["Agentic AI"],
      [], // DSA is sourced from the problems journal.
      ...Object.values(paths).map(name => [name]),
    ][i];
    if (!groups) return;
    for (const u of library)
      if (
        i === 4
          ? ["system", "lld"].includes(u.p)
          : groups.includes(u.g.replace("Quick notes · ", ""))
      )
        add(u.p, u.title, (done(u) ? "Completed · " : "") + category(u), () => open(u));
  }
  function category(u) {
    return u.module && u.module !== u.g ? u.g + " · " + u.module : u.g;
  }
  function filter() {
    const s = state(),
      terms = s.q.toLowerCase().trim().split(/\s+/);
    const found = library.filter(
      (u) =>
        (s.global || u.p === page) &&
        (s.group === "All modules" || s.group === category(u)) &&
        (s.level === "All levels" || u.level === s.level) &&
        (s.filter === "Everything" ||
          (s.filter === "Chapters" && !u.legacy) ||
          (s.filter === "Archive" && u.legacy) ||
          (s.filter === "Saved" && record(u).pin) ||
          (s.filter === "Recent" && record(u).seen) ||
          (s.filter === "Completed" && done(u))) &&
        terms.every(
          (t) =>
            index.get(u.id).includes(t) ||
            (note(u) || "").toLowerCase().includes(t),
        ),
    );
    if (s.filter === "Recent")
      found.sort((a, b) => record(b).seen - record(a).seen);
    return found;
  }
  function results() {
    const rows = filter();
    if (!rows.length)
      return empty("No matches. Try Everything or clear the filters.");
    return (
      '<p class="rdCount" role="status">' +
      rows.length +
      " readings</p>" +
      rows
        .map(
          (u) =>
            '<button class="rdRow" data-read="' +
            E(u.id) +
            '"><span><small>' +
            E(u.g) +
            (u.module && u.module !== u.g ? " · " + E(u.module) : "") +
            (u.legacy
              ? " · Archive"
              : " · " + E(u.level) + " · " + u.minutes + " min") +
            "</small><strong>" +
            E(u.title) +
            "</strong></span><span>" +
            (record(u).pin ? "★ " : "") +
            (done(u) ? "✓" : icon("right")) +
            "</span></button>",
        )
        .join("")
    );
  }
  function catalog() {
    const s = state(),
      pool = library.filter((u) => u.p === page),
      fresh = pool.filter((u) => !u.legacy);
    const recent = pool
      .filter((u) => record(u).seen)
      .sort((a, b) => record(b).seen - record(a).seen)[0];
    const finished = fresh.filter(done).length;
    return (
      head(
        names[page],
        finished + " of " + fresh.length + " new chapters complete",
        (page === "ai"
          ? btn(
              "Course tracker",
              () => {
                s.tracker = true;
                go(page);
              },
              "soft",
            )
          : "") +
          (page === "system"
            ? btn(
                "Credits",
                () =>
                  modal(
                    "MannieTech",
                    () => "<pre>" + E(mastery.license) + "</pre>",
                  ),
                "soft",
              )
            : ""),
      ) +
      '<div class="rdIndex">' +
      bar(finished, fresh.length) +
      (recent
        ? button(
            "Continue reading · " + E(recent.title),
            () => open(recent, true),
            "rdResume",
          )
        : "") +
      '<div class="rdSearch">' +
      field("Search readings and personal notes", "rdQ", s.q, "search") +
      select(
        "Scope",
        "rdScope",
        ["This subject", "All subjects"],
        s.global ? "All subjects" : "This subject",
      ) +
      select(
        "Collection",
        "rdFilter",
        ["Chapters", "Everything", ...(s.global || pool.some(u => u.legacy) ? ["Archive"] : []), "Saved", "Recent", "Completed"],
        s.filter,
      ) +
      select(
        "Module",
        "rdGroup",
        [
          "All modules",
          ...new Set(
            library
              .filter((u) => s.global || u.p === page)
              .filter((u) =>
                s.filter === "Chapters"
                  ? !u.legacy
                  : s.filter === "Archive"
                    ? u.legacy
                    : true,
              )
              .map(category),
          ),
        ],
        s.group,
      ) +
      select(
        "Difficulty",
        "rdLevel",
        s.filter === "Archive"
          ? ["All levels"]
          : ["All levels", "Beginner", "Intermediate", "Advanced"],
        s.level,
      ) +
      "</div>" +
      '<div id="rdResults">' +
      results() +
      "</div>" +
      (s.global || pool.some(u => u.legacy) ? btn(
        "Browse the 1.5 archive",
        () => {
          Object.assign(s, {
            filter: "Archive",
            group: "All modules",
            level: "All levels",
            q: "",
          });
          render();
          scrollTo(0, 0);
        },
        "soft",
      ) : "") +
      (page === "book" || page === "system"
        ? linked(page === "book" ? "CS core" : "System design")
        : "") +
      "</div>"
    );
  }
  function legacy(u) {
    const sections = [],
      sources = {},
      p = (t) => "<p>" + E(t) + "</p>",
      add = (name, html) => sections.push({ name, html }),
      code = (lang, t) =>
        '<pre data-lang="' + E(lang) + '"><code>' + E(t) + "</code></pre>";
    if (u.quick) add("Quick notes", p(u.right) + p(u.example));
    if (u.notes) {
      const [idea, example, risk, url] = u.notes;
      add("How it works", p(u.note || u.lab) + p(idea));
      add("Worked example", p(example) + p(risk));
      sources.GeeksforGeeks = url;
      if (referencesByTrack[u.g])
        sources["Track reference"] = referencesByTrack[u.g];
      if (u.video) sources.Video = "https://www.youtube.com/watch?v=" + u.video;
      if (u.code)
        add(
          u.results ? "C++17 program" : "Framework excerpt",
          code(u.lang || "C++17", u.code),
        );
      if (u.results)
        add(
          "Recorded output",
          u.results
            .map((r, i) => p(u.choices[i]) + code("text", r.join("\n")))
            .join(""),
        );
      else {
        const n = u.init || Math.ceil(u.max / 2);
        add(
          "Numerical example",
          p(u.param + " = " + n) +
            code(
              "JavaScript",
              "const model = " + u.run + ";\nconsole.log(model(" + n + "));",
            ) +
            code("Output", JSON.stringify(u.run(n), null, 2)),
        );
      }
    }
    if (u.question)
      add("Interview questions", "<h3>" + E(u.question) + "</h3>" + p(u.right));
    const c = u.chapter;
    if (c) {
      add(
        "MannieTech · " + c.title,
        (c.pic
          ? '<div class="lxwide"><img alt="' +
            E(c.title) +
            '" src="' +
            c.pic +
            '"></div>'
          : "") + c.doc,
      );
      for (const [name, src] of Object.entries(c.files || {}))
        add(name, code(name, src));
      if (c.quiz?.length)
        add(
          "Interview questions",
          c.quiz
            .map(
              ([q, options, i, why]) =>
                "<h3>" + E(q) + "</h3>" + p(options[i]) + p(why),
            )
            .join(""),
        );
      if (c.cards?.length)
        add(
          "Revision",
          c.cards.map(([q, a]) => "<h3>" + E(q) + "</h3>" + p(a)).join(""),
        );
      sources["MannieTech · MIT"] =
        "https://github.com/mannietech15/system-design-mastery";
    }
    return { sections, sources };
  }
  function detail(u) {
    const s = state(),
      r = record(u),
      { sections, sources } = u.legacy ? legacy(u) : u;
    const visible = sections.filter(
      (x) => s.mode === "Read" || x.name === s.mode,
    );
    const pool = library.filter(
        (x) => x.p === page && !!x.legacy === !!u.legacy,
      ),
      i = pool.indexOf(u);
    const jump = (t, n) =>
      button(E(t), () => $("#rd" + n).scrollIntoView(), "rdJump");
    const outline =
      visible.map((v, n) => jump(v.name, n)).join("") +
      jump("Reading notes", visible.length);
    const groupOf = category;
    const rail = Array.from(new Set(pool.map(groupOf)))
      .map(
        (group) =>
          "<details " +
          (group === groupOf(u) ? "open" : "") +
          "><summary>" +
          E(group) +
          "</summary>" +
          pool
            .filter((x) => groupOf(x) === group)
            .map(
              (x) =>
                '<button data-read="' +
                E(x.id) +
                '" ' +
                (u === x ? 'aria-current="page"' : "") +
                ">" +
                E(x.title) +
                (done(x) ? " ✓" : "") +
                "</button>",
            )
            .join("") +
          "</details>",
      )
      .join("");
    const modes = ["Read", "Revision", "Interview questions"].filter(
      (m) => m === "Read" || sections.some((v) => v.name === m),
    );
    const related = (u.related || []).filter((id) => !u.requires?.includes(id)).map((id) => byId.get(id));
    const before = (u.requires || []).map((id) => byId.get(id));
    return (
      '<div class="reader' +
      (s.focus ? " rdFocus" : "") +
      '"><div class="rdTools">' +
      btn("All readings", back, "soft", "left") +
      btn(
        r.pin ? "★ Saved" : "☆ Save",
        () => {
          update(u, { pin: !r.pin });
          render();
        },
        "soft",
      ) +
      btn(
        done(u) ? "✓ Completed" : "Mark complete",
        () => {
          db.learn[u.key] = !done(u);
          save();
          render();
        },
        "primary",
      ) +
      btn(
        s.focus ? "Exit focus" : "Focus",
        () => {
          s.focus = !s.focus;
          render();
        },
        "soft",
      ) +
      btn(
        "Print / PDF",
        () => (Device.printArticle ? Device.printArticle() : window.print()),
        "soft",
      ) +
      '<progress max="1" value="0" aria-label="Reading position"></progress></div>' +
      '<nav class="rdRail" aria-label="Readings"><b>' +
      E(names[page]) +
      "</b>" +
      rail +
      "</nav>" +
      '<article class="lxread rdPaper"><div class="rdMeta">' +
      E(u.g) +
      (u.module && u.module !== u.g ? " · " + E(u.module) : "") +
      (u.legacy
        ? " · 1.5 archive"
        : " · " + u.level + " · " + u.minutes + " min · " + u.date) +
      "</div><h1>" +
      E(u.title) +
      "</h1>" +
      (u.prerequisites
        ? "<p><b>Before reading</b> · " +
          E(u.prerequisites) +
          "</p>" +
          before
            .map((c) => btn(c.title, () => open(byId.get(c.id)), "soft"))
            .join("")
        : "") +
      (modes.length > 1
        ? tabs(modes, s.mode, (v) => {
            s.mode = v;
            scrollTo(0, 0);
          })
        : "") +
      '<details class="rdFold"><summary>On this page</summary>' +
      outline +
      "</details>" +
      visible
        .map(
          (v, n) =>
            '<section id="rd' +
            n +
            '"><h2>' +
            E(v.name) +
            "</h2>" +
            v.html +
            "</section>",
        )
        .join("") +
      '<section class="rdPersonal" id="rd' +
      visible.length +
      '"><h2>Reading notes</h2>' +
      area("Personal notes", "rdMemo", note(u) || "") +
      '<div class="actions">' +
      btn(
        "Save notes",
        () => {
          if (saveMemo()) notice("Notes saved");
        },
        "soft",
      ) +
      btn(
        "Ask tutor",
        () =>
          startChat(
            "Explain " + u.title + " with an example.",
            u.title,
            index.get(u.id).slice(0, 6000),
          ),
        "soft",
        "ai",
      ) +
      "</div></section>" +
      (Object.keys(sources).length
        ? '<h2>References</h2><div class="actions">' +
          Object.entries(sources)
            .map(([name, url]) =>
              btn(name, () => Device.browse(url), "soft", "link"),
            )
            .join("") +
          "</div>"
        : "") +
      (related.length
        ? "<h2>Related reading</h2>" +
          related.map((c) => btn(c.title, () => open(c), "soft")).join("")
        : "") +
      '<footer class="actions">' +
      (i ? btn("Previous", () => open(pool[i - 1]), "soft", "left") : "") +
      (i + 1 < pool.length
        ? btn("Next", () => open(pool[i + 1]), "soft", "right")
        : "") +
      "</footer></article>" +
      '<nav class="rdOutline" aria-label="On this page"><b>On this page</b>' +
      outline +
      "</nav></div>"
    );
  }
  function saveMemo() {
    const u = state().u,
      t = $("#rdMemo").value;
    if (u.quick) {
      db.notes[u.key] = t;
      return save();
    }
    return update(u, { note: t });
  }
  const extent = () =>
    Math.max(1, document.documentElement.scrollHeight - innerHeight);
  let pending;
  function position(persist = true) {
    const progress = $(".rdTools progress");
    if (!progress) return;
    const u = state().u,
      f = Math.min(1, Math.max(0, scrollY / extent()));
    progress.value = f;
    let n = 0;
    document.querySelectorAll(".rdPaper section[id^=rd]").forEach((el, i) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.35) n = i;
    });
    document
      .querySelectorAll(".rdOutline button")
      .forEach((el, i) => el.classList.toggle("current", n === i));
    if (!persist) return;
    clearTimeout(pending);
    if (state().mode === "Read" && record(u).seen) {
      db.workshop[u.id].position = f;
      pending = setTimeout(save, 450);
    }
  }
  window.addEventListener("scroll", () => position(), { passive: true });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-read]");
    if (b) open(byId.get(b.dataset.read));
  });
  function mount() {
    const s = state();
    if (s.tracker) return;
    if (!s.u) {
      const refresh = () => {
        $("#rdResults").innerHTML = results() || empty("Try another search.");
      };
      $("#rdQ").oninput = (e) => {
        s.q = e.target.value;
        refresh();
      };
      $("#rdScope").onchange = (e) => {
        s.global = e.target.selectedIndex === 1;
        if (!s.global && paths[page] && s.filter === "Archive") s.filter = "Chapters";
        s.group = "All modules";
        render();
      };
      $("#rdFilter").onchange = (e) => {
        s.filter = e.target.value;
        s.group = "All modules";
        s.level = "All levels";
        render();
      };
      for (const k of ["Group", "Level"])
        $("#rd" + k).onchange = (e) => {
          s[k.toLowerCase()] = e.target.value;
          refresh();
        };
      return;
    }
    $("#rdMemo").onchange = saveMemo;
    for (const link of document.querySelectorAll(".rdPaper figure img")) {
      link.alt =
        s.u.title +
        " diagram · " +
        link.closest("section").querySelector("h2").textContent;
    }
    $("#rdMemo").oninput = () => {
      const u = s.u,
        t = $("#rdMemo").value;
      if (u.quick) db.notes[u.key] = t;
      else {
        db.workshop ??= {};
        db.workshop[u.id] = { ...record(u), note: t };
      }
    };
    const active = $(".rdRail [aria-current]");
    active.closest(".rdRail").scrollTop = active.offsetTop - 80;
    for (const pre of document.querySelectorAll(".rdPaper pre[data-lang]")) {
      const text = pre.textContent;
      const wrap = document.createElement("div");
      wrap.className = "rdCode";
      pre.before(wrap);
      wrap.innerHTML =
        "<div><b>" +
        E(pre.dataset.lang) +
        "</b>" +
        btn(
          "Copy",
          () => {
            Device.copy(text);
            notice("Copied");
          },
          "soft",
        ) +
        (text.split("\n").length > 18
          ? btn(
              "Expand",
              () => {
                wrap.classList.toggle("expanded");
                wrap.querySelector("button:last-child").textContent =
                  wrap.classList.contains("expanded") ? "Collapse" : "Expand";
              },
              "soft",
            )
          : "") +
        "</div>";
      const nums = document.createElement("span");
      nums.setAttribute("aria-hidden", "true");
      nums.textContent = text
        .split("\n")
        .map((_, i) => i + 1)
        .join("\n");
      pre.prepend(nums);
      wrap.append(pre);
    }
    position(false);
  }
  function view() {
    const s = state();
    if (s.tracker) return btn("All readings", back, "soft", "left") + studio();
    return s.u ? detail(s.u) : catalog();
  }
  return { has, view, mount, back, map, paths, byId(id){const u=library.find(t=>t.id===id);if(u)open(u);else notice("Chapter unavailable")} };
})();
