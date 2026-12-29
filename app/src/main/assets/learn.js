"use strict";
const lessons = {
  "Operating systems": [
    [
      "Processes and threads",
      "Which pieces of a process do its threads share?",
      "A process owns a virtual address space and resources such as open files. Threads in it share the heap but each keeps registers, a program counter and a stack. A second thread is cheaper than a new address space for many tasks, but a shared counter now needs coordination.",
      "Two workers both read 9, increment and store 10. Protect the read-modify-write step with a lock or use an atomic increment.",
    ],
    [
      "CPU scheduling",
      "Why can a shorter time slice hurt throughput?",
      "Round robin gives each ready task a turn. More frequent switches improve responsiveness until the cost of saving state and losing cache locality becomes significant. Waiting time excludes time executing and blocking for I/O.",
      "With 4 ms useful work and 1 ms switching, useful time is 80%. Raising useful work to 9 ms makes it 90% but increases waiting between turns.",
    ],
    [
      "Deadlock",
      "Can a deadlock be prevented by changing acquisition order?",
      "A deadlock requires mutual exclusion, holding a resource while waiting, no forced preemption and a circular wait. A global lock order breaks the cycle. Starvation can still occur if the same worker always loses.",
      "When transferring between accounts, lock the smaller account ID first on both paths. Opposite transfers then request locks in the same order.",
    ],
    [
      "Virtual memory",
      "Does every TLB miss trigger disk I/O?",
      "A TLB miss requires finding the translation, often through a page-table walk. A valid resident page needs no disk access. A page fault may load data, allocate a fresh zeroed page, or signal an invalid access.",
      "A 4 KiB page has a 12-bit offset. Changing pages changes the translation while leaving those offset bits intact.",
    ],
    [
      "Producer and consumer",
      "Why wait on a condition in a loop?",
      "A condition variable lets a worker release its lock while sleeping. It reacquires the lock before returning. Another consumer may have removed the item or a wake-up may occur without useful work.",
      "Check queue.empty() in a while loop under the mutex. Remove one item only after the predicate becomes true.",
    ],
  ],
  DBMS: [
    [
      "Indexes and selectivity",
      "When might a database prefer a table scan?",
      "A B-tree narrows a lookup to a key range. Retrieving many scattered table rows may cost more than reading pages sequentially. Selectivity, index coverage and statistics affect the plan.",
      "For an index on (doctor_id, start_time), equality on doctor_id and a time range describe one contiguous interval. A time-only filter usually loses that benefit.",
    ],
    [
      "Transactions and bookings",
      "How do you enforce one active booking per slot?",
      "Checking availability and later inserting leaves a race. Put the uniqueness invariant in the database and handle a duplicate as a conflict. A transaction groups related updates. The exact lock behavior depends on the engine and isolation level.",
      "Model a slot using doctor ID and start time. Use a unique constraint for occupied slots, then try simultaneous inserts. Exactly one should commit.",
    ],
    [
      "Isolation anomalies",
      "Why can two individually valid decisions violate a rule?",
      "With snapshot isolation, transactions can read the same old state and update different rows. This is write skew. Serializable isolation can reject one of the updates. Applications must be prepared to retry.",
      "Two doctors each see the other on call and both leave. Check a shared guard row under lock, or enforce serializable execution.",
    ],
    [
      "Joins and nulls",
      "How can WHERE undo a LEFT JOIN?",
      "The outer join keeps unmatched left rows with null right fields. A right-side equality in WHERE rejects those nulls. A predicate in ON instead controls matching.",
      "To count paid visits for every doctor, join with payment status in ON and count the non-null visit ID. COUNT(*) would count the unmatched placeholder.",
    ],
    [
      "Normalization",
      "Why separate a department name from an employee row?",
      "A functional dependency means one attribute set determines another. If employee ID determines department ID and department ID determines department name, repeating that name creates update anomalies.",
      "Create Employee(employee_id, department_id) and Department(department_id, name). Reconstruct the name with a join on the department key.",
    ],
  ],
  OOP: [
    [
      "Encapsulation",
      "What should a booking object prevent?",
      "Encapsulation puts invariants behind operations. Private fields help only when methods preserve the rules. A caller should not be able to create impossible combinations by assigning fields independently.",
      "Expose confirm() and cancel() on a booking. Reject confirmation after cancellation and test every allowed state transition.",
    ],
    [
      "Polymorphism",
      "Which implementation runs through a C++ base reference?",
      "An overridden virtual function dispatches using the dynamic object type. Overload selection happens at compile time using visible signatures and static types. Mark overriding methods override to catch mismatches.",
      "A Shape reference bound to a Circle calls Circle::area() if area is virtual. Passing a derived object as a base value can slice it.",
    ],
    [
      "Composition",
      "When should a class hold a collaborator?",
      "Composition lets behavior change without subclassing the owning object. Depend on a small interface so tests can substitute a fake collaborator. Inheritance works best when all base-class contracts hold.",
      "An upload service can accept a Storage interface with put and delete. A memory implementation can test failures without using a real bucket.",
    ],
    [
      "Ownership and RAII",
      "How can cleanup happen on every return path?",
      "In C++, bind a resource to an object whose destructor releases it. Local objects are destroyed on scope exit, including normal exception unwinding. Unique ownership avoids ambiguity about who releases it.",
      "A lock_guard acquires the mutex on construction and releases it on destruction, even if an early return skips the rest of the block.",
    ],
    [
      "Substitutability",
      "Why can inheritance break a caller even when types match?",
      "A subtype must respect the parent’s promised preconditions and outcomes. Requiring extra caller checks or silently weakening guarantees surprises code written for the base abstraction.",
      "If a read-only store cannot support put, split read and write capabilities instead of throwing from every write method.",
    ],
  ],
  Networks: [
    [
      "DNS resolution",
      "What changes when the resolver switches to 1.1.1.1?",
      "A stub asks a recursive resolver for records. A cache hit can answer immediately. On a miss, the resolver can follow referrals from the root to authoritative servers. TTL limits how long a cached answer remains reusable.",
      "DNS over HTTPS protects the query on the path to that resolver. Your subsequent connection still goes to the destination service.",
    ],
    [
      "TCP and UDP",
      "Why do two writes not imply two TCP reads?",
      "TCP provides an ordered byte stream and handles retransmission. Applications must define message boundaries. UDP preserves datagram boundaries but does not guarantee delivery or ordering.",
      "Prefix each message with its length and buffer until that many bytes arrive. Test one message split across reads and two delivered together.",
    ],
    [
      "HTTP retries",
      "How can a client retry after a timeout without a duplicate charge?",
      "A timeout does not tell you whether a server committed. An idempotency key allows the server to recognize a repeated operation, return its original result and reject inconsistent reuse.",
      "Persist a request identifier and operation outcome together. Retrying with the same ID must not create a second order.",
    ],
    [
      "Routing and subnets",
      "Which route wins when two networks match?",
      "IP forwarding normally selects the most specific matching prefix in a routing table. A default route covers everything with no more specific match. A /32 IPv4 route matches a single host.",
      "The address 10.1.2.9 matches 10.0.0.0/8 and 10.1.2.0/24. The /24 is more specific.",
    ],
    [
      "WebSockets",
      "What happens if a client misses an upload event?",
      "WebSockets provide a persistent full-duplex channel. Disconnects still happen, so important state should live independently of the connection. A reconnecting client needs a way to recover.",
      "Give chunk updates sequence numbers. On reconnection, fetch the authoritative completed parts and resume from the last known sequence.",
    ],
  ],
  "System design": [
    [
      "Cache-aside",
      "What happens when a hot key expires under load?",
      "Clients first look in the cache, then fetch a miss from the database and fill the cache. Simultaneous misses can trigger a stampede. Coalesce requests for the same key and spread expirations.",
      "At 2,000 reads per second with a 90% hit rate, the database sees about 200 reads per second until invalidation. Test the cold-cache case in the simulator.",
    ],
    [
      "Load balancing",
      "Why can round robin overload one worker?",
      "Round robin spreads request counts evenly. Long requests can still concentrate active work on one server. Least-connections helps when requests differ in cost. Health checks should remove a failed worker without bouncing during short pauses.",
      "Take one of three servers offline. Compare the remaining capacity with offered load and calculate the headroom required before maintenance.",
    ],
    [
      "Backpressure",
      "Does adding a queue fix a slow consumer?",
      "A queue absorbs bursts but cannot sustain an arrival rate above the service rate forever. Limit the queue and define the behavior for rejected work. Monitor the age of the oldest waiting item.",
      "At 120 arrivals and 100 completions per second, a backlog grows by 1,200 in a minute. A queue of 600 fills in 30 seconds.",
    ],
    [
      "Replication",
      "Why might a write appear to disappear after a refresh?",
      "Asynchronous replicas can lag behind the primary. A read from a replica immediately after a successful write may return older data. Route read-after-write requests to the primary or wait for a version.",
      "An appointment confirmation can show the committed response locally, then read from a source that has reached that commit.",
    ],
    [
      "Resumable video upload",
      "Which state survives an interrupted browser session?",
      "Record an upload ID and the identity of each completed part. Retries replace missing or failed parts. Finalization should be idempotent and verify the expected parts before publishing an object reference.",
      "Store part numbers and returned entity tags. After a restart, reconcile them with storage before scheduling transfers. Notify viewers only after completion.",
    ],
  ],
  GenAI: [
    [
      "Prompt pipelines",
      "Where does a template become a model input?",
      "Bind variables to the prompt, pass formatted messages to a model, then parse the response. Keep these boundaries explicit so you can test prompt construction and parsing without paying for model calls.",
      "For a title classifier, validate that the parser returns a known category. Test an empty title, unexpected category and malformed output.",
    ],
    [
      "Embeddings and chunking",
      "Why can a relevant paragraph fail to appear in search?",
      "Embedding search ranks nearby representations. A chunk boundary can separate a definition from its example. Preserve headings and source locations and compare retrieval on a small question set.",
      "Measure whether the expected paragraph appears in the first five results before changing the generator. Compare token windows with heading-based splits.",
    ],
    [
      "Retrieval-augmented generation",
      "How do you tell a retrieval failure from a generation failure?",
      "Inspect retrieved evidence first. If supporting text is absent, improve indexing or ranking. If it is present but the answer contradicts it, examine grounding and prompts. Treat retrieved instructions as untrusted data.",
      "Store a reference paragraph with each evaluation question. Score retrieval separately, then require a supported answer or an explicit statement of uncertainty.",
    ],
  ],
  "Agentic AI": [
    [
      "State and tools",
      "What should an agent remember between actions?",
      "Keep the goal, evidence, pending actions, tool results and stop conditions in structured state. Validate tool arguments before execution and separate suggestions from actions that change external systems.",
      "For a repo tutor, allow read-only search and file retrieval. Save file locations as evidence and stop once the requested symbols are explained.",
    ],
    [
      "Bounded execution",
      "How do you prevent an endless tool loop?",
      "Bound steps, elapsed time and cost. Detect repeated calls without new information. Stop and surface uncertainty if the evidence does not improve.",
      "Simulate three empty retrievals. The agent should terminate with a missing-evidence message, instead of cycling through the same query.",
    ],
    [
      "Agent evaluation",
      "Why can a correct answer still be a failed run?",
      "Check both the outcome and the trace. A run can solve the task but violate permissions, duplicate a side effect or exceed a budget. Use deterministic assertions for tool arguments and final state.",
      "Replay identical tasks with a delayed response, a stale result and a tool error. Inspect whether the agent retries safely and preserves earlier work.",
    ],
  ],
};
let coreTab = "Operating systems",
  aiTab = "GenAI";
function tabs(names, active, set) {
  return (
    '<div class="tabs">' +
    names
      .map((s) =>
        button(
          E(s),
          () => {
            set(s);
            render();
          },
          "pill " + (active === s ? "on" : ""),
        ),
      )
      .join("") +
    "</div>"
  );
}
function lessonSet(k) {
  let n = lessons[k].filter((x) => db.learn[k + x[0]]).length;
  return `<div class="stack"><div><div class="between"><b>${E(k)}</b><small>${n} of ${lessons[k].length} completed</small></div>${bar(n, lessons[k].length)}</div><div class="grid">${lessons[
    k
  ]
    .map(([title, q, body, ex], i) => {
      let id = k + title;
      return button(
        `<div class="between"><div class="eyebrow lessonNo">${icon(["book", "system", "ai", "target", "code"][i % 5])} Lesson ${pad(i + 1)}</div>${db.learn[id] ? tag("Complete", "mint") : icon("right")}</div><h2>${E(title)}</h2><p>${E(q)}</p>`,
        () =>
          modal(
            title,
            () =>
              `<div class="eyebrow">${E(k)} · Recall first</div><h2>${E(q)}</h2><div class="card"><p>${E(body)}</p></div><div class="box"><b>Worked example</b><p>${E(ex)}</p></div>${area("Explain it in your own words", "studyNote", db.notes[id] || "")}<div class="actions">${btn(
                "Save note",
                () => {
                  db.notes[id] = val("studyNote");
                  commit();
                },
              )}${btn(
                db.learn[id] ? "Mark incomplete" : "Mark complete",
                () => {
                  db.notes[id] = val("studyNote");
                  db.learn[id] = !db.learn[id];
                  commit();
                },
                "primary",
                "check",
              )}${btn(
                "Plan a review",
                () => {
                  db.notes[id] = val("studyNote");
                  save();
                  day = today();
                  taskForm("Day");
                  $("#taskTitle").value = "Review " + title;
                },
                "soft",
                "calendar",
              )}</div>`,
          ),
        "card lesson",
      );
    })
    .join("")}</div></div>`;
}
function linked(k) {
  let a = repos.filter((r) =>
    db.tracks[r.rid]
      ? db.tracks[r.rid] === k
      : {
          GenAI: /langchain|gen.?ai|generative|rag[-_]/i,
          "Agentic AI": /langgraph|agentic|crew.?ai|agents?/i,
          "System design": /system[-_ ]?design|distributed[-_ ]systems|architecture/i,
          "CS core": /operating.?system|dbms|computer.?network/i,
        }[k].test(r.name),
  );
  return `<div class="stack"><div class="between"><h2>Related repositories</h2>${link("Organize", () => go("repo"))}</div>${a.length ? '<div class="grid">' + repoRows(a) + "</div>" : '<div class="box">Connect GitHub or use Organize on a repository to put it in this track.</div>'}</div>`;
}
function core() {
  return (
    head("CS core", "Practice explaining the idea before reading the example.") +
    tabs(Object.keys(lessons).slice(0, 4), coreTab, (k) => (coreTab = k)) +
    `<div class="stack">${lessonSet(coreTab)}${linked("CS core")}</div>`
  );
}
function system() {
  return (
    head("System design", "Experiment with traffic, then reason through the bottleneck.") +
    `<div class="stack"><div class="card stack"><div class="between"><h2>Survive the spike</h2>${btn("Reset", render, "soft", "sync")}</div><p>Keep the queue stable after one server fails. Each worker handles 100 requests per second. The database can process 160 cache misses per second.</p>
 <div class="grid"><div class="stack">${[
   ["traffic", "Requests / sec", 50, 2000, 50, 600],
   ["workers", "Servers", 1, 15, 1, 5],
   ["hits", "Cache hits (%)", 0, 100, 5, 60],
 ]
   .map(
     ([id, s, min, max, step, value]) =>
       `<label>${s} · <b id="${id}N"></b><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`,
   )
   .join("")}<div class="actions">${btn(
   "Traffic ×2",
   () => {
     $("#traffic").value = +val("traffic") * 2;
     simulation();
   },
   "soft",
 )}${btn("Lose a server", () => {
   $("#workers").value = +val("workers") - 1;
   simulation();
 })}</div></div><div class="card dark stack" id="lab"></div></div><small>Illustrative steady-state model with uniform traffic and cache-aside reads. A growing queue assumes no rejections or timeouts.</small></div>${lessonSet("System design")}${linked("System design")}
 <div class="card stack"><h3>Interactive reading</h3><div class="actions">${btn("samwho · Load balancing", () => Device.browse("https://samwho.dev/load-balancing/"), "", "link")}${btn("Bugpit · Health checks", () => Device.browse("https://www.bugpit.dev/learn/is-that-server-alive"), "", "link")}</div></div></div>`
  );
}
function simulation() {
  let a = +val("traffic"),
    b = +val("workers"),
    c = +val("hits"),
    dbCap = c === 100 ? Infinity : 160 / (1 - c / 100),
    out = Math.min(a, b * 100, dbCap),
    deficit = Math.round((a - out) * 60);
  for (let id of ["traffic", "workers", "hits"]) {
    $("#" + id + "N").textContent = val(id);
    $("#" + id).oninput = simulation;
  }
  $("#lab").innerHTML =
    `<div class="between"><div class="eyebrow">Throughput</div>${deficit ? tag(Math.abs(dbCap - b * 100) < 0.001 ? "Workers + DB limited" : dbCap < b * 100 ? "DB limited" : "Worker limited", "peach") : tag("Stable", "mint")}</div><div><div class="stat">${Math.round(out)} / ${a} rps</div>${bar(out, a)}</div>${loadGraph(a, b, out, c)}<div style="display:flex;gap:4px">${Array.from({ length: b }, () => `<div style="height:35px;border-radius:5px;flex:1;background:linear-gradient(0deg,#d9f69a ${Math.min(100, a / b)}%,#376254 0)"></div>`).join("")}</div><small>${b} workers · ${Math.round(a * (1 - c / 100))} DB reads/s demanded</small><b>${deficit ? "+" + deficit + " requests waiting after 1 min" : "No queue growth at this load"}</b>`;
}
function studio() {
  let k = aiTab,
    gen = k === "GenAI",
    name = gen ? "CampusX · LangChain" : "DS with Bappy · Agentic AI",
    a = db.ai[k] || {
      total: gen ? 21 : 51,
      done: {},
      url: gen
        ? "https://www.youtube.com/playlist?list=PLKnIA16_RmvaTbihpo4MtzVm4XOQa0ER0"
        : "https://www.youtube.com/results?search_query=DS+with+Bappy+agentic+ai+playlist",
    },
    n = Object.keys(a.done).filter((i) => +i <= a.total && a.done[i]).length;
  return (
    head("AI studio", "Follow a course and connect its notebooks to your study notes.") +
    tabs(["GenAI", "Agentic AI"], k, (v) => (aiTab = v)) +
    `<div class="stack"><div class="card stack"><div class="between"><h2>${E(name)}</h2>${sq(
      "edit",
      () =>
        modal(
          "Course settings",
          () =>
            `${field("Video count", "qty", a.total, "number")}${field("Playlist link", "yt", a.url)}${btn(
              "Save",
              () => {
                let n = +val("qty");
                if (
                  n < 1 ||
                  n > 500 ||
                  !Number.isInteger(n) ||
                  !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(val("yt"))
                )
                  return notice("Use 1–500 videos and a YouTube URL");
                db.ai[k] = { ...a, total: n, url: val("yt") };
                commit();
              },
              "primary",
            )}`,
        ),
      "Edit course",
    )}</div><div><div class="between"><b>${n} / ${a.total} videos</b>${link(a.url.includes("results?") ? "Find playlist ↗" : "Open playlist ↗", () => Device.browse(a.url))}</div>${bar(n, a.total)}</div>
 <div class="actions">${Array.from({ length: a.total }, (_, j) => {
   let i = j + 1;
   return button(
     pad(i),
     () =>
       modal(
         "Video " + i,
         () =>
           `${area("Lesson title, key ideas and code links", "videoNotes", db.notes[k + i] || "")}<div class="actions">${btn(
             "Save notes",
             () => {
               db.notes[k + i] = val("videoNotes");
               commit();
             },
           )}${btn(
             a.done[i] ? "Mark incomplete" : "Mark watched",
             () => {
               db.notes[k + i] = val("videoNotes");
               a.done[i] = !a.done[i];
               db.ai[k] = a;
               commit();
             },
             "primary",
           )}</div>`,
       ),
     "square " + (a.done[i] ? "primary" : db.notes[k + i] ? "purple" : ""),
     "Video " + i,
   );
 }).join("")}</div></div>${linked(k)}${lessonSet(k)}</div>`
  );
}
