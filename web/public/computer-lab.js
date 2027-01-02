"use strict";
const cadenceVM = (() => {
  const specs = {
    checkout: [
      "Each line contains user, request key, integer amount and simultaneous request count (1–12). The API adapter returns response IDs in order plus stored rows. Run check.py to test your own regression.",
      "a k 10 1\na k 10 1",
      "Both requests return 1, with one row.",
    ],
    code: [
      "n then n space-separated IDs. Print the first repeated ID or null.",
      "4\n8 4 4 8",
      "4",
    ],
    window: [
      "n k then n values. Print the largest window sum.",
      "4 2\n2 -5 7 1",
      "8",
    ],
    graph: [
      "n m then m lines with a directed edge u v each. Print the hop count or -1.",
      "3 2\n0 1\n1 2",
      "2",
    ],
    leak: [
      "n m then n train IDs and m test IDs. Print the sorted, distinct overlap separated by spaces.",
      "3 3\n1 2 3\n3 4 2",
      "2 3",
    ],
    pairs: [
      "n target then n signed values. Print a 64-bit index pair count.",
      "4 3\n1 1 2 2",
      "4",
    ],
    prefix: [
      "n then n integers. Print the best nonempty contiguous sum.",
      "5\n-2 3 -1 4 -7",
      "6",
    ],
    pipeline: [
      "n then n lines with an entity and train or test. Print how many distinct entities appear on both sides.",
      "3\nA train\nA test\nB test",
      "1",
    ],
    coins: [
      "n total then n positive denominations. Print the fewest coins, or -1.",
      "3 11\n1 5 7",
      "3",
    ],
    meetings: [
      "n then n lines of start and end times. Print the maximum count of disjoint meetings.",
      "4\n1 3\n2 5\n3 4\n4 7",
      "3",
    ],
    period: [
      "Two positive integers. Print their least common multiple.",
      "12 18",
      "36",
    ],
  };
  const languages = { "Python 3": "python", "C++17": "cpp", "Java 17": "java" };
  const starters = {
    python: {
      "main.py":
        "import sys\nvalues = sys.stdin.read().split()\n# Read the input and print the answer.\n",
    },
    cpp: {
      "main.cpp":
        "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n  // Read from cin and write to cout.\n  return 0;\n}",
    },
    java: {
      "Main.java":
        "import java.util.*;\nclass Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    // Read the input and print the answer.\n  }\n}",
    },
  };
  const project = {
    "main.py":
      "from pipeline import count\nrows = [input().split() for _ in range(int(input()))]\nprint(count(rows))",
    "pipeline.py":
      "def count(rows):\n    seen = set()\n    leaks = 0\n    for user, split in rows:\n        if user in seen:\n            leaks += 1\n        seen.add(user)\n    return leaks",
    "check.py":
      "from pipeline import count\nassert count([('A','train'),('A','train')]) == 0\nprint('Regression passed')",
  };
  const is = (t) => !!languages[t.lang];
  function selectLang(t, name) {
    if (!specs[t.id] || name === t.lang) return;
    t.drafts ??= {};
    t.drafts[t.lang] = { edits: t.edits, custom: t.custom, file: t.file };
    const files =
      name === "JavaScript"
        ? practiceBank.tasks[t.id].files
        : t.id === "pipeline" && name === "Python 3"
          ? project
          : starters[languages[name]];
    if (!files) return;
    const prev = t.drafts[name];
    Object.assign(t, {
      lang: name,
      files,
      edits: prev?.edits || { ...files },
      file: prev?.file || Object.keys(files)[0],
      custom: prev?.custom,
      grade: null,
      run: "",
    });
  }
  function add(id, title, prompt, answer, probe, criteria) {
    practiceBank.tasks[id] = {
      id,
      title,
      prompt,
      answer,
      probe,
      criteria: criteria.split("|"),
      lang: "Python 3",
      files: id === "pipeline" ? project : starters.python,
      remoteOnly: true,
    };
  }
  add(
    "pipeline",
    "Ticket 412 · entity leakage",
    "An evaluation pipeline counts repeated users within one split as leaks. Fix the Python project, write a regression and explain why the previous metric was inflated. Up to 100,000 rows.",
    "Track distinct users in each split and return the intersection size. Reversing row order must not affect the result. Two training events for A alone should produce zero.",
    "How would you audit temporal leakage even if the two ID sets are disjoint?",
    "Use split membership|Deduplicate entities|Test repeated events",
  );
  add(
    "coins",
    "Exact fare",
    "You may reuse each coin indefinitely. Minimize the coin count for an exact total between 0 and 10,000. Up to 50 denominations.",
    "Set dp[0] to zero. For each positive amount take one plus the best reachable remainder. A greedy choice of 4 fails for 6 with coins 1, 3, 4. Time O(n × total), space O(total).",
    "Can you recover the chosen coins?",
    "Reachability|Optimal substructure|Zero amount",
  );
  add(
    "meetings",
    "Reserve a meeting room",
    "Select as many non-overlapping half-open intervals as possible for one room. Endpoints may touch. There may be 0 to 100,000 intervals with start < end.",
    "Sort by increasing end. Accept the next interval whose start is at least the last accepted end. Exchanging the first choice for the earliest ending compatible meeting cannot reduce options. O(n log n).",
    "What if meetings have different financial values?",
    "Sort by finish|Explain exchange argument|Handle equal endpoints",
  );
  add(
    "period",
    "Align two schedules",
    "Two jobs run every a and b minutes, starting now. Find the first positive minute when they run together. Both periods are between 1 and one billion.",
    "Use Euclid’s algorithm for the greatest common divisor g. Return (a/g) × b using 64-bit arithmetic. Runtime is logarithmic in the smaller period.",
    "How would you combine three periods safely?",
    "GCD|Overflow|Equal periods",
  );
  add(
    "checkout",
    "Ticket 617 · lost checkout response",
    "A retry creates a second order. Repair Orders.submit(user, key, amount). For each user and key return the same 1-based insertion ID on a retry. A changed amount must return the string conflict. Keep rows as a list of (user, key, amount) in insertion order. Concurrent requests must persist only once. Edit check.py so an assertion catches the original bug. Six behavior checks are worth 15% each. A regression that fails on the starter and passes on the reference earns 10%. Explain how to extend the fix to several processes.",
    "Protect lookup and insertion with the same lock. Store the ID and amount under a tuple of user and key. Across processes use a transaction and a unique constraint. A replay must return the stored result, while a different payload must leave state untouched.",
    "Which interleaving duplicates the order? How do you handle an ambiguous timeout after commit?",
    "Atomicity|Independent users|Retry safety|Detecting regression",
  );
  practiceBank.tasks.checkout.files = {
    "orders.py":
      "from time import sleep\n\nclass Orders:\n    def __init__(self):\n        self.rows = []\n\n    def submit(self, user, key, amount):\n        sleep(0.002)  # model a storage round trip\n        order = (user, key, amount)\n        self.rows.append(order)\n        return len(self.rows)\n",
    "check.py":
      'from orders import Orders\nstore = Orders()\nassert store.submit("A", "k", 10) == 1\n# Add an assertion for a retry after a lost response.\nprint("Regression passed")\n',
  };
  practiceBank.presets["Checkout incident"] = [
    ["Repair and test", 45, 100, "checkout"],
  ];
  practiceBank.roles["Full stack & DevOps"].push("checkout");
  practiceBank.variants.checkout = "ticket";
  practiceBank.presets["CP lab"] = [
    ["Number theory", 15, 20, "period"],
    ["Greedy", 25, 35, "meetings"],
    ["Dynamic programming", 35, 45, "coins"],
  ];
  practiceBank.presets["AI pipeline"] = [
    ["Diagnose", 15, 20, "audit"],
    ["Repair", 40, 55, "pipeline"],
    ["Evaluate", 20, 25, "rag"],
  ];
  practiceBank.roles["AI Engineer"].push("pipeline");
  practiceBank.roles["DSA & CP"].push("coins", "meetings", "period");
  function picker(t) {
    if (!specs[t.id]) return "";
    const langs = Object.keys(languages);
    if (!t.remoteOnly) langs.unshift("JavaScript");
    const [format, example, output] = specs[t.id];
    return (
      (["pipeline", "checkout"].includes(t.id)
        ? tag("Python project")
        : select("Language", "pxLanguage", langs, t.lang)) +
      (is(t)
        ? "<small>Uses the Cadence companion on this computer. Only the selected files and custom input go to a disposable Linux machine. On Android, connect to your computer with USB forwarding.</small><p>" +
          E(format) +
          '</p><pre class="pxOutput">' +
          E("Input\n" + example + "\nOutput\n" + output) +
          "</pre>"
        : "")
    );
  }
  async function run(t, full, custom) {
    const mode = custom ? "custom" : full ? "checks" : "sample";
    const body = {
      version: 1,
      id: t.id,
      lang: languages[t.lang],
      files: t.edits,
      mode,
      input: custom ? t.custom || specs[t.id][1] : "",
    };
    if (custom === "project" && t.id === "checkout") {
      body.mode = "regression";
      body.input = "";
    }
    if (custom === "project" && t.id === "pipeline") {
      body.files = { ...t.edits, "main.py": t.edits["check.py"] };
      body.input = "";
    }
    try {
      const r = await fetch("http://127.0.0.1:8769/v1/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Cadence-Run": "1" },
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(121000),
      });
      const data = await r.json();
      if (!r.ok || data.error || typeof data.output !== "string")
        return {
          error: data.error || "Runner unavailable. Your work is saved.",
        };
      return {
        remote: true,
        output: data.output.slice(0, 4000),
        grade:
          full &&
          Number.isFinite(data.grade) &&
          data.grade >= 0 &&
          data.grade <= 1
            ? data.grade
            : null,
      };
    } catch {
      return {
        error:
          "Cadence companion unavailable. Start the desktop runner or switch languages. Your draft is saved and this run is ungraded.",
      };
    }
  }
  return { is, picker, run, selectLang, specs };
})();
