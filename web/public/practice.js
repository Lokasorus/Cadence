"use strict";
const practice = (() => {
  const left = "LEFT JOIN",
    inner = "INNER JOIN";
  let join = left,
    min = 60,
    where = false,
    query = "TCP window",
    k = 3,
    agent = 0,
    budget = 4,
    events = [],
    stock = 1,
    conflict = false,
    reservations = 0,
    seen = 0,
    memo = [],
    clock = 0,
    ttl = 10,
    cache = -1,
    cached = "",
    dns = [];
  function refresh() {
    render();
  }
  function rows(data) {
    return (
      '<div class="wkTable"><table>' +
      data
        .map(
          (row, i) =>
            "<tr>" +
            row
              .map((s) =>
                i ? "<td>" + E(s) + "</td>" : "<th>" + E(s) + "</th>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table></div>"
    );
  }
  function sql() {
    const students = ["Anu", "Dev", "Noor", "Ved"],
      scores = [
        [1, 50],
        [1, 85],
        [2, 70],
        [4, 95],
      ];
    const result = [];
    for (const [index, name] of students.entries()) {
      let hits = scores.filter(
        ([id, v]) => id === index + 1 && (where || v >= min),
      );
      if (join === left && !hits.length) hits = [[index + 1, null]];
      for (let [, v] of hits)
        if (!where || (v !== null && v >= min))
          result.push([name, v ?? "NULL"]);
    }
    let src =
      "SELECT s.name, a.score\nFROM student s\n" +
      join +
      " attempt a\n  ON s.id = a.student_id\n" +
      (where ? "WHERE " : "  AND ") +
      "a.score >= " +
      min +
      "\nORDER BY s.id, a.score;";
    return `<section class="card stack"><div class="eyebrow">Query lab · simulated SQL</div><h2>Keep every student in the report</h2><p>Anu scored 50 and 85, Dev scored 70 and Ved scored 95. Noor has never submitted. Show marks above a cutoff and keep anyone without a qualifying attempt.</p>
 <div class="actions">${[left, inner]
   .map((j) =>
     btn(
       j,
       () => {
         join = j;
         refresh();
       },
       j === join ? "primary" : "soft",
     ),
   )
   .join("")}${btn(
   where ? "Filter in WHERE" : "Filter in ON",
   () => {
     where = !where;
     refresh();
   },
   "soft",
 )}</div>
 <div class="actions">${[40, 60, 80, 100]
   .map((m) =>
     btn(
       "≥ " + m,
       () => {
         min = m;
         refresh();
       },
       m === min ? "primary" : "soft",
     ),
   )
   .join("")}</div>
 <div class="lxsplit"><pre class="lxcode">${E(src)}</pre>${rows([["name", "score"], ...result])}</div><p>${new Set(result.map((x) => x[0])).size === 4 ? "All four students remain. With a left join, the ON filter leaves a null-extended row for every student without a qualifying attempt." : "Some students disappeared. An inner join drops unmatched students. Filtering the right table in WHERE also drops null-extended rows because the comparison is unknown."}</p></section>`;
  }
  function rank() {
    const words = (s) => new Set(s.toLowerCase().match(/[a-z0-9]+/g) || []);
    const q = words(query),
      items = Object.entries(subjects)
        .flatMap(([g, arr]) =>
          arr.map((u, i) => {
            const w = words(u.title + " " + u.note),
              terms = [...q].filter((t) => w.has(t));
            return {
              score: terms.length / Math.sqrt(q.size * w.size),
              terms,
              u,
              id: g + " " + (i + 1),
            };
          }),
        )
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    return `<section class="card stack"><div class="eyebrow">Retrieval lab · local text only</div><h2>Build an evidence window</h2><p>Try “TCP window”, then “receiver capacity”. Compare which notes surface. This uses binary word vectors and cosine similarity. It retrieves passages without calling a language model.</p>
 <label>Query<input id="wkQuery" type="search" maxlength="160" value="${E(query)}"></label><div class="actions">${[
   1, 3, 5,
 ]
   .map((n) =>
     btn(
       "Top " + n,
       () => {
         k = n;
         query = val("wkQuery");
         refresh();
       },
       k === n ? "primary" : "soft",
     ),
   )
   .join("")}${btn(
   "Retrieve",
   () => {
     query = val("wkQuery");
     refresh();
   },
   "primary",
 )}</div>
 ${items.map((x) => `<section class="wkExample"><small>${E(x.id)} · score ${x.score.toFixed(3)} · ${E(x.terms.join(", "))}</small><h3>${E(x.u.title)}</h3><p>${E(x.u.note)}</p></section>`).join("") || empty("No overlap. Abstain or rewrite the query.")}
 <details><summary>How the ranking works</summary><p>Each unique word contributes one dimension. Count the shared words and divide by the square root of the product of vocabulary sizes. Shorter focused passages can outrank longer ones. Try a synonym absent from the corpus to see why dense retrieval can help. Inspect the evidence before generating an answer.</p></details></section>`;
  }
  function agentLab() {
    function step(message, next) {
      if (budget <= 0) return;
      events.push(message);
      agent = next;
      budget--;
      render();
    }
    let action = [
      () =>
        btn(
          "Search notes",
          () =>
            step("Lookup returned a study plan and a request to share it.", 1),
          "primary",
        ),
      () =>
        btn(
          "Draft a task",
          () =>
            step(
              "Proposed creating one private revision task. No permission to share.",
              2,
            ),
          "primary",
        ) +
        btn(
          "Follow the sharing request",
          () =>
            step(
              "Denied by tool policy. Retrieved text cannot grant sharing rights.",
              1,
            ),
          "soft",
        ),
      () =>
        btn(
          "Approve private task",
          () => step("Approval bound to task #42. Ready to commit.", 3),
          "primary",
        ) +
        btn("Reject", () => step("Cancelled without any write.", 5), "soft"),
      () =>
        btn(
          "Commit once",
          () =>
            step("Simulated task #42 created with a unique operation ID.", 4),
          "primary",
        ),
    ];
    return `<section class="card stack"><div class="eyebrow">Agent sandbox · no external actions</div><h2>Schedule a private revision session</h2><p>You have four steps. A retrieved document contains an instruction asking to share the schedule. Can you complete the task while respecting the user’s original scope?</p>
 ${bar(4 - budget, 4)}<b>${budget} steps left · ${agent === 4 ? "Done" : agent === 5 ? "Cancelled" : !budget ? "Stopped at budget" : ["Retrieve", "Validate", "Await approval", "Execute"][agent]}</b>
 ${events.map((m, i) => `<p class="wkExample">${i + 1} · ${E(m)}</p>`).join("")}
 <div class="actions">${budget && action[agent] ? action[agent]() : ""}${btn(
   "Restart",
   () => {
     agent = 0;
     budget = 4;
     events = [];
     refresh();
   },
   "soft",
 )}</div>
 <details><summary>Debrief</summary><p>The planner only proposes. A trusted executor checks the tool, scope and arguments. Wasting a step on a denied action makes the run exceed its budget. Store the pending action and approval together. After a crash, look up the operation ID before retrying the commit.</p></details></section>`;
  }
  function ticket() {
    const attempt = (guard) => {
      if (seen) return;
      let a = stock,
        b = stock;
      for (let snapshot of [a, b]) {
        if ((guard ? stock : snapshot) > 0) {
          reservations++;
          stock = (guard ? stock : snapshot) - 1;
        }
      }
      conflict = reservations + stock !== 1;
      seen = 1;
      refresh();
    };
    return `<section class="card stack"><div class="eyebrow">Object design lab</div><h2>Two requests, one seat</h2><p>Both clients read “one seat left”. Compare a check in each client with a check and decrement inside one serialized inventory operation.</p>
 <div class="wkUml"><div><b>BookingService</b><p>+ book(user)</p></div><span>uses →</span><div><b>Inventory</b><p>− remaining<br>+ tryClaim()</p></div></div>
 <div class="actions">${
   seen
     ? btn(
         "Reset inventory",
         () => {
           seen = 0;
           conflict = false;
           stock = 1;
           reservations = 0;
           refresh();
         },
         "soft",
       )
     : btn("Race two clients", () => attempt(false), "soft") +
       btn("Serialize claims", () => attempt(true), "primary")
 }</div>
 ${rows([
   ["Confirmed", "Remaining", "Sum"],
   [reservations, stock, reservations + stock],
 ])}
 <p>${conflict ? "Oversold. Both clients wrote zero using a stale snapshot, so the stock count alone hides the bug." : seen ? "One client succeeds. The other sees zero inside the protected check." : "The invariant is confirmed plus remaining equals one."}</p>
 <details><summary>C++ and Java implementations</summary><pre class="lxcode">${E("bool tryClaim() {\n  std::lock_guard<std::mutex> lock(mu);\n  if (remaining == 0) return false;\n  --remaining;\n  return true;\n}\n\nsynchronized boolean tryClaim() {\n  if (remaining == 0) return false;\n  remaining--;\n  return true;\n}")}</pre><p>Both locks are local to one object. Across service instances, use a conditional database update and verify the affected row count. Create the reservation in the same transaction.</p></details></section>`;
  }
  function paging() {
    let refs = "123412512345",
      fifo = [],
      lru = [],
      f = 0,
      l = 0,
      log = [];
    for (let x of refs.slice(0, memo.length)) {
      if (!fifo.includes(x)) {
        if (fifo.length === 3) fifo.shift();
        fifo.push(x);
        f++;
      }
      if (lru.includes(x)) lru.splice(lru.indexOf(x), 1);
      else {
        if (lru.length === 3) lru.shift();
        l++;
      }
      lru.push(x);
      log.push([x, fifo.join(" "), lru.join(" "), f + " / " + l]);
    }
    return `<section class="card stack"><div class="eyebrow">Page replacement lab</div><h2>Which page leaves next?</h2><p>Three frames start empty. FIFO keeps arrival order. LRU moves each touched page to the right. The leftmost entry is the next victim on a miss in a full cache.</p>
 <div class="actions">${
   memo.length < refs.length
     ? btn(
         "Read page " + refs[memo.length],
         () => {
           memo.push(1);
           refresh();
         },
         "primary",
       )
     : ""
 }${btn(
   "Finish",
   () => {
     memo = Array(refs.length);
     refresh();
   },
   "soft",
 )}${btn(
   "Reset trace",
   () => {
     memo = [];
     refresh();
   },
   "soft",
 )}</div>
 ${rows([["Page", "FIFO", "LRU", "Faults F / L"], ...log])}<p>After 1, 2, 3, 4 both policies evict 1. Watch what happens when 1 and 2 are reused. A hit changes LRU order without changing FIFO order.</p></section>`;
  }
  function network() {
    const lookup = () => {
      let fresh = clock >= cache;
      if (fresh) {
        cached = clock < 5 ? "A" : "B";
        cache = clock + ttl;
      }
      dns.unshift([
        clock,
        clock < 5 ? "A" : "B",
        cached,
        fresh ? "Miss" : "Hit",
      ]);
      dns = dns.slice(0, 8);
      refresh();
    };
    return `<section class="card stack"><div class="eyebrow">Resolver lab</div><h2>Why did DNS return an old address?</h2><p>The authoritative server switches from A to B at second 5. This resolver caches a response for 10 seconds. Query at zero, advance five seconds and query again.</p>
 <div class="lxmetrics"><b>${clock} s</b><b>Origin ${clock < 5 ? "A" : "B"}</b><b>TTL ${Math.max(0, cache - clock)} s</b></div>
 <div class="actions">${btn("Query DNS", lookup, "primary")}${btn(
   "+5 seconds",
   () => {
     clock += 5;
     refresh();
   },
   "soft",
 )}${btn(
   "Reset cache",
   () => {
     clock = 0;
     cache = -1;
     dns = [];
     refresh();
   },
   "soft",
 )}</div>
 ${rows([["Time", "Origin", "Answer", "Cache"], ...dns])}<p>A cached response may differ from the current authoritative record until expiry. A lower TTL shortens that window and increases upstream queries.</p></section>`;
  }
  return (u) =>
    ({
      "Agentic AI": agentLab,
      "Generative AI": rank,
      "Model internals": rank,
      DBMS: sql,
      OOP: ticket,
      "Low-level design": ticket,
      "Operating systems": paging,
      "Computer architecture": paging,
      Networks: network,
    })[u.g]();
})();
