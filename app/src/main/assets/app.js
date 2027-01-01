"use strict";
const $ = (s) => document.querySelector(s),
  val = (s) => $("#" + s).value.trim(),
  E = (x) =>
    String(x == null ? "" : x).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const icons = {
  practice:"M4 4H20V17H13L8 21V17H4ZM9 8L15 11L9 14Z",
  down: "M5 9L12 16L19 9",
  dsa:"M12 3L21 8L12 13L3 8ZM3 12L12 17L21 12M3 16L12 21L21 16",
  contests:"M6 3H18V8Q18 15 12 15Q6 15 6 8ZM6 5H2Q2 11 7 11M18 5H22Q22 11 17 11M12 15V21M7 21H17",
  brief:"M4 4H20V20H4ZM8 9H16M8 13H15M8 17H12",
  atlas:
    "M4 4h5v5H4ZM16 14h5v5h-5ZM3 17h4v4H3ZM9 7l8 8M6 9l-1 8M7 19l9-2M16 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M18 6v8M9 6l7-2",
  fire: "M13 2C14 9 6 9 8 14Q4 12 5 9C-1 18 8 23 13 22C23 21 23 10 17 7L16 11Q16 5 13 2Z",
  play: "M7 4L20 12L7 20Z",
  pause: "M8 5V19M16 5V19",
  paint:
    "M13 3C5 2 0 10 4 17Q8 23 14 21Q16 20 14 17Q12 14 16 14H19C24 14 22 4 13 3ZM7 11H7.2M10 7H10.2M15 7H15.2M18 10H18.2",

  shelf: "M3 4H7V21H3ZM10 3H14V21H10ZM16 6L19 5L23 20L20 21ZM3 16H7M10 8H14",
  notes:
    "M4 4H20Q22 4 22 6V16Q22 18 20 18H10L4 22V18Q2 18 2 16V6Q2 4 4 4M7 9H17M7 13H13",
  today: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  calendar:
    "M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M7 3V7M17 3V7M3 10H21M8 14H9M14 14H15M8 17H9",
  code: "M7 6L2 12L7 18M17 6L22 12L17 18M14 3L10 21",
  repo: "M6 4H20V20H6C2 20 2 15 6 15H20M4 17V6Q4 4 6 4M9 8H15",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  lld: "M3 3H11V11H3ZM13 13H21V21H13ZM11 7H17V13M7 11V17H13",
  system: "M8 3H16V9H8ZM12 9V13M5 16V13H19V16M2 16H8V21H2ZM16 16H22V21H16Z",
  ai: "M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2V8M16 5H22",
  mern: "M2 4H22V20H2ZM2 9H22M9 12L6 15L9 18M15 12L18 15L15 18",
  devops: "M12 12C7 2 2 6 2 12S7 22 12 12S22 2 22 12S17 22 12 12Z",
  analysis: "M3 3V21H22M7 17V12M13 17V6M19 17V9",
  product: "M5 21V3M5 4Q10 1 14 5Q17 8 21 4V14Q17 18 14 15Q10 11 5 14",
  account:
    "M12 3A4 4 0 1 0 12 11A4 4 0 1 0 12 3M4 21V19Q4 14 12 14Q20 14 20 19V21Z",
  plus: "M12 5V19M5 12H19",
  minus: "M5 12H19",
  check: "M4 12L9 17L20 6",
  x: "M5 5L19 19M19 5L5 19",
  left: "M15 5L8 12L15 19",
  right: "M9 5L16 12L9 19",
  go: "M4 12H20M13 5L20 12L13 19",
  link: "M6 18L18 6M7 6H18V17",
  sync: "M20 10A8 8 0 0 0 5 8M5 3V8H10M4 14A8 8 0 0 0 19 16M19 21V16H14",
  star: "M12 2L15 9L22 10L17 15L18 22L12 19L6 22L7 15L2 10L9 9Z",
  water:
    "M12 2C10 6 5 10 5 14A7 7 0 0 0 19 14C19 10 14 6 12 2ZM8 14Q8 17 11 18",
  move: "M2 12H7L10 4L14 20L17 12H22",
  target: "M12 3A9 9 0 1 0 12.1 3M12 8A4 4 0 1 0 12.1 8M12 12L21 3",
  edit: "M4 16L16 4L20 8L8 20L3 21ZM14 6L18 10",
  clock: "M12 3A9 9 0 1 0 12.1 3M12 7V12L16 14",
  search: "M10 3A7 7 0 1 0 10.1 3M15 15L21 21",
};
const icon = (k) =>
  `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
let actions = [],
  sheetActions = [],
  inSheet = false;
function bind(fn) {
  let list = inSheet ? sheetActions : actions;
  return (inSheet ? "s" : "a") + (list.push(fn) - 1);
}
function button(html, fn, cls = "", name = "") {
  return `<button class="${cls}" data-act="${bind(fn)}" ${name ? 'aria-label="' + E(name) + '" title="' + E(name) + '"' : ""}>${html}</button>`;
}
const btn = (s, f, c = "", i = "") =>
    button((i ? icon(i) : "") + E(s), f, "btn " + c),
  sq = (i, f, n, c = "clear") => button(icon(i), f, "square " + c, n),
  link = (s, f) => button(E(s), f, "text"),
  tile = (i, c = "mint") => `<span class="tile ${c}">${icon(i)}</span>`,
  tag = (s, c = "") => `<span class="badge ${c}">${E(s)}</span>`;
document.addEventListener("click", (e) => {
  let el = e.target.closest("[data-act]");
  if (el) {
    let id = el.dataset.act;
    (id[0] == "s" ? sheetActions : actions)[+id.slice(1)]();
  } else if (e.target.id === "layer") closeSheet();
});
let timer;
function notice(s) {
  $("#toast").textContent = s;
  $("#toast").className = "show";
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").className = ""), 3200);
}
function modal(title, body) {
  sheetActions = [];
  inSheet = true;
  try {
    $("#layer").innerHTML =
      `<section class="sheet" role="dialog" aria-modal="true"><div class="between"><h2>${E(title)}</h2>${sq("x", closeSheet, "Close")}</div><div class="stack">${body()}</div></section>`;
    $("#layer").hidden = false;
    document.body.style.overflow = "hidden";
  } finally {
    inSheet = false;
  }
}
function closeSheet() {
  $("#layer").hidden = true;
  $("#layer").innerHTML = "";
  document.body.style.overflow = "";
  sheetActions = [];
}
function ask(title, text, yes, fn) {
  modal(
    title,
    () =>
      `<p>${E(text)}</p><div class="actions">${btn("Cancel", closeSheet)}${btn(yes, fn, "primary")}</div>`,
  );
}
const dstr = (d) =>
    [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-"),
  pad = (n) => String(n).padStart(2, "0"),
  today = () => dstr(new Date()),
  date = (s) => new Date(s + "T12:00:00"),
  offset = (s, n) => {
    let d = date(s);
    d.setDate(d.getDate() + n);
    return dstr(d);
  },
  fmt = (s, opts) =>
    date(s).toLocaleDateString(
      "en-US",
      opts || { month: "short", day: "numeric" },
    ),
  uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const empty = (s) => `<div class="empty">${E(s)}</div>`,
  bar = (a, b) =>
    `<div class="track"><span style="width:${Math.min(100, (100 * a) / (b || 1))}%"></span></div>`,
  head = (title, sub, tools = "") =>
    `<div class="head"><div><h1>${E(title)}</h1><p>${E(sub)}</p></div><div class="actions">${tools}</div></div>`,
  field = (name, id, v = "", type = "text", extra = "") =>
    `<label>${E(name)}<input id="${id}" type="${type}" value="${E(v)}" ${extra}></label>`,
  area = (name, id, v = "", cls = "") =>
    `<label>${E(name)}<textarea class="${cls}" id="${id}">${E(v)}</textarea></label>`,
  select = (name, id, items, v) =>
    `<label>${E(name)}<select id="${id}">${items.map((x) => `<option ${x == v ? "selected" : ""}>${E(x)}</option>`).join("")}</select></label>`;
const nav = {
  today: "Today",
  calendar: "Planner",
  practice: "Practice",
  brief: "Morning brief",
  dsa: "DSA sheet",
  contests: "Contests",
  code: "Problems",
  repo: "Repositories",
  shelf: "Bookshelf",
  notes: "Web notes",
  atlas: "Study map",
  book: "CS core",
  system: "System design",
  lld: "Low-level design",
  ai: "AI studio",
  ...workshop.paths,
  account: "Accounts",
};
let page = "today",
  day = today(),
  period = "Day",
  db = JSON.parse(Device.load()),
  accounts = [],
  repos = [],
  problems = [],
  rev = 0,
  progress = {},
  lastDay = today();
const fresh = () => ({
  version: 1,
  tasks: [],
  checks: {},
  notes: {},
  reviews: {},
  logs: {},
  manual: {},
  learn: {},
  tracks: {},
  saved: {},
  ai: {},
  journal: {},
});
if (db === null) throw Error("Unreadable journal");
if (!db.version) {
  db = fresh();
  for (let title of ["Drink water", "Exercise"])
    db.tasks.push({
      id: "default-" + title.toLowerCase().replace(/ /g, "-"),
      title,
      start: today(),
      period: "Habit",
      target: 1,
    });
  save();
}
function save() {
  if (!Device.save(JSON.stringify(db))) {
    notice("Could not save. Export your data and check storage.");
    return false;
  }
  cloudUI.queue();
  return true;
}
function commit() {
  save();
  closeSheet();
  render();
}
function go(p) {
  page = p;
  closeSheet();
  if (page === "today" || page === "brief") day = today();
  render();
  window.scrollTo(0, 0);
}
function backApp() {
  if (!$("#layer").hidden) {
    closeSheet();
    return true;
  }
  if (workshop.has(page) && workshop.back()) return true;
  if (page !== "today") {
    go("today");
    return true;
  }
  return false;
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") backApp();
});
function render() {
  actions = [];
  $("aside").innerHTML =
    `<div class="brand"><svg viewBox="0 0 40 40"><rect width="40" height="40" rx="13" fill="currentColor"/><path d="M4 21L12 29L32 7M22 29L36 14M4 11L11 4" fill="none" transform="translate(4,5) scale(.8)" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/></svg><span>Cadence</span></div>` +
    Object.keys(nav)
      .map(
        (k, i) =>
          (k === "dsa"
            ? '<div class="caption">Library</div>'
            : k === "atlas"
              ? '<div class="caption">Learn</div>'
              : k === "account"
                ? '<div class="grow"></div>'
                : "") +
          button(
            icon(k) + "<span>" + nav[k] + "</span>",
            () => go(k),
            "nav " + (page === k ? "on" : ""),
            nav[k],
          ),
      )
      .join("");
  $("main").innerHTML = {
    today: homeDesk,
    practice: interviewStudio.view,
    dsa: rhythm.sheet,
    contests: rhythm.contests,
    brief: rhythm.brief,
    atlas: atlas,
    shelf: bookshelf,
    notes: notebook,
    calendar: planner,
    code: coding,
    repo: repository,
    book: workshop.view,
    lld: workshop.view,
    system: workshop.view,
    ai: workshop.view,
    ...Object.fromEntries(Object.keys(workshop.paths).map(k => [k, workshop.view])),
    account: connections,
  }[page]();
  rhythm.mount();
  interviewStudio.mount();
  if (page === "shelf") shelfRows();
  if (page === "notes") noteRows();
  if (page === "code") problemRows();
  if (workshop.has(page)) workshop.mount();
  if (page === "account") paintStatus();
  animatePage();
}
const bucket = (t, d) =>
  t.period === "Year"
    ? d.slice(0, 4)
    : t.period === "Month"
      ? d.slice(0, 7)
      : d;
const tasks = (period, d) =>
  db.tasks.filter(
    (t) =>
      t.period === period &&
      (period === "Habit"
        ? t.start <= d && (!t.end || d < t.end)
        : bucket(t, t.start) === bucket(t, d)),
  );
const keyFor = (t, d) => t.id + "|" + bucket(t, d),
  checked = (t, d) => db.checks[keyFor(t, d)] || 0,
  done = (t, d) => checked(t, d) >= t.target;
function stats(d) {
  let a = tasks("Day", d).concat(tasks("Habit", d));
  return [a.filter((t) => done(t, d)).length, a.length];
}
function update(t, delta) {
  let k = keyFor(t, day),
    wasDone = done(t, day),
    before = rewardStats();
  db.checks[k] = Math.max(0, Math.min(t.target, checked(t, day) + delta));
  save();
  render();
  if (!wasDone && done(t, day)) {
    let after = rewardStats();
    completeEffect(t);
    if (after.total > before.total)
      notice(
        after.level > before.level
          ? "Level " + after.level + " unlocked!"
          : "Goal complete  ·  +10 XP",
      );
  }
}
function taskRows(p) {
  let a = tasks(p, day).sort((x, y) =>
    (x.time || "99:99").localeCompare(y.time || "99:99"),
  );
  return (
    a
      .map((t) => {
        let n = checked(t, day),
          ok = done(t, day),
          many = t.target > 1;
        return `<div class="row">${button(ok ? icon("check") : "", () => update(t, ok ? -n : t.target - n), "check " + (ok ? "done" : ""), "Toggle " + t.title)}
 ${button(`<span class="taskname">${p === "Habit" ? tile(/water|drink/i.test(t.title) ? "water" : /exercise|gym|walk|run/i.test(t.title) ? "move" : "target", /water|drink/i.test(t.title) ? "sky" : "peach") : ""}<span><strong class="${ok ? "strike" : ""}">${E(t.title)}</strong>${t.time ? '<small class="when">' + icon("clock") + E(t.time) + "</small>" : ""}</span></span>${many ? bar(n, t.target) : ""}`, () => taskForm(p, t), "grow", "Edit " + t.title)}
 ${many ? `<div class="actions">${sq("minus", () => update(t, -1), "Decrease")}<b>${n}/${t.target}</b>${sq("plus", () => update(t, 1), "Increase", "soft")}</div>` : sq("edit", () => taskForm(p, t), "Edit " + t.title)}</div>`;
      })
      .join("") ||
    empty(
      p === "Day"
        ? "No tasks planned. Add one for this day."
        : "Add a goal to start tracking progress.",
    )
  );
}
const plural = {
  Day: "Tasks",
  Habit: "Daily habits",
  Month: "Monthly goals",
  Year: "Yearly goals",
};
function taskCard(p) {
  return `<div class="card"><div class="between"><h2>${plural[p]}</h2>${sq("plus", () => taskForm(p), "Add " + plural[p], "soft")}</div>${taskRows(p)}</div>`;
}
function taskForm(p, t) {
  modal(
    t ? "Edit goal" : "New goal",
    () => `${field("What do you want to do?", "taskTitle", t ? t.title : "", "text", 'maxlength="160" placeholder="e.g. Revise binary search"')}
 ${select("Track as", "taskKind", ["Day", "Habit", "Month", "Year"], p)}
 ${field("Date or first day", "taskDate", t ? t.start : day, "date")}
 <div id="timeWrap">${field("Scheduled time (optional)", "taskTime", t?.time || "", "time")}<small>Daily tasks and habits appear in time order.</small></div>
 ${field("Target count", "taskNum", t ? t.target : 1, "number", 'min="1" max="99999"')}
 <small>Use 1 for a checkbox. A habit resets each day. Monthly and yearly counts carry across their period.</small>
 ${btn(
   t ? "Save changes" : "Add goal",
   () => {
     let title = val("taskTitle"),
       start = val("taskDate"),
       k = val("taskKind"),
       target = Number(val("taskNum"));
     if (
       !title ||
       !start ||
       target < 1 ||
       target > 99999 ||
       !Number.isInteger(target)
     )
       return notice("Enter a title, valid date and whole target.");
     let a = {
       title,
       start,
       period: k,
       target,
       time: ["Day", "Habit"].includes(k) ? val("taskTime") : "",
     };
     if (t) Object.assign(t, a);
     else db.tasks.push({ ...a, id: uid() });
     if (k !== "Habit" || start > day) day = start;
     period = k === "Habit" ? "Day" : k;
     if (k === "Month" || k === "Year" || day !== today()) page = "calendar";
     commit();
   },
   "primary",
 )}
 ${
   t && p === "Habit"
     ? btn("Stop repeating from " + fmt(day), () => {
         t.end = day;
         commit();
       })
     : ""
 }
 ${
   t
     ? btn(
         "Delete goal",
         () =>
           ask(
             "Delete this goal?",
             "This removes its progress for all dates.",
             "Delete",
             () => {
               db.tasks = db.tasks.filter((x) => x.id !== t.id);
               for (let k in db.checks)
                 if (k.startsWith(t.id + "|")) delete db.checks[k];
               commit();
             },
           ),
         "danger",
       )
     : ""
 }`,
  );
  const showTime = () =>
    ($("#timeWrap").hidden = !["Day", "Habit"].includes(val("taskKind")));
  $("#taskKind").onchange = showTime;
  showTime();
}
function summary(d) {
  let [a, b] = stats(d),
    percent = b ? Math.round((a * 100) / b) : 0;
  return `<div class="between"><div><div class="eyebrow">Daily progress</div><div class="stat">${a} of ${b}</div><small>Tasks and habits complete</small></div><div class="ring" style="background:conic-gradient(#7254ee ${percent}%,#eff3eb 0)"><b>${percent}%</b></div></div>`;
}
function dayPick(d) {
  day = d;
  period = "Day";
  page = "calendar";
  render();
}
function planner() {
  let first = day.slice(0, 8) + "01",
    start = (date(first).getDay() + 6) % 7,
    last = new Date(
      date(first).getFullYear(),
      date(first).getMonth() + 1,
      0,
    ).getDate();
  function jump(n) {
    let d = date(first);
    d.setMonth(d.getMonth() + n);
    day = dstr(d);
    render();
  }
  let idx = Array.from({ length: last }, (_, i) => offset(first, i)),
    ms = idx.map(stats),
    complete = ms.filter(([a, b]) => b && a === b).length;
  return (
    head(
      "Planner",
      "Your tasks, habits and goals by date.",
      btn("Today", () => dayPick(today()), "", "today") +
        btn("Add goal", () => taskForm(period), "primary", "plus"),
    ) +
    `<div class="grid"><div class="stack"><div class="card"><div class="between">${sq("left", () => jump(-1), "Previous month")}<h2>${fmt(day, { month: "long", year: "numeric" })}</h2>${sq("right", () => jump(1), "Next month")}</div>
 <div class="calendar">${["M", "T", "W", "T", "F", "S", "S"].map((s) => "<div>" + s + "</div>").join("")}${"<div></div>".repeat(start)}${idx
   .map((d, i) => {
     let [a, b] = ms[i];
     return button(
       i + 1 + (a || db.logs[d] ? "<i></i>" : ""),
       () => dayPick(d),
       "day " +
         (d === day ? "selected " : "") +
         (d === today() ? "current " : "") +
         (a === b && b ? "complete" : ""),
       d,
     );
   })
   .join(
     "",
   )}</div><div class="space"></div><small>${complete} complete days this month · Green marks a fully completed day.</small></div>
 <div class="card">${summary(day)}<div class="space"></div><div class="between"><b>Study activity</b>${tag((db.logs[day] || []).length + " reviews", "mint")}</div>${(db.logs[day] || []).map((x) => `<small>${E(x)}</small>`).join("")}<small>${(db.minutes || {})[day] || 0} minutes of focus</small></div>${heatGrid()}</div>
 <div class="stack"><div class="between"><h2>${fmt(day, { weekday: "short", month: "short", day: "numeric" })}</h2><input style="width:155px" id="dateJump" type="date" value="${day}"></div>
 <div class="actions">${["Day", "Month", "Year"]
   .map((p) =>
     button(
       p,
       () => {
         period = p;
         render();
       },
       "pill " + (p === period ? "on" : ""),
     ),
   )
   .join("")}</div>
 ${taskCard(period)}${period === "Day" ? taskCard("Habit") : ""}
 <div class="card"><h3>Daily reflection</h3><div class="space"></div>${area("What worked? What needs attention?", "reflection", db.journal[day] || "")}${link(
   "Save reflection",
   () => {
     db.journal[day] = val("reflection");
     if (save()) notice("Reflection saved");
   },
 )}</div></div></div>`
  );
}
document.addEventListener("change", (e) => {
  if (e.target.id === "dateJump" && e.target.value) dayPick(e.target.value);
});
colorSet();
tickClock();
setInterval(tickClock, 750);
getVolumes();
pull();
render();
setInterval(pull, 1800);
cloudUI.start();
rhythm.start();
