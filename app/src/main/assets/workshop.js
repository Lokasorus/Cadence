"use strict";
const workshop = (() => {
  const groups = {
    book: [
      "Operating systems",
      "DBMS",
      "Networks",
      "OOP",
      "Computer architecture",
    ],
    ai: ["Generative AI", "Agentic AI", "Model internals"],
    lld: ["Low-level design"],
  };
  const all = { ...subjects, "Low-level design": objectLessons };
  const lessonsByPage = {},
    screens = {};
  for (const [p, gs] of Object.entries(groups)) {
    lessonsByPage[p] = gs.flatMap((g) =>
      all[g].map((x, i) => ({ ...x, id: g + "." + i, g, i, p })),
    );
    screens[p] = {
      group: "All",
      u: null,
      mode: "Run",
      old: false,
      q: "",
      filter: "Everything",
      step: 0,
    };
  }
  const has = (p) => Object.prototype.hasOwnProperty.call(groups, p),
    state = () => screens[page],
    list = () => lessonsByPage[page];
  const record = (u) => db.workshop?.[u.id] || {},
    done = (u) => !!db.learn["Lab " + u.id];
  function update(u, obj) {
    db.workshop ??= {};
    db.workshop[u.id] = { ...record(u), ...obj };
    save();
  }
  function open(u) {
    Object.assign(screens[u.p], {
      old: false,
      u,
      mode: "Run",
      step: 0,
      flip: false,
      answer: null,
    });
    update(u, { seen: Date.now() });
    go(u.p);
  }
  function classic(p) {
    Object.assign(screens[p], { old: true, u: null });
  }
  function back() {
    let s = state();
    if (!s.u && !s.old) return false;
    Object.assign(s, { u: null, old: false });
    render();
    window.scrollTo(0, 0);
    return true;
  }
  function map(i, add) {
    const g = [
      ["Operating systems", "Computer architecture"],
      ["DBMS"],
      ["OOP"],
      ["Networks"],
      ["Low-level design"],
      ["Generative AI", "Model internals"],
      ["Agentic AI"],
    ][i];
    if (g)
      for (let u of Object.values(lessonsByPage).flat())
        if (g.includes(u.g))
          add(
            u.p,
            u.title,
            (done(u) ? "Completed · " : "Workshop · ") + u.g,
            () => open(u),
          );
  }
  function view() {
    let s = state();
    if (s.old)
      return (
        btn("Back to workshops", back, "soft", "left") +
        (page === "ai" ? studio() : core())
      );
    return (
      '<div class="wk lxroot stack">' +
      (s.u ? detail(s.u) : catalog()) +
      "</div>"
    );
  }
  const buttonTo = (label, url) => btn(label, () => Device.browse(url), "soft");
  function art() {
    let links = "",
      nodes = "";
    let prev = [];
    let layers =
      page === "ai" ? [3, 5, 4, 2] : page === "lld" ? [1, 2, 3] : [2, 3, 2];
    layers.forEach((n, i) => {
      let now = [];
      for (let j = 0; j < n; j++) {
        let x = 26 + (i * 174) / (layers.length - 1),
          y = 90 + (j - (n - 1) / 2) * 31;
        for (let [a, b] of prev)
          links += `<path d="M${a} ${b} C${a + 35} ${b} ${x - 35} ${y} ${x} ${y}"/>`;
        now.push([x, y]);
        nodes += `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="${page === "ai" ? 8 : 4}" fill="${["#a3f3d6", "#d4bdff", "#ffcc99", "#aff8f3"][i]}"/>`;
      }
      prev = now;
    });
    return `<svg aria-hidden="true" class="wkNet" viewBox="0 0 226 180"><g fill="none" stroke="#c3e7ff77" stroke-width="1.6">${links}</g>${nodes}</svg>`;
  }
  function catalog() {
    const s = state(),
      items = list(),
      pool = items.filter((u) => s.group === "All" || u.g === s.group);
    const total = pool.filter(done).length,
      correct = pool.filter((u) => record(u).passed).length;
    const latest = pool
      .filter((u) => record(u).seen)
      .sort((a, b) => record(b).seen - record(a).seen)[0];
    const next =
      (latest && !done(latest) ? latest : pool.find((u) => !done(u))) ||
      latest ||
      pool[0];
    const desc = {
      ai: "CampusX · DSwithBappy · Model internals",
      book: "Operating systems, data, networks, objects and hardware",
      lld: "Coder Army · 40 lessons and 4 design challenges",
    };
    const extra =
      page === "lld"
        ? btn("High-level design", () => go("system"), "soft")
        : btn(
            page === "ai" ? "Course tracker" : "Quick review",
            () => {
              classic(page);
              render();
            },
            "soft",
          );
    return (
      head(nav[page], desc[page], extra) +
      (page === "lld"
        ? ""
        : tabs(["All", ...groups[page]], s.group, (k) => {
            s.group = k;
            s.q = "";
            s.filter = "Everything";
          })) +
      `<section class="lxhero wkHero ${page}"><div><div class="eyebrow">${latest && !done(latest) ? "Continue" : "Up next"} · ${E(next.g)}</div><h2>${E(next.title)}</h2>${btn(latest && !done(latest) ? "Resume lesson" : "Open lesson", () => open(next), "lxgo", "play")}</div>${art()}</section>
 <div class="lxmetrics"><b>${total} / ${pool.length} done</b><b>${correct} ${correct===1?"quiz":"quizzes"} passed</b><b>${pool.filter((u) => record(u).pin).length} saved</b></div>
 <div class="wkFilters"><input id="wkFind" type="search" value="${E(s.q)}" placeholder="Search topics, code and notes" aria-label="Search workshops"><select id="wkFilter" aria-label="Show lessons">${["Everything", "Unfinished", "Saved", "Quiz due", "My notes"].map((k) => `<option ${s.filter === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>
 <div class="lxgrid">${items.map((u, i) => `<div class="wkCell" data-lesson="${i}">${button(`<span class="lxid">${done(u) ? "✓" : String(u.i + 1).padStart(2, "0")}</span><span><b>${E(u.title)}</b><small>${E(u.g)}${record(u).pin ? " · ★" : ""}${record(u).passed ? " · Quiz ✓" : ""}</small></span>` + icon("right"), () => open(u), "lxitem")}</div>`).join("")}</div><div id="wkNone" class="card" hidden>No matching lessons. Try a different subject or filter.</div>`
    );
  }
  function filter() {
    let s = state(),
      count = 0;
    s.q = $("#wkFind").value;
    s.filter = $("#wkFilter").value;
    for (let cell of document.querySelectorAll(".wkCell")) {
      let u = list()[+cell.dataset.lesson],
        r = record(u);
      let matches = {
        Everything: true,
        Unfinished: !done(u),
        Saved: r.pin,
        "Quiz due": !r.passed,
        "My notes": r.note,
      }[s.filter];
      let text = [u.title, u.g, u.note, u.code, r.note, u.param, u.lab, ...lessonNotes[u.g][u.i].slice(0,3)]
        .join(" ")
        .toLowerCase();
      cell.hidden = !(
        (s.group === "All" || u.g === s.group) &&
        matches &&
        s.q
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .every((word) => text.includes(word))
      );
      if (!cell.hidden) count++;
    }
    $("#wkNone").hidden = count > 0;
  }
  function mount() {
    if ($("#wkFind")) {
      $("#wkFind").oninput = filter;
      $("#wkFilter").onchange = filter;
      filter();
    }
    if ($("#wkSlider")) {
      let slider = $("#wkSlider"),
        u = state().u;
      slider.oninput = () => {
        $("#wkNum").textContent = slider.value;
        $("#wkPlot").innerHTML = plot(u, +slider.value);
        guide.update(+slider.value);
      };
      slider.onchange = () => update(u, { n: +slider.value });
    }
  }
  const fmtNum = (n) =>
    n === 0
      ? "0"
      : Math.abs(n) < 0.01
        ? n.toExponential(2)
        : n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const chosen = (u) =>
    Math.max(
      1,
      Math.min(
        u.max || 3,
        Number(record(u).n) || (u.results ? 1 : Math.ceil(u.max / 3)),
      ),
    );
  function plot(u, n) {
    const obj = u.run(n),
      hi = Math.max(0.000001, ...Object.values(obj).map(Math.abs));
    return Object.entries(obj)
      .map(
        ([k, v]) =>
          `<div class="lxbar"><span>${E(k)}</span><i><b style="width:${(Math.abs(v) / hi) * 100}%"></b></i><strong>${fmtNum(v)}</strong></div>`,
      )
      .join("");
  }
  function trace(u) {
    const s = state(),
      n = chosen(u),
      result = u.results[n - 1],
      pos = Math.min(s.step, result.length - 1);
    return `<div class="card stack"><div class="eyebrow">Scenario · n = ${n}</div><div class="actions">${u.choices
      .map((k, i) =>
        btn(
          k,
          () => {
            update(u, { n: i + 1 });
            s.step = 0;
            render();
          },
          n === i + 1 ? "primary" : "soft",
        ),
      )
      .join("")}</div><p>${E(u.note)}</p></div>
 <div class="lxscreen"><small>Responsibility flow</small><div class="wkFlow">${u.flow.map((x, i) => `<b>${E(x)}</b>`).join("<span>→</span>")}</div>
 <small>Recorded C++17 output · ${pos + 1} / ${result.length}</small>
 <div class="wkTrace">${result
   .slice(0, pos + 1)
   .map((x, i) => `<p><span>${i + 1}</span>${E(x)}</p>`)
   .join("")}</div>
 <div class="actions">${btn(
   "Reset",
   () => {
     s.step = 0;
     render();
   },
   "soft",
 )}${
   pos < result.length - 1
     ? btn(
         "Next line",
         () => {
           s.step++;
           render();
         },
         "primary",
         "right",
       )
     : btn(
         "View code",
         () => {
           s.mode = "Code";
           render();
         },
         "primary",
         "code",
       )
 }</div></div>`;
  }
  function simulation(u) {
    if (u.results) return '<div class="lxsplit">' + trace(u) + "</div>";
    let n = chosen(u);
    return `<div class="lxsplit"><section class="card stack"><div class="eyebrow">Experiment</div><p>${E(u.lab || u.note)}</p><label for="wkSlider" class="between">${E(u.param)} <b id="wkNum">${n}</b></label>
 <input id="wkSlider" type="range" min="1" max="${u.max}" value="${n}"><div class="between"><small>1</small><small>${u.max}</small></div>
 <div class="actions">${[1, Math.ceil(u.max / 2), u.max]
   .map((v, k) =>
     btn(
       ["Minimum", "Midpoint", "Maximum"][k],
       () => {
         update(u, { n: v });
         render();
       },
       "soft",
     ),
   )
   .join("")}</div></section>
 <section class="lxscreen"><small>Live model · relative scale</small><div id="wkPlot" aria-live="polite">${plot(u, n)}</div></section></div>`;
  }
  function source(u) {
    return u.results
      ? u.code
      : "const model = " +
          u.run.toString() +
          ";\nconsole.table(model(" +
          chosen(u) +
          "));";
  }
  function codeBlock(lang, src) {
    return `<div class="card"><div class="between"><h3>${lang}</h3>${btn(
      "Copy",
      () => {
        Device.copy(src);
        notice("Copied");
      },
      "soft",
    )}</div><pre class="lxcode"><code>${E(src)}</code></pre></div>`;
  }
  function explain(u) {
    if (u.results)
      return u.choices
        .map(
          (label, i) =>
            `<details class="card lxflip"><summary>${i + 1} · ${E(label)}</summary><pre>${E(u.results[i].join("\n"))}</pre></details>`,
        )
        .join("");
    const facts = [1, Math.ceil(u.max / 2), u.max];
    return (
      '<section class="card stack"><h3>Worked examples</h3><p>' +
      E(u.lab || u.param) +
      "</p>" +
      facts
        .map(
          (n) =>
            `<div class="wkExample"><b>${E(u.param)} · ${n}</b><p>${Object.entries(
              u.run(n),
            )
              .map(([k, v]) => E(k) + " " + fmtNum(v))
              .join(" · ")}</p></div>`,
        )
        .join("") +
      "</section>"
    );
  }
  function read(u) {
    return (
      `<section class="card stack"><div class="eyebrow">${E(u.g)} · ${u.i + 1}</div><h2>${E(u.title)}</h2><p>${E(u.note)}</p><div class="actions">${u.video ? buttonTo("Video " + (u.i + 1) + " ↗", "https://www.youtube.com/watch?v=" + u.video) : ""}${buttonTo("Track reference ↗", referencesByTrack[u.g])}${page === "ai" ? buttonTo("Topic docs ↗", docs(u)) : ""}</div></section>` +
      guide.read(u) + explain(u)
    );
  }
  function docs(u) {
    let t = u.title;
    if (/DPO/.test(t))
      return "https://huggingface.co/docs/trl/main/en/dpo_trainer";
    if (/LoRA/.test(t))
      return "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora";
    if (u.g === "Model internals") return referencesByTrack[u.g];
    if (/MCP|Context Protocol/.test(t))
      return "https://modelcontextprotocol.io/specification/latest";
    if (/NeMo/.test(t))
      return "https://docs.nvidia.com/nemo/guardrails/latest/";
    if (/retriev|RAG|vector|chunk|loading|transcript/i.test(t))
      return "https://docs.langchain.com/oss/python/langchain/retrieval";
    if (/checkpoint|persist|thread|memory|durable/i.test(t))
      return "https://docs.langchain.com/oss/python/langgraph/persistence";
    if (/graph|handoff|workflow|approval/i.test(t))
      return "https://docs.langchain.com/oss/python/langgraph/overview";
    return "https://docs.langchain.com/oss/python/langchain/overview";
  }
  function quiz(u) {
    let s = state(),
      opts = [u.right, u.wrong];
    if ((u.i + u.title.length) % 2) opts.reverse();
    return `<div class="card stack"><div class="eyebrow">${record(u).passed ? "Previously passed · retry" : "Knowledge check"}</div><h2>${E(u.question)}</h2>${opts
      .map((v, i) =>
        btn(
          v,
          () => {
            s.answer = i;
            update(u, {
              attempts: (record(u).attempts || 0) + 1,
              passed: v === u.right || !!record(u).passed,
            });
            render();
          },
          s.answer === i ? (v === u.right ? "wkRight" : "wkWrong") : "soft",
        ),
      )
      .join("")}
 ${s.answer != null ? `<h3>${opts[s.answer] === u.right ? "Correct" : "Try again"}</h3><p>${E(u.note)}</p>` : ""}</div>`;
  }
  function recall(u) {
    let s = state();
    return `<section class="lxscreen"><small>Recall from memory</small><h3>${E(u.question)}</h3>${s.flip ? `<p>${E(u.right)}</p><p>${E(u.note)}</p>` : ""}<div>${btn(
      s.flip ? "Hide answer" : "Reveal answer",
      () => {
        s.flip = !s.flip;
        render();
      },
      "soft",
    )}</div></section>
 <section class="card stack"><h3>My notes</h3><p>${u.results ? "Sketch the object contracts and predict the last line of output for " + E(u.choices[chosen(u) - 1]) + "." : "Explain what changes at the two extremes of the slider and why."}</p>
 ${area("Your explanation", "wkMemo", record(u).note || "")}<div>${btn(
   "Save notes",
   () => {
     update(u, { note: val("wkMemo") });
     notice("Notes saved");
   },
   "primary",
 )}</div></section>`;
  }
  function detail(u) {
    const s = state(),
      r = record(u),
      pool = list(),
      at = pool.indexOf(u);
    let content = () =>
      ({
        Run: x => simulation(x) + guide.run(x, chosen(x)),
        Practice: practice,
        Read: read,
        Quiz: quiz,
        Recall: recall,
        Code: (u) =>
          (u.results
            ? "<p>The program runs all three scenarios. Each selection in Run replays its recorded output.</p>"
            : u.code
              ? "<p>Copy the example into your development environment. Framework fragments need the indicated imports and any services you supply. The interactive model below runs locally in Cadence.</p>" +
                codeBlock(u.lang + " example", u.code)
              : "") +
          codeBlock(u.results ? "C++17" : "JavaScript · live model", source(u)),
      })[s.mode](u);
    return `<div class="between"><div class="actions">${btn("All lessons", back, "soft", "left")}${tag(u.g + " · " + (u.i + 1), "iris")}</div>${btn(
      r.pin ? "★ Saved" : "☆ Save",
      () => {
        update(u, { pin: !r.pin });
        render();
      },
      "soft",
    )}</div>
 <h1>${E(u.title)}</h1>${tabs(
   ["Run", "Read", "Code", "Practice", "Quiz", "Recall"],
   s.mode,
   (v) => {
     s.mode = v;
   },
 )}
 ${content()}<div class="actions">${btn(
   done(u) ? "✓ Completed" : "Mark complete",
   () => {
     let k = "Lab " + u.id;
     if (done(u)) delete db.learn[k];
     else db.learn[k] = true;
     save();
     render();
   },
   done(u) ? "soft" : "primary",
 )}
 ${btn("Ask tutor", () => startChat("Walk me through " + u.title + " with a concrete example. Then ask a follow-up question.", u.title, [u.note, ...lessonNotes[u.g][u.i].slice(0,3), u.lab, u.code, source(u)].filter(Boolean).join("\n")), "soft", "ai")}
 ${at > 0 ? btn("Previous", () => open(pool[at - 1]), "soft") : ""}${at + 1 < pool.length ? btn("Next lesson", () => open(pool[at + 1]), "soft", "right") : ""}</div>`;
  }
  return { view, back, classic, mount, has, map };
})();
