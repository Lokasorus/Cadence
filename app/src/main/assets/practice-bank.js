"use strict";
const practiceBank = (() => {
  const roles = {
    SDE: ["code", "project", "systems", "core", "behavior"],
    "DSA & CP": ["code", "window", "graph"],
    "CS core": ["core", "network", "threads"],
    "System design": ["systems", "data", "lld"],
    "LLD & machine coding": ["lld", "ticket", "threads"],
    "Full stack & DevOps": ["ticket", "cacheBug", "ui", "release"],
    "Data Analyst": ["sql", "funnel", "experiment", "memo"],
    "Product Manager": [
      "product",
      "estimate",
      "roadmap",
      "launch",
      "stakeholder",
    ],
    "AI Engineer": ["model", "leak", "rag", "agent", "serve"],
    "HR & behavioral": ["behavior", "conflict", "learn"],
    "Mixed interview": [
      "project",
      "code",
      "systems",
      "experiment",
      "product",
      "agent",
      "behavior",
    ],
  };
  const tasks = {};
  function question(
    id,
    title,
    prompt,
    probe,
    answer,
    criteria,
    chapter,
    extras = {},
  ) {
    tasks[id] = {
      id,
      title,
      prompt,
      probe,
      answer,
      criteria: criteria.split("|"),
      chapter,
      ...extras,
    };
  }
  function js(
    id,
    title,
    prompt,
    probe,
    reference,
    criteria,
    starter,
    tests,
    extra = {},
  ) {
    question(id, title, prompt, probe, reference, criteria, null, {
      lang: "JavaScript",
      files: { "solution.js": starter },
      cases: tests,
      ...extra,
    });
  }
  js(
    "code",
    "First repeated event",
    "Implement solve(ids). Return the first numeric ID encountered for the second time, or null. Up to 100,000 arrivals. For [8,4,4,8] return 4. Explain your approach before moving on.",
    "What changes if the stream cannot fit in memory and exact detection is required?",
    "Keep a set of seen IDs. For each arrival, return it if present, otherwise add it. Return null at the end. Expected O(n) time and O(n) space. Exact unbounded streams need external state.",
    "Preserve arrival order|Explain time and space|Cover empty and unique input",
    "function solve(ids) {\n  // Return the first repeated ID\n}",
    [
      [[[8, 4, 4, 8]], 4],
      [[[]], null],
      [[[1, 2, 3]], null],
      [[[0, 0]], 0],
      [[[5, 1, 7, 5, 7]], 5],
    ],
  );
  js(
    "window",
    "Peak window",
    "Return the largest sum over exactly k consecutive samples. Inputs include negatives. 1 ≤ k ≤ length. For [2,-5,7,1] and k=2 return 8.",
    "How do you avoid returning zero on an all-negative input?",
    "Sum the first k samples and initialize best from that sum. Slide right, subtract the outgoing value and add the new one. O(n) time, O(1) extra space.",
    "Maintain the window invariant|Initialize from real data|Check boundaries",
    "function solve(values, k) {\n\n}",
    [
      [[[2, -5, 7, 1], 2], 8],
      [[[-8, -3, -6], 2], -9],
      [[[3], 1], 3],
      [[[0, 9, 1], 3], 10],
    ],
  );
  js(
    "graph",
    "Delivery hops",
    "Return the minimum number of directed edges from 0 to n−1 or −1 if unreachable. Up to 100,000 nodes. solve(3, [[0,1],[1,2]]) returns 2.",
    "How would nonuniform positive travel times change the algorithm?",
    "Build adjacency lists, use a FIFO queue with a head index, mark distance on enqueue. O(V+E). For weighted edges consider Dijkstra.",
    "Justify shortest path|Avoid revisits|Handle unreachable nodes",
    "function solve(n, edges) {\n\n}",
    [
      [
        [
          3,
          [
            [0, 1],
            [1, 2],
          ],
        ],
        2,
      ],
      [[1, []], 0],
      [
        [
          3,
          [
            [1, 0],
            [1, 2],
          ],
        ],
        -1,
      ],
      [
        [
          4,
          [
            [0, 1],
            [1, 2],
            [1, 0],
            [0, 3],
          ],
        ],
        1,
      ],
    ],
  );
  const files = {
    "store.js": "function store() {\n  return new Map();\n}",
    "orders.js":
      "function submit(db, user, key, amount) {\n  const id = db.size + 1;\n  db.set(id, {id, amount});\n  return id;\n}",
    "api.js":
      "function solve(requests) {\n  const db = store();\n  return [requests.map(r => submit(db,...r)), db.size];\n}",
  };
  js(
    "ticket",
    "Ticket 214 · duplicate orders",
    "A checkout retry after a lost response writes two rows. Run the tests, inspect all three files and fix submit. A repeated (user, key) with identical amount returns the first numeric ID. A changed amount returns 'conflict' with no write. IDs start at 1. Explain a regression test.",
    "Two processes race on the same key in production. How would you preserve the guarantee across a crash?",
    "Key records by serialized [user,key]. Check the stored amount before returning its ID. Persist the response and order atomically under a unique constraint. Test retries, conflicting payloads and independent accounts.",
    "Reproduce the failure|Fix the root cause|Add a regression case and explain atomicity",
    "",
    [
      [
        [
          [
            ["a", "x", 5],
            ["a", "x", 5],
          ],
        ],
        [[1, 1], 1],
      ],
      [
        [
          [
            ["a", "x", 5],
            ["b", "x", 5],
          ],
        ],
        [[1, 2], 2],
      ],
      [
        [
          [
            ["a", "x", 5],
            ["a", "x", 6],
          ],
        ],
        [[1, "conflict"], 1],
      ],
      [
        [
          [
            ["a", "x", 5],
            ["a", "y", 5],
            ["a", "x", 5],
          ],
        ],
        [[1, 2, 1], 2],
      ],
    ],
    { files },
  );
  const setup =
    "CREATE TABLE orders(id TEXT PRIMARY KEY, amount INTEGER); CREATE TABLE items(order_id TEXT, sku TEXT); INSERT INTO orders VALUES ('A',100),('B',50); INSERT INTO items VALUES ('A','x'),('A','y'),('B','z');";
  question(
    "sql",
    "Revenue reconciliation",
    "orders(id, amount) has A 100 and B 50. items(order_id, sku) has A x, A y and B z. Return one row with total revenue from orders having at least one item. The report says 250. Diagnose the discrepancy and fix the query.",
    "If a third qualifying order is also worth 100, which common shortcut gives the wrong result?",
    "Each order has a single amount. Joining to two items counts A twice. SELECT COALESCE(SUM(amount),0) FROM orders o WHERE EXISTS (SELECT 1 FROM items i WHERE i.order_id=o.id). Total 150. SUM(DISTINCT amount) incorrectly merges different orders.",
    "Establish grain|Handle equal valued orders|Test missing rows",
    "analysis-joins",
    {
      lang: "SQL",
      files: {
        "report.sql":
          "SELECT SUM(amount) FROM orders JOIN items ON orders.id = items.order_id;",
      },
      cases: [
        [setup, [[150]]],
        [
          setup +
            " INSERT INTO orders VALUES ('C',100);INSERT INTO items VALUES ('C','a');",
          [[250]],
        ],
        [setup + " INSERT INTO orders VALUES ('C',80);", [[150]]],
        [setup + " DELETE FROM items;", [[0]]],
      ],
    },
  );
  question(
    "project",
    "Project deep dive",
    "Choose a feature you personally shipped or built. Trace a real user action through the system and identify one decision you owned.",
    "What observation would falsify your explanation of the bottleneck?",
    "Name your part, trace boundaries and state changes, compare alternatives and cite a real observation. Describe what you could not measure.",
    "Personal contribution|Request path|Measured outcome",
  );
  question(
    "core",
    "Two readers, one seat",
    "Two customers read the last free seat and both proceed to checkout. Explain the interleaving and propose a database guarantee.",
    "What happens if the losing request is retried after a timeout?",
    "Use an atomic conditional update on remaining seats and verify affected rows, or enforce unique seat ownership transactionally. Use a durable idempotency key.",
    "Show the race|State the invariant|Verify the losing path",
    "transactions",
  );
  question(
    "network",
    "A slow first visit",
    "The first page load is slow but reload is fast. How do you isolate the cause?",
    "A warm DNS cache makes no difference. Which timing would you inspect next?",
    "Compare cold and warm DNS, connection setup, TLS, server timing, cache and rendering. Change one factor and record timing.",
    "Form hypotheses|Isolate layers|Use timings",
    "mern-page",
  );
  question(
    "threads",
    "Bounded work queue",
    "Design a producer and consumer around a fixed-size buffer. What can go wrong with concurrent access?",
    "A consumer wakes to find the queue empty. How should it proceed?",
    "Protect state with a mutex and check condition predicates in a loop. Signal after progress. Define shutdown and backpressure.",
    "Prevent races|Handle wakeups|Bound memory",
  );
  question(
    "systems",
    "Design a notification service",
    "Design contest reminders for 5 million users. Estimate peak writes and delivery throughput. Sketch APIs, storage, queues and failure recovery.",
    "One contest accounts for half the traffic and a region fails ten minutes before start. How do you recover?",
    "Partition scheduled work by time and shard. Lease jobs, use durable retries, idempotency keys and delivery receipts. Measure lag and expired reminders.",
    "State workload assumptions|Show durable flow|Explain retries and overload",
    "hld-metrics",
    { design: true },
  );
  question(
    "data",
    "Design a news feed",
    "Sketch a follower feed with cursor pagination. Explain where ordering lives and how a user sees a new post.",
    "How does a celebrity with 40 million followers change the write path?",
    "Fan out on write for ordinary authors and merge high-fanout authors on read. Use stable cursors and enforce visibility during reads.",
    "Estimate fanout|Explain cursor behavior|Handle hot accounts",
    null,
    { design: true },
  );
  question(
    "lld",
    "Model a booking",
    "Draw the state machine for a held ticket with payment, expiration and cancellation. Identify entities and implementable interfaces.",
    "A successful payment arrives after expiry. Which transition is valid?",
    "Separate reservation from payment. Enforce transitions atomically, make retries idempotent and compensate late charges.",
    "Separate responsibilities|Define valid transitions|Explain late events",
    null,
    { design: true },
  );
  question(
    "ui",
    "Stale autocomplete",
    "A slower request overwrites newer search results in a React input. Walk me through the failure and the fix.",
    "How do you test out-of-order responses deterministically?",
    "Tag requests with a monotonic counter or abort old requests. Guard stale resolution and unmount. Resolve controlled promises in reverse order.",
    "Reproduce ordering|Guard stale state|Test deterministically",
  );
  question(
    "release",
    "A risky migration",
    "An API column must be renamed while older mobile clients are active. Plan rollout and rollback.",
    "What evidence would allow removing the old field?",
    "Expand the schema, dual-write, backfill and validate. Switch reads gradually. Monitor old client usage before contracting.",
    "Compatibility|Validation|Rollback",
  );
  question(
    "funnel",
    "Diagnose a funnel",
    "Weekly signup conversion fell from 40% to 32%. Define the denominator and outline your first three checks.",
    "The drop starts on the day an Android tracking event changed. How would you distinguish real churn?",
    "Verify distinct eligible users and aligned windows. Compare source logs and event coverage. Segment by version and platform against an unaffected group.",
    "Define population|Audit instrumentation|Separate mix from trend",
  );
  question(
    "experiment",
    "Experiment readout",
    "Control has 400 activations in 1,000 users. Treatment has 440 in 1,000. Interpret the size of the effect and whether to ship.",
    "How would repeated peeking change your conclusion?",
    "The change is +4 points or +10% relative. Approximate SE is 2.21 points. The 95% interval includes zero. Check randomization, peeking and guardrails.",
    "Calculate effect|Quantify uncertainty|Make a conditional decision",
  );
  question(
    "memo",
    "Brief a stakeholder",
    "Using the activation dataset, create a chart and write a three-sentence recommendation for a busy product lead.",
    "Which chart choice might exaggerate the difference?",
    "Show rates and sample sizes on a consistent scale. Report absolute change and uncertainty, and specify the next decision.",
    "Accurate visual|Clear uncertainty|Actionable next step",
    null,
    { chart: true },
  );
  question(
    "product",
    "Product sense",
    "New learners abandon Cadence before their first practice round. Pick a segment, uncover a need and propose the smallest meaningful improvement.",
    "An interview reveals that time pressure, not navigation, is stopping them. What changes?",
    "Separate the problem from the solution. Choose a segment and test a short, resume-friendly first round against a defined outcome.",
    "User need|Testable hypothesis|Success metric",
  );
  question(
    "estimate",
    "Estimate demand",
    "Estimate daily mock interview demand at a 10,000-student campus. State assumptions and propose a way to validate them.",
    "Which single assumption has the largest effect on your estimate?",
    "Segment eligible students by season and participation. Convert weekly frequency to daily sessions and give a range. Validate against opt-in usage.",
    "Units and segments|Sensitivity|Validation",
  );
  question(
    "roadmap",
    "Prioritization",
    "You have two engineer-weeks. Choose among a two-week onboarding fix, one-week reporting and one-week reminder reliability. State what you need to know.",
    "A large customer asks for reporting today. How would you handle the trade-off?",
    "Compare reach, impact, confidence, effort and obligations. Declare opportunity cost and a threshold for revisiting the decision.",
    "Priorities|Trade-offs|Response to pressure",
  );
  question(
    "launch",
    "Launch decision",
    "Draft a brief PRD and rollout decision. Activation moves from 40% to 44%, while support requests per 1,000 rise from 5 to 9. The agreed maximum is 7.",
    "How do you respond if leadership asks to launch to everyone today?",
    "Activation improves by four percentage points, or ten percent relative. Hold broad rollout while investigating the guardrail breach. Define mitigation and rollback criteria.",
    "Target user|Primary and guardrail metrics|Rollout and rollback",
    "product-decision",
  );
  question(
    "stakeholder",
    "Stakeholder update",
    "Write a concise update to support and engineering when the launch guardrail is breached.",
    "Which owner and deadline would you name?",
    "State the decision, evidence, uncertainties, owner and next checkpoint.",
    "Decision|Audience|Ownership",
  );
  question(
    "model",
    "Imbalanced classifier",
    "A fraud detector has 99% accuracy with a 1% fraud rate. Propose an evaluation and choose an operating threshold.",
    "False positives cost $2 and misses cost $100. What changes?",
    "A constant negative predictor also reaches 99%. Inspect precision, recall and cost on a temporal holdout. With calibrated probabilities, act above 2/102 absent other constraints.",
    "Baseline|Cost-sensitive threshold|Temporal validation",
  );
  js(
    "leak",
    "Audit the evaluation split",
    "The same customer can appear on both sides of a random row split. Implement solve(trainIds, testIds) to return unique overlapping numeric IDs in ascending order. Explain how to repair the evaluation.",
    "What changes when future outcomes are embedded in features?",
    "Use set membership, deduplicate the intersection, sort numerically. Split by entity and time. Fit transforms on training data only.",
    "Identify leakage|Avoid duplicate counts|Propose clean validation",
    "function solve(trainIds, testIds) {\n\n}",
    [
      [
        [
          [2, 10],
          [10, 2, 2],
        ],
        [2, 10],
      ],
      [[[], [1]], []],
      [[[1], [2]], []],
      [[[0, 0], [0]], [0]],
    ],
  );
  question(
    "rag",
    "Retrieval versus grounding",
    "For 100 queries, a relevant document is in the top five for 90. Only 63 responses are supported by evidence. Localize the failure before proposing a fix.",
    "What would you hold constant in a retrieval versus generation ablation?",
    "The overlap is between 53 and 63. Inspect query-level labels and test oracle context versus retrieved context with fixed generation settings. Evaluate citations, latency and cost.",
    "Avoid assuming overlap|Design an ablation|Specify metrics",
    "rag-retrieval",
  );
  question(
    "agent",
    "A looping agent",
    "An assistant repeats an unsuccessful tool call until the budget runs out. Design a reliable control loop.",
    "The tool writes records and the network times out. Is retry safe?",
    "Persist typed state and request IDs, cap retries, detect repeated states, verify side effects before retry and require approval for consequential actions.",
    "State transitions|Termination|Safe retries",
    null,
    { design: true },
  );
  question(
    "serve",
    "Deploy an AI service",
    "Design an inference API for 50 requests per second with a two-second latency target. Include budget and monitoring.",
    "Traffic doubles while the model becomes slower. How do you degrade gracefully?",
    "Estimate concurrency from service time, bound queue depth, batch where possible and monitor latency percentiles, quality, cost and fallback rate.",
    "Capacity|Quality monitoring|Budget and fallback",
    null,
    { design: true },
  );
  question(
    "behavior",
    "Ownership",
    "Tell me about a time you missed a target. What did you personally do next?",
    "What did you change the next time and how do you know it helped?",
    "Identify the situation, personal responsibility, specific action and real result. Avoid invented impact.",
    "Specific situation|Personal ownership|Learning",
  );
  question(
    "conflict",
    "Disagreement",
    "Describe a disagreement about a technical or product choice. How did you reach a decision?",
    "What evidence would have changed your mind?",
    "Describe both viewpoints fairly, the decision criterion and the actual result.",
    "Opposing view|Decision method|Outcome",
  );
  question(
    "learn",
    "Learning",
    "Tell me about a task where you lacked a required skill. Walk through how you got unstuck.",
    "What would you do differently with half the time?",
    "Give a concrete gap, deliberate practice, feedback and evidence of applying it.",
    "Gap|Actions|Transfer",
  );
  // Independent scenarios used for repeat practice. Keep scenario identifiers stable.
  js(
    "pairs",
    "Cross-team pairing",
    "From a list of signed integer scores, count the number of index pairs i < j whose sum equals target. For [1,1,2,2] and 3 return 4. Aim for one pass.",
    "How will you avoid pairing an element with itself when its value equals half the target?",
    "Count previous values in a map. Add the frequency of target minus the current score before inserting that score. Expected linear time.",
    "Count duplicate instances|Respect index order|Bound resource use",
    "function solve(scores, target) {\n\n}",
    [
      [[[1, 1, 2, 2], 3], 4],
      [[[0, 0, 0], 0], 3],
      [[[-3, 4, 5], 1], 1],
      [[[3], 6], 0],
    ],
  );
  js(
    "prefix",
    "Busiest interval",
    "Given an array of integers, return the largest sum of any nonempty contiguous interval. For [-2,3,-1,4,-7], return 6.",
    "How would you return both endpoints, breaking ties by earliest start?",
    "Track the best nonempty interval ending here and the global maximum. Initialize both from the first value. This handles negatives in linear time.",
    "Derive the recurrence|Avoid empty interval|Analyze memory",
    "function solve(values) {\n\n}",
    [
      [[[-2, 3, -1, 4, -7]], 6],
      [[[-4, -2, -6]], -2],
      [[[5]], 5],
      [[[0, 0, 2]], 2],
    ],
  );
  js(
    "evaluation",
    "Evaluate retrieval",
    "Return the number of queries for which the relevant ID occurs in the first k ranked results. Inputs are ranked lists, one relevant ID per list and k. Count each query at most once.",
    "How would your metric change if more than one document could be relevant?",
    "Check membership in each top k prefix and count successes. Report a hit rate with the query count. For multiple relevant documents calculate recall per query.",
    "Apply cutoff|Avoid duplicates|Define denominator",
    "function solve(ranked, relevant, k) {\n\n}",
    [
      [
        [
          [
            [4, 1, 2],
            [3, 5],
          ],
          [1, 5],
          1,
        ],
        0,
      ],
      [
        [
          [
            [4, 1, 2],
            [3, 5],
          ],
          [1, 5],
          2,
        ],
        2,
      ],
      [[[[1, 1], []], [1, 7], 2], 1],
    ],
  );
  question(
    "holdout",
    "Experiment design",
    "An onboarding pilot has 540 activations out of 1,200 learners, compared with 480 out of 1,200 in control. Define a launch rule and one guardrail before discussing a rollout.",
    "The pilot was offered only to returning users. Does the comparison still identify the effect?",
    "The observed difference is five points. Randomize at user level and predefine the minimum practical improvement, uncertainty rule and safety threshold. Compare equivalent populations.",
    "Specify comparable cohorts|Calculate the effect|Guard against harm",
  );
  question(
    "price",
    "Pricing decision",
    "Free learners finish 18 of every 100 started sessions. A premium pilot finishes 38 of 100. Should Cadence put mock interviews behind a paywall?",
    "Premium users were already completing sessions twice as often. What evidence would you seek next?",
    "Self-selection can explain the difference. Randomize an offer, measure access, completion and revenue over a fixed period, and protect a free route.",
    "Segment intent|Avoid causal overclaim|Define an experiment",
  );
  question(
    "runbook",
    "Incident ownership",
    "A release you approved introduced a data discrepancy in reporting. What would you do in the first hour?",
    "A stakeholder asks you to omit the incident from a weekly summary. How would you respond?",
    "Contain the issue, explain uncertainty to affected users, identify the owner and next update, validate recovery and record prevention work.",
    "Ownership|Clear communication|Prevention",
  );
  question(
    "capacity",
    "Offline-first design",
    "Design an offline notes application that supports two devices editing the same note. Give an example of a conflicting change.",
    "What happens when one device deletes a note while the other edits it?",
    "Persist local operations with stable IDs, version updates, use tombstones and a recovery flow, and synchronize incrementally.",
    "Local durability|Conflict policy|Recovery",
    null,
    { design: true },
  );
  question(
    "pmNumber",
    "Activation lift",
    "A pilot moves activation from 40% to 44%. Enter the relative improvement in percent, without the percent sign.",
    "What would the absolute change be?",
    "(44 − 40) / 40 × 100 = 10%. Absolute change is 4 percentage points.",
    "Use the baseline|Use correct units|Distinguish absolute change",
    null,
    { number: 10 },
  );
  question(
    "analysisSQL",
    "Rank customers",
    "orders(id, amount) repeats the same customer id for different purchases in this exercise. Find the highest total per customer. Return one row containing id and total. Break ties by the lowest ID.",
    "How would you return every tied leader?",
    "SELECT id,SUM(amount) FROM orders GROUP BY id ORDER BY SUM(amount) DESC,id LIMIT 1",
    "Aggregate by user|Stable tie break|Return both columns",
    "analysis-joins",
    {
      lang: "SQL",
      files: { "lead.sql": "SELECT id, amount FROM orders LIMIT 1;" },
      cases: [
        [
          "CREATE TABLE orders(id TEXT, amount INT); INSERT INTO orders VALUES ('B',20),('A',10),('A',12);",
          [["A", 22]],
        ],
        [
          "CREATE TABLE orders(id TEXT, amount INT); INSERT INTO orders VALUES ('B',20),('A',10),('A',10);",
          [["A", 20]],
        ],
      ],
    },
  );
  js(
    "cacheBug",
    "Ticket 315 · stale suggestions",
    "Search responses arrive out of order. Return the results for the highest request number seen so far at each step. An older response cannot replace a newer result. Run the project tests and repair the reducer.",
    "Would cancelling an obsolete network request alone be sufficient?",
    "Keep the largest accepted request number. Ignore stale responses even if cancellation arrives after a response is queued. Test reverse arrival order.",
    "Observe race|Guard updates|Reproduce reverse completion",
    "",
    [
      [
        [
          [
            [2, "new"],
            [1, "old"],
          ],
        ],
        ["new", "new"],
      ],
      [
        [
          [
            [1, "a"],
            [2, "b"],
            [3, "c"],
          ],
        ],
        ["a", "b", "c"],
      ],
      [[[]], []],
    ],
    {
      files: {
        "state.js":
          "function reduce(state, event){\n  return {request:event[0], value:event[1]};\n}",
        "view.js":
          "function solve(events){\n let state={request:-1,value:''};\n return events.map(e=>(state=reduce(state,e)).value);\n}",
      },
    },
  );
  const variants = {
    code: "pairs",
    pairs: "code",
    window: "prefix",
    prefix: "window",
    ticket: "cacheBug",
    cacheBug: "ticket",
    sql: "analysisSQL",
    analysisSQL: "sql",
    clean: "sql2",
    experiment: "holdout",
    holdout: "experiment",
    product: "price",
    price: "product",
    launch: "holdout",
    leak: "evaluation",
    evaluation: "leak",
    behavior: "runbook",
    runbook: "behavior",
    systems: "capacity",
    capacity: "systems",
    rag: "agent",
    agent: "rag",
    core: "threads",
    threads: "core",
    roadmap: "price",
    model: "audit",
    audit: "model",
  };

  const quick = [
    [
      "Rate",
      "A finishes a task in 6 hours and B in 3. How many hours together at constant rates?",
      "2|3|4.5|1.5",
      "Rates add to 1/2 per hour.",
    ],
    [
      "Probability",
      "Two fair coins are tossed. Probability of exactly one head?",
      "1/2|1/3|1/4|3/4",
      "HT and TH are two of four equally likely outcomes.",
    ],
    [
      "Proportions",
      "A ratio is 3 to 5 and the total is 96. What is the smaller share?",
      "36|32|60|24",
      "96 × 3 / 8 = 36.",
    ],
    [
      "Compounding",
      "A price rises by 20% then falls by 20%. Net change?",
      "−4%|0%|4%|−2%",
      "1.2 × 0.8 = 0.96.",
    ],
    [
      "Logic",
      "All reviewers are engineers. No engineer is absent. Which follows?",
      "No reviewer is absent|Every engineer reviews|Everyone reviews|Some reviewers are absent",
      "Membership in the first set implies membership in the second.",
    ],
    [
      "Interpretation",
      "Visits rise from 500 to 600 and signups stay at 60. New conversion?",
      "10%|12%|20%|6%",
      "60 divided by 600.",
    ],
    [
      "Sequences",
      "Differences increase by two. Complete 1, 4, 9, 16, …",
      "25|23|24|26",
      "The next difference is nine.",
    ],
    [
      "Averages",
      "Mean of four numbers is 15. A fifth value of 25 is added. New mean?",
      "17|18|20|16",
      "(60 + 25) / 5 = 17.",
    ],
    [
      "Comprehension",
      "The team postponed release unless checks passed. Checks failed. What follows?",
      "Release was postponed|Checks were skipped|Release succeeded|No conclusion",
      "The exception did not occur.",
    ],
    [
      "Counting",
      "How many ways can a pair be chosen from five people?",
      "10|20|25|5",
      "5 × 4 / 2 unordered choices.",
    ],
    [
      "Memory",
      "Which replacement rule evicts the page untouched for longest?",
      "LRU|FIFO|Random|Shortest job first",
      "Least recently used tracks recency.",
    ],
    [
      "Database",
      "Which clause filters groups after aggregation?",
      "HAVING|WHERE|JOIN|FROM",
      "WHERE filters input rows.",
    ],
    [
      "Concurrency",
      "A deadlock necessarily involves which condition under the standard resource model?",
      "Circular wait|High CPU|A disk fault|A timer interrupt",
      "A cycle of waiting is necessary.",
    ],
    [
      "Transport",
      "Which protocol supplies an ordered reliable byte stream?",
      "TCP|UDP|ARP|ICMP",
      "TCP sequences and acknowledges bytes.",
    ],
    [
      "Objects",
      "Selecting an overridden method at runtime is called what?",
      "Dynamic dispatch|Overloading|Inlining|Parsing",
      "The receiver's runtime type controls dispatch.",
    ],
    [
      "Indexes",
      "Which index naturally supports ordered range scans?",
      "B+ tree|Exact hash table|Bloom filter|Heap file",
      "Leaf keys are ordered.",
    ],
    [
      "Graphs",
      "Shortest path in an unweighted graph with adjacency lists?",
      "BFS|Preorder DFS|Prim|Kruskal",
      "BFS explores levels in distance order.",
    ],
    [
      "HTTP",
      "Which response normally indicates that a resource was created?",
      "201|200|204|304",
      "201 Created reports successful creation.",
    ],
    [
      "Processes",
      "What does a successful exec in Unix replace?",
      "Process image|Parent process|Process ID|Kernel",
      "The running program changes while the process ID stays.",
    ],
    [
      "Storage",
      "Which ACID property concerns survival after acknowledged commit?",
      "Durability|Isolation|Atomicity|Consistency",
      "Durability requires committed effects to survive.",
    ],
  ];
  quick.forEach(([t, p, opts, a], i) => {
    const values = opts.split("|");
    question(
      "q" + i,
      t,
      p,
      "How did you eliminate the other options?",
      values[0] + ". " + a,
      "Identify principle|Apply it|Explain reasoning",
      null,
      { options: values },
    );
  });
  question(
    "clean",
    "Clean the event table",
    "Rows (user, day, active) are (A,1,1), (A,1,1), (A,2,1), (B,1,0), (null,2,1). Exclude missing users and exact duplicates. Enter the count of distinct active users across both days.",
    "How would you handle contradictory duplicate flags?",
    "Only A is active. Count users, not user-days.",
    "Null handling|Deduplication|Correct grain",
    null,
    { number: 1 },
  );
  question(
    "regression",
    "Regression test",
    "Write a JSON array of requests for solve that would catch accidental sharing of keys between users. Explain the expected outcome in your notes.",
    "What should the ID sequence be?",
    'An example is [["a","x",3],["b","x",3]]. Expect [[1,2],2].',
    "Two users|Same key|Independent records",
  );
  const seq = (start, n) =>
    Array.from({ length: n }, (_, i) => "q" + (start + i));
  const presets = {
    SDE: [
      ["Aptitude", 15, 15, ...seq(0, 10)],
      ["CS core", 15, 15, ...seq(10, 10)],
      ["Coding", 45, 50, "code", "window"],
      ["Debug", 15, 20, "ticket"],
    ],
    "DSA & CP": [
      ["Implementation", 20, 20, "code"],
      ["Window", 35, 30, "window"],
      ["Graphs", 50, 50, "graph"],
    ],
    Development: [
      ["Diagnose", 15, 15, "project"],
      ["Patch", 35, 45, "ticket"],
      ["Regression", 20, 25, "regression"],
      ["Review", 5, 15, "release"],
    ],
    "Data Analyst": [
      ["SQL", 25, 30, "sql", "sql2"],
      ["Cleaning", 15, 20, "clean"],
      ["Experiment", 20, 25, "experiment"],
      ["Readout", 15, 25, "memo"],
    ],
    "Product Manager": [
      ["Diagnosis", 15, 20, "product"],
      ["Estimation", 15, 20, "pmNumber", "estimate"],
      ["Priority", 15, 20, "roadmap"],
      ["Launch", 25, 30, "launch"],
      ["Update", 5, 10, "stakeholder"],
    ],
    "AI Engineer": [
      ["ML", 15, 15, "model"],
      ["Implementation", 25, 25, "leak"],
      ["Evaluation", 25, 30, "audit"],
      ["Design", 25, 30, "rag"],
    ],
    "Mixed campus": [
      ["Aptitude", 20, 20, ...seq(0, 10)],
      ["Concepts", 20, 20, ...seq(10, 10)],
      ["Code", 35, 35, "code"],
      ["Case", 25, 25, "product"],
    ],
    "Developer sprint": [
      ["API", 30, 50, "ticket"],
      ["Frontend", 30, 50, "cacheBug"],
    ],
    Aptitude: [["Quantitative and verbal", 15, 100, ...seq(0, 10)]],
  };
  question(
    "sql2",
    "Find missing orders",
    "Using orders(id,amount) and items(order_id,sku) return the IDs of orders with no items, sorted by ID. Tables may be empty. Orders A and B both have items in the sample.",
    "How do nullable item references affect NOT IN?",
    "Use SELECT id FROM orders o WHERE NOT EXISTS (SELECT 1 FROM items i WHERE i.order_id=o.id) ORDER BY id.",
    "Null handling|Stable order|Missing references",
    "analysis-joins",
    {
      lang: "SQL",
      files: { "missing.sql": "SELECT id FROM orders ORDER BY id;" },
      cases: [
        [setup, []],
        [
          setup +
            " INSERT INTO orders VALUES ('D',5),('C',9); INSERT INTO items VALUES (NULL,'x');",
          [["C"], ["D"]],
        ],
        [setup + " DELETE FROM items;", [["A"], ["B"]]],
      ],
    },
  );
  question(
    "audit",
    "Evaluation failure",
    "A dataset is standardized before the time split. Training features include the next payment date. The team tunes thresholds on the test set. Identify all three problems and propose a reproducible experiment.",
    "Which comparison would you run first?",
    "Fit preprocessing on the train split. Construct features as of prediction time. Tune on validation and keep a final untouched temporal holdout.",
    "Training-only fit|Temporal features|Untouched test split",
  );
  question(
    "diagnose",
    "Reproduce an order bug",
    "Two identical requests from the same user and key should return one order. The service instead returns IDs 1 and 2. Describe a minimal failing test and the invariant that was violated.",
    "What should be stored?",
    "Submit twice and assert both IDs and persisted row count. The key is scoped to the user.",
    "Reproduction|Invariant|Expected result",
  );
  question(
    "patchReview",
    "Explain the patch",
    "Explain the order fix, remaining concurrency risks and how you would release it safely.",
    "What happens on retry after a timeout?",
    "Use a durable unique index on user and key, compare the payload and return the saved response. Monitor duplicate writes.",
    "Root cause|Concurrency|Safe rollout",
  );
  presets.Development[0][3] = "diagnose";
  presets.Development[3][3] = "patchReview";
  return { roles, tasks, presets, variants };
})();
