"use strict";
let metric = 0,
  chartWeek = 0,
  chartPick = 6,
  angle = 0,
  sceneImages = [],
  screenBefore = "";
const modes = ["Iris", "Lagoon", "Sunset", "Midnight"];
function colorSet() {
  const mode = modes.includes(db.theme) ? db.theme : "Iris";
  document.body.dataset.theme = mode;
  document.body.classList.toggle("quiet", !!db.quiet);
}
function reduce() {
  return (
    !!db.quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
function personalize() {
  modal(
    "Appearance",
    () =>
      `<div><h3>Colour palette</h3><small>Applies across Cadence on this tablet.</small></div><section class="swatches">${modes
        .map((m, i) =>
          button(
            `<span class="swatch paint${i}"><i></i><i></i><i></i></span><div class="between">${m}${m === document.body.dataset.theme ? icon("check") : ""}</div>`,
            () => {
              db.theme = m;
              save();
              colorSet();
              personalize();
            },
            "card palette " +
              (m === document.body.dataset.theme ? "chosen" : ""),
          ),
        )
        .join("")}</section>${button(
        `<span><b>Reduce motion</b><small>Keep screen changes and graphs still.</small></span><span class="switch ${db.quiet ? "yes" : ""}"></span>`,
        () => {
          db.quiet = !db.quiet;
          save();
          colorSet();
          personalize();
        },
        "between card",
        "Reduce motion",
      )}${btn("Done", closeSheet, "primary")}`,
  );
}
function companion() {
  return `<div class="stage"><i class="orbitA"></i><i class="orbitB"></i><b class="shimmer">✦</b><b class="shimmer two">✦</b><span class="ground"></span><button type="button" id="otto" aria-label="Spin the 3D companion"><img draggable="false" src="otto${angle}.webp" alt="A little robot studying on a pile of books"></button></div>`;
}
function spinSetup() {
  const btn = $("#otto");
  if (!btn) return;
  let origin = null,
    start,
    drag = false,
    job = 0;
  const frame = (n) => {
    angle = ((n % 36) + 36) % 36;
    const url = "otto" + angle + ".webp";
    if (!sceneImages[angle]) {
      const img = new Image();
      img.src = url;
      sceneImages[angle] = img;
    }
    btn.firstChild.src = url;
  };
  function turn() {
    cancelAnimationFrame(job);
    if (reduce()) {
      frame(angle + 6);
      return;
    }
    const then = performance.now(),
      base = angle;
    function tick(now) {
      const t = Math.min(1, (now - then) / 1050);
      if (!btn.isConnected) return;
      frame(base + Math.round(36 * t * t * (3 - 2 * t)));
      if (t < 1) job = requestAnimationFrame(tick);
    }
    job = requestAnimationFrame(tick);
  }
  btn.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    cancelAnimationFrame(job);
    start = angle;
    origin = e.clientX;
    drag = false;
    btn.setPointerCapture(e.pointerId);
    for (let i = 0; i < 36; i++)
      if (!sceneImages[i]) {
        let img = new Image();
        img.src = "otto" + i + ".webp";
        sceneImages[i] = img;
      }
  };
  btn.onpointermove = (e) => {
    if (origin === null || !e.isPrimary) return;
    let dx = e.clientX - origin;
    if (Math.abs(dx) > 5) drag = true;
    if (drag)
      frame(start - Math.round((dx * 36) / Math.max(btn.clientWidth, 130)));
  };
  btn.onpointerup = btn.onpointercancel = () => (origin = null);
  btn.onclick = (e) => {
    if (!drag || e.detail === 0) turn();
    drag = false;
  };
}
function rewardStats() {
  const byId = new Map(db.tasks.map((t) => [t.id, t]));
  let total = 0,
    active = new Set(),
    goals = 0,
    reviews = 0,
    focus = 0;
  for (let [key, value] of Object.entries(db.checks)) {
    let [id, d] = key.split("|"),
      t = byId.get(id);
    if (t && value >= t.target && d <= today()) {
      total += 10;
      goals++;
      if (d.length === 10) active.add(d);
    }
  }
  for (let [d, a] of Object.entries(db.logs)) {
    if (a.length && d <= today()) {
      active.add(d);
      reviews += a.length;
    }
  }
  for (let [d, v] of Object.entries(db.minutes || {})) {
    if (v > 0 && d <= today()) {
      active.add(d);
      focus += v;
    }
  }
  let learned = Object.values(db.learn).filter(Boolean).length;
  total += reviews * 5 + learned * 15 + focus;
  let streak = 0,
    d = today();
  if (!active.has(d)) d = offset(d, -1);
  while (active.has(d)) {
    streak++;
    d = offset(d, -1);
  }
  return {
    total,
    goals,
    learned,
    focus,
    reviews,
    level: 1 + Math.floor(total / 100),
    streak,
    active,
  };
}
function profileSheet() {
  const r = rewardStats();
  const honors = [
    ["First step", r.goals, 1, "target"],
    ["On a roll", r.streak, 7, "fire"],
    ["Recall master", r.reviews, 25, "code"],
    ["Deep focus", r.focus, 120, "clock"],
    ["Scholar", r.learned, 10, "book"],
    ["Centurion", r.goals, 100, "star"],
  ];
  modal(
    "Your progress",
    () => `<div class="levelcard"><span>${icon("star")} Level ${r.level}</span><h2>${r.total} XP</h2>${bar(r.total % 100, 100)}<div>${100 - (r.total % 100)} XP to level ${r.level + 1}</div></div><div class="between"><h2>Milestones</h2>${tag(r.streak + " day streak", "peach")}</div>
 <div class="medals">${honors.map(([title, n, k, i]) => `<div class="card medal ${n >= k ? "unlocked" : ""}">${tile(i)}<b>${title}</b><small>${Math.min(n, k)} / ${k} ${{ fire: "days", target: "goal", star: "goals", code: "reviews", clock: "min", book: "lessons" }[i]}</small></div>`).join("")}</div>
 <h3>How you earn XP</h3><p>Finishing a goal earns 10 XP, a problem review earns 5 and a lesson earns 15. Each minute in a completed focus session adds 1 XP. Totals reflect your saved activity, including any edits.</p><p>Complete a daily task or habit, review a problem or finish a focus session to keep your streak going. You have until midnight to count today.</p>`,
  );
}
function dots(c, r) {
  const radius = 40,
    circ = Math.PI * 2 * radius;
  return `<svg class="dial" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40" fill="none" stroke="currentColor" opacity=".14" stroke-width="8"/><circle class="gauge" cx="46" cy="46" r="40" fill="none" stroke="currentColor" stroke-width="8" transform="rotate(-90 46 46)" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - Math.min(1, c / Math.max(r, 1)))}" stroke-linecap="round"/></svg>`;
}
function weekly() {
  let end = offset(today(), -chartWeek * 7),
    dates = Array.from({ length: 7 }, (_, i) => offset(end, i - 6));
  const rows = dates.map((d) => {
    let [a, b] = stats(d);
    return {
      d,
      a,
      b,
      v: [a, (db.logs[d] || []).length, (db.minutes || {})[d] || 0][metric],
    };
  });
  let top = Math.max(1, ...rows.map((t) => (metric === 0 ? t.b : t.v))),
    sum = rows.reduce((n, x) => n + x.v, 0);
  let units = ["done", "reviews", "min"][metric],
    x = rows[chartPick];
  let suffix = metric ? x.v + " " + units : x.a + " of " + x.b + " done";
  return `<section class="card history chart${metric}"><div class="between"><h2>Activity</h2><div class="chartmove">${sq(
    "left",
    () => {
      chartWeek++;
      render();
    },
    "Previous week",
  )}<b>${fmt(dates[0])} – ${fmt(end)}</b>${
    chartWeek
      ? sq(
          "right",
          () => {
            chartWeek--;
            render();
          },
          "Next week",
        )
      : '<button disabled class="square clear" aria-label="Next week">' +
        icon("right") +
        "</button>"
  }</div></div>
 <div class="betweentab">${["Goals", "Reviews", "Focus"]
   .map((t, i) =>
     button(
       t,
       () => {
         metric = i;
         render();
       },
       "seg " + (metric === i ? "sel" : ""),
     ),
   )
   .join("")}</div>
 <div class="columns">${rows
   .map(({ v, d, b }, i) =>
     button(
       `<div class="well"><span style="height:${((metric ? v : b) / top) * 100}%"></span><i style="height:${(v / top) * 100}%"></i></div><small>${fmt(d, { weekday: "short" })}</small>`,
       () => {
         chartPick = i;
         render();
       },
       "col " + (chartPick === i ? "chosen" : ""),
       fmt(d) + " · " + v + " " + units,
     ),
   )
   .join("")}</div>
 <div class="between graphfoot"><small>${sum} ${units} · 7 days</small>${button(
   E(fmt(x.d) + " · " + suffix) + icon("right"),
   () => {
     dayPick(x.d);
     window.scrollTo(0, 0);
   },
   "text",
 )}</div></section>`;
}
function heatGrid() {
  let start = offset(today(), -83),
    rows = [];
  for (let i = 0; i < 84; i++) {
    let d = offset(start, i),
      [a, b] = stats(d),
      r = (db.logs[d] || []).length,
      m = (db.minutes || {})[d] || 0;
    let v = Math.min(4, a || m || r ? Math.ceil((a + r + m / 15) / 2) : 0);
    rows.push(
      button(
        "",
        () => {
          closeSheet();
          dayPick(d);
        },
        "cell intensity" + v + (d === day ? " selected" : ""),
        fmt(d) + " · " + a + " complete, " + r + " reviews, " + m + " min",
      ),
    );
  }
  return `<section class="card"><div class="between"><h2>Last 12 weeks</h2>${tag("Activity", "purple")}</div><div class="heat">${rows.join("")}</div><div class="between"><small>${fmt(start)} – ${fmt(today())}</small><small>Tap a day to open it</small></div></section>`;
}
function completeEffect(who) {
  if (!reduce()) {
    const el = Array.from(document.querySelectorAll(".check.done")).find(
      (e) => e.getAttribute("aria-label") === "Toggle " + who.title,
    );
    if (el) el.classList.add("checkpop");
    let box = el ? el.getBoundingClientRect() : null;
    if (box) {
      let burst = document.createElement("span");
      burst.className = "burst";
      burst.style.left = box.left + box.width / 2 + "px";
      burst.style.top = box.top + box.height / 2 + "px";
      for (let i = 0; i < 16; i++) {
        let bit = document.createElement("i"),
          ang = (Math.PI * i) / 8,
          dist = 34 + 12 * (i % 3);
        bit.style.cssText = `--x:${dist * Math.cos(ang)}px;--y:${dist * Math.sin(ang)}px;--d:${ang}rad;background:${["#6d4cfb", "#ffc04a", "#25c99d", "#ff667e"][i % 4]}`;
        burst.appendChild(bit);
      }
      document.body.appendChild(burst);
      setTimeout(() => burst.remove(), 900);
    }
  }
}
let chosenTime = 25;
function secondsLeft() {
  let f = db.focusTimer;
  return f
    ? f.end
      ? Math.max(0, Math.ceil((f.end - Date.now()) / 1000))
      : f.left
    : chosenTime * 60;
}
const clockText = () =>
  pad(Math.floor(secondsLeft() / 60)) + ":" + pad(secondsLeft() % 60);
function timerPanel() {
  let f = db.focusTimer,
    active = f && f.end;
  modal(
    "Focus timer",
    () => `<div class="timerWrap"><div class="timeface">${dots(secondsLeft(), (f ? f.minutes : chosenTime) * 60)}<div><div class="eyebrow">${active ? "In focus" : f ? "Paused" : "Ready"}</div><b data-clock>${clockText()}</b></div></div></div>
 ${
   f
     ? ""
     : `<div class="actions durations">${[5, 15, 25, 50]
         .map((n) =>
           btn(
             n + " min",
             () => {
               chosenTime = n;
               timerPanel();
             },
             chosenTime === n ? "primary" : "",
           ),
         )
         .join("")}</div>`
 }
 <div class="actions durations">${btn(
   active ? "Pause" : f ? "Resume" : "Start session",
   () => {
     let left = secondsLeft();
     if (!left) return tickClock();
     db.focusTimer = active
       ? { minutes: f.minutes, left }
       : { minutes: f ? f.minutes : chosenTime, end: Date.now() + left * 1000 };
     save();
     render();
     timerPanel();
   },
   "primary",
   active ? "pause" : "play",
 )}
 ${
   f
     ? btn(
         "Reset",
         () => {
           delete db.focusTimer;
           save();
           render();
           timerPanel();
         },
         "",
         "sync",
       )
     : ""
 }</div>
 <small>Completed sessions count toward your daily minutes. Close this panel to keep studying. When Cadence is closed, the timer checks for completion the next time you open it.</small>`,
  );
}
function tickClock() {
  let f = db.focusTimer;
  if (f && f.end && Date.now() >= f.end) {
    let d = dstr(new Date(f.end)),
      inTimer = !!$(".timeface");
    db.minutes = db.minutes || {};
    db.minutes[d] = (db.minutes[d] || 0) + f.minutes;
    delete db.focusTimer;
    save();
    if (
      ["today", "calendar"].includes(page) &&
      ($("#layer").hidden || inTimer) &&
      !$("#reflection:focus")
    )
      render();
    if (inTimer) timerPanel();
    notice("Focus complete · +" + f.minutes + " XP");
  }
  document.querySelectorAll("[data-clock]").forEach((n) => {
    let t = clockText();
    if (n.textContent !== t) n.textContent = t;
  });
  const arcs = document.querySelectorAll(".timeface .gauge,.tinyclock .gauge");
  for (let arc of arcs)
    arc.setAttribute(
      "stroke-dashoffset",
      Math.PI *
        80 *
        (1 -
          secondsLeft() /
            ((db.focusTimer ? db.focusTimer.minutes : chosenTime) * 60)),
    );
}
function focusCard() {
  return button(
    `<div class="tinyclock">${dots(secondsLeft(), (db.focusTimer ? db.focusTimer.minutes : chosenTime) * 60)}${icon("clock")}</div><div class="grow"><div class="eyebrow">${db.focusTimer ? (db.focusTimer.end ? "Focusing" : "Paused") : "Focus timer"}</div><strong data-clock>${clockText()}</strong></div><span class="player">${icon(db.focusTimer && db.focusTimer.end ? "pause" : "play")}</span>`,
    timerPanel,
    "focusCard card",
    "Open focus timer",
  );
}
function homeDesk() {
  let r = rewardStats(),
    [a, b] = stats(day),
    due = queue(),
    left = b - a;
  let activeButton = due.length
    ? btn("Start review", () => review(due[0]), "frost", "play")
    : accounts.length
      ? btn("Explore CS", () => go("book"), "frost", "go")
      : btn("Link coding profile", addAccount, "frost", "plus");
  return (
    head(
      "Today",
      fmt(day, {
        weekday: innerWidth < 440 ? "short" : "long",
        month: innerWidth < 440 ? "short" : "long",
        day: "numeric",
      }),
      button(
        icon("fire") +
          "<b>" +
          r.streak +
          " day" +
          (r.streak === 1 ? "" : "s") +
          "</b>",
        profileSheet,
        "flame",
        "Activity streak",
      ) +
        sq("paint", personalize, "Appearance", "palbtn") +
        btn("Add task", () => taskForm("Day"), "primary", "plus"),
    ) +
    cloudUI.signInPanel() +
    rhythm.todayPanel() +
    `<div class="board">
 <div class="mission">${companion()}<div class="missiontext">
 ${button(icon("star") + " Level " + r.level + " <span>·</span> " + r.total + " XP", profileSheet, "xp", "Your progress")}
 <h2>${left ? (left === 1 ? "One goal left" : left + " goals left") : b ? "Day complete!" : "Plan your day"}</h2>
 <p>${due.length ? due.length + " problems ready for review." : accounts.length ? "You're all caught up on reviews." : "Connect a profile to sync your solves."}</p>
 <div class="xpbar">${bar(r.total % 100, 100)}<small>${100 - (r.total % 100)} XP to level ${r.level + 1}</small></div>
 ${activeButton}</div></div>
 ${weekly()}
 <div class="stack planblock"><div class="quick">${[
   ["code", "Problems", problems.length, "sea"],
   ["repo", "Repositories", repos.filter((x) => !x.star).length, "pearl"],
   ["notes", "Web notes", Object.keys(db.webNotes || {}).length, "iris"],
 ]
   .map(([i, t, value, c]) =>
     button(
       `<div class="between">${tile(i)}<b>${value}</b></div><div class="between">${t}${icon("link")}</div>`,
       () => go(i),
       "shortcut " + c,
     ),
   )
   .join("")}</div>
 <section class="card agenda"><div class="between"><h2>My day</h2><div class="line"><small>${a} / ${b} done</small>${sq("calendar", () => dayPick(today()), "Open planner", "soft")}</div></div>${bar(a, b)}
 ${["Day", "Habit"].map((k) => `<div class="between subrow"><h3>${plural[k]}</h3>${sq("plus", () => taskForm(k), "Add " + plural[k])}</div>${tasks(k, day).length ? taskRows(k) : button(icon("plus") + " Plan your first task", () => taskForm(k), "addgoal")}`).join("")}</section></div>
 <div class="stack readblock">${focusCard()}${recentVolume()}
 <section class="card courseboard"><div class="between"><h2>Study paths</h2>${link("Map", () => go("atlas"))}</div>${[
   ["book", "CS core", "mint"],
   ["system", "System design", "peach"],
   ["ai", "AI studio", "purple"],
   ...Object.entries(workshop.paths).map(([key,label], i) => [key,label,["mint","peach","purple"][i%3]]),
 ]
   .map(([i, t, c]) =>
     button(
       tile(i, c) + '<span class="grow">' + t + "</span>" + icon("right"),
       () => go(i),
       "row",
     ),
   )
   .join("")}</section></div></div>`
  );
}

const domains = [
  [
    "Operating systems",
    "OS",
    /\b(os|threads?|process|scheduling|deadlock|linux|mutex|virtual memory|kernel|operating systems?)\b/i,
    16,
    26,
    "#7bf4d4",
    "book",
  ],
  [
    "DBMS",
    "DBMS",
    /database|dbms|\bsql\b|mysql|postgres|mongodb|transaction|query|relational/i,
    48,
    17,
    "#ffbf7e",
    "repo",
  ],
  [
    "OOP",
    "OOP",
    /object.oriented|\boop|polymorph|inheritance|encapsulation|class design|java\b/i,
    14,
    67,
    "#8ccafa",
    "code",
  ],
  [
    "Networks",
    "Networks",
    /network|http|tcp|dns|websocket|routing|internet|\bip\b/i,
    78,
    26,
    "#fe91bc",
    "system",
  ],
  [
    "System design",
    "Design",
    /system.design|redis|load.balanc|distribut|microservice|architect|scalab|cach(e|ing)|sharding/i,
    52,
    48,
    "#c0abff",
    "system",
  ],
  [
    "GenAI",
    "GenAI",
    /generative|langchain|genai|language model|\b(llm|rag|gpt)\b|embedding|transformer/i,
    80,
    70,
    "#ffe38b",
    "ai",
  ],
  [
    "Agentic AI",
    "Agents",
    /agents?|langgraph|crewai|multi.agent|autogen/i,
    56,
    81,
    "#77e3ff",
    "notes",
  ],
  [
    "Algorithms",
    "DSA",
    /algorithm|binary search|leetcode|codeforces|\bdsa\b|dynamic programming|atcoder|codechef/i,
    32,
    54,
    "#aeeb8f",
    "code",
  ],
];
let subject = 4,
  mapOffset = 0,
  positions = {};
function topicHits(idx) {
  const [k, , rule] = domains[idx],
    links = [];
  const add = (ico, title, detail, fn) =>
    links.push({ ico, title, detail, fn });
  for (let n of Object.values(db.webNotes || {}))
    if (rule.test(n.title + " " + n.body))
      add("notes", n.title, "Web note", () => readNote(n));
  for (let b of volumes)
    if (rule.test(b.title))
      add("shelf", b.title, "Book · p. " + b.page, () => Device.readPDF(b.id));
  for (let r of repos)
    if (
      db.tracks[r.rid] === k ||
      rule.test(r.name + " " + (r.desc || "") + " " + (db.notes[r.rid] || ""))
    )
      add("repo", r.name, r.star ? "Starred" : "Repository", () =>
        r.files && !r.star ? readRepo(r) : organize(r),
      );
  for (let p of problems)
    if (
      idx === 7 ||
      rule.test(
        [p.title, p.tags, p.approach?.title, db.notes[p.id]?.intuition].join(
          " ",
        ),
      )
    )
      add("code", p.title, p.site, () => review(p));
  workshop.map(idx, add);
  return links;
}
function atlas() {
  if (domains.length === 8) {
    const extensions = {
      mern: ["MERN", /mern|react|express|nodejs|mongodb/i, "#86edd7"],
      devops: ["DevOps", /devops|kubernetes|docker|pipeline/i, "#f2ac8e"],
      analysis: ["Analysis", /analytics|tableau|power bi|pandas/i, "#8fbcfc"],
      product: ["Product", /product management|roadmap|prioritization/i, "#f8bbd4"],
    };
    for (const [key, title] of Object.entries(workshop.paths)) {
      const [name, match, color] = extensions[key];
      domains.push([title, name, match, 0, 0, color, key]);
    }
  }
  let all = domains.map((_, i) => topicHits(i)),
    rows = all[subject],
    k = domains[subject][0];
  const edges = [
    [0, 1],
    [0, 2],
    [0, 7],
    [0, 4],
    [1, 4],
    [1, 3],
    [1, 7],
    [3, 4],
    [2, 7],
    [4, 7],
    [4, 6],
    [4, 5],
    [5, 6],
    [6, 7],
  ];
  // A third column of connections needs room for labels on narrow screens.
  const layout = [[15,10],[50,12],[16,34],[83,10],[50,38],[84,36],
                  [85,60],[50,61],[15,59],[15,85],[48,84],[82,85]];
  const extraEdges = [[2,8],[4,8],[8,9],[7,10],[10,11],[6,11]];
  edges.push(...extraEdges.filter(([,target]) => target < domains.length));
  const pos = (i) => positions[i] || (domains.length > 8 ? layout[i] : domains[i].slice(3, 5));
  if (mapOffset >= rows.length) mapOffset = 0;
  const vis = rows.slice(mapOffset, mapOffset + 6);
  function pick(i) {
    subject = i;
    mapOffset = 0;
    render();
  }
  return (
    head(
      "Study map",
      "Select a topic to see connections. Drag a node to rearrange the map.",
      btn(
        "Reset view",
        () => {
          positions = {};
          render();
        },
        "",
        "sync",
      ),
    ) +
    `<div class="atlasGrid"><section class="card cosmos"><div id="constellation"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${edges.map(([i, j]) => `<line data-from="${i}" data-to="${j}" x1="${pos(i)[0]}" y1="${pos(i)[1]}" x2="${pos(j)[0]}" y2="${pos(j)[1]}" class="${[i, j].includes(subject) ? "lit" : ""}"/>`).join("")}</svg>
 ${domains.map(([, label, , , , c, i], idx) => `<div class="node ${idx === subject ? "active" : ""}" data-node="${idx}" style="left:${pos(idx)[0]}%;top:${pos(idx)[1]}%;--nc:${c}">${button(icon(i), () => pick(idx), "nodeBtn", domains[idx][0])}<span>${label}</span></div>`).join("")}</div>
 <small>Suggested links use titles, keywords and saved tracks.</small></section>
 <div class="card stack mapItems"><div><div class="eyebrow">${rows.length} linked items</div><h2>${k}</h2></div><div>${vis.map((x) => button(tile(x.ico, "purple") + `<div class="grow"><strong>${E(x.title)}</strong><small>${E(x.detail)}</small></div>` + icon("right"), x.fn, "row")).join("") || empty("Connect an account or import a related note.")}</div>
 <div class="between">${
   mapOffset
     ? btn(
         "Back",
         () => {
           mapOffset -= 6;
           render();
         },
         "",
         "left",
       )
     : ""
 }${
   rows.length > mapOffset + 6
     ? btn(
         "More",
         () => {
           mapOffset += 6;
           render();
         },
         "soft",
         "right",
       )
     : ""
 }</div>${btn("Find notes on this topic", () => research(k), "primary", "notes")}</div></div>`
  );
}
function moveNodes() {
  let graph = $("#constellation");
  if (!graph) return;
  for (let el of graph.querySelectorAll(".node")) {
    let start = null,
      drag = false,
      id = Number(el.dataset.node),
      b = el.querySelector("button");
    b.onpointerdown = (e) => {
      start = [e.clientX, e.clientY];
      drag = false;
      b.setPointerCapture(e.pointerId);
    };
    b.onpointermove = (e) => {
      if (
        !start ||
        (Math.hypot(start[0] - e.clientX, start[1] - e.clientY) < 5 && !drag)
      )
        return;
      drag = true;
      const r = graph.getBoundingClientRect();
      let x = Math.min(
          88,
          Math.max(12, (100 * (e.clientX - r.left)) / r.width),
        ),
        y = Math.min(86, Math.max(10, (100 * (e.clientY - r.top)) / r.height));
      positions[id] = [x, y];
      el.style.left = x + "%";
      el.style.top = y + "%";
      for (let line of graph.querySelectorAll("line")) {
        let point =
          +line.dataset.from === id
            ? "1"
            : +line.dataset.to === id
              ? "2"
              : null;
        if (point) {
          line.setAttribute("x" + point, x);
          line.setAttribute("y" + point, y);
        }
      }
    };
    b.onpointerup = b.onpointercancel = () => (start = null);
    b.onclick = (e) => {
      if (drag && e.detail) {
        e.stopPropagation();
        drag = false;
      }
    };
  }
}
function problemPulse() {
  const counts = sites
    .slice(0, 5)
    .map((k) => problems.filter((p) => p.site === k).length);
  const colors = ["#ffb44c", "#7094ff", "#a883fa", "#ff7a92", "#26b798"];
  let start = 0,
    ranges = [];
  const items = counts.map((n, i) => {
    let end = start + (n / (problems.length || 1)) * 100;
    ranges.push(colors[i] + " " + start + "% " + end + "%");
    start = end;
    return button(
      `<i style="background:${colors[i]}"></i>${sites[i]}<b>${n}</b>`,
      () => {
        filter = sites[i];
        pmax = 40;
        qtext = "";
        render();
      },
      "legend " + (filter === sites[i] ? "marked" : ""),
    );
  });
  let withCode = problems.filter((p) => p.approach).length;
  return `<div class="card breakdown"><div class="pie" style="background:${problems.length ? "conic-gradient(" + ranges.join(",") + ")" : "var(--soft)"}"><b>${problems.length}</b></div><div class="grow"><div class="between"><h3>Platform mix</h3><small>${withCode} analysed</small></div><div class="actions">${items.join("")}</div></div></div>`;
}
function loadGraph(input, cap, out, pct) {
  let bottleneck = Math.min(input, cap * 100),
    q = out + 0.01 < bottleneck;
  return `<div class="pipeline" style="--speed:${Math.max(0.4, 2.2 - input / 1000)}s"><span>${icon("move")}<small>Traffic</small></span><i class="${input > cap * 100 ? "blocked" : ""}"></i><span>${icon("system")}<small>${cap} server${cap === 1 ? "" : "s"}</small></span><i></i><span>${icon("clock")}<small>${pct}% hit</small></span><i class="${q ? "blocked" : ""}"></i><span>${icon("repo")}<small>Store</small></span></div>`;
}
function animatePage() {
  colorSet();
  document.body.dataset.page = page;
  if (screenBefore !== page) {
    if (!reduce())
      $("main").animate(
        [
          { opacity: 0.45, transform: "translateY(9px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 250, easing: "ease-out" },
      );
    screenBefore = page;
    const selected = $(".nav.on");
    if (selected)
      selected.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  if (page === "today") spinSetup();
  if (page === "atlas") moveNodes();
}
