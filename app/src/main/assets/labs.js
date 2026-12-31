"use strict";
// [input, upper bound, initial value, explanation, executable example]
const models = [
  [
    "Burst size",
    50,
    18,
    "A bucket starts with ten tokens. After half a second it gains five up to its limit. Six more requests then arrive. Watch how spare tokens carry over.",
    (n) => {
      let first = Math.min(10, n),
        second = Math.min(6, 15 - first);
      return { Admitted: first + second, Rejected: n + 6 - first - second };
    },
  ],
  [
    "Cache slots",
    6,
    3,
    "Read ABACADABAEAB. Hits move keys to the newest position. An overflowing cache evicts its oldest key first. Find the smallest cache that avoids repeated misses.",
    (n) => {
      let q = [],
        hits = 0;
      for (let k of "ABACADABAEAB") {
        if (q.includes(k)) {
          q.splice(q.indexOf(k), 1);
          hits++;
        }
        q.push(k);
        if (q.length > n) q.shift();
      }
      return { Hits: hits, Misses: 12 - hits };
    },
  ],
  [
    "Initial hosts",
    15,
    4,
    "Spread 1,200 keys evenly around a ring. A new node takes half of one existing interval. Compare the number of keys that move when the modulo divisor changes.",
    (n) => {
      let moves = 0;
      for (let i = 0; i < 1200; i++) if (i % n !== i % (n + 1)) moves++;
      return { "Modulo moves": moves, "Ring moves": Math.ceil(600 / n) };
    },
  ],
  [
    "Slow worker duration",
    12,
    5,
    "Send 30 jobs to three workers. Two take one tick per job. Compare the last completion time for round robin and scheduling the earliest free worker with known durations.",
    (n) => {
      let rr = [0, 0, 0],
        load = [0, 0, 0];
      for (let i = 0; i < 30; i++) {
        let j = load.indexOf(Math.min(...load));
        load[j] += j ? 1 : n;
        rr[i % 3] += i % 3 ? 1 : n;
      }
      return {
        "Round robin": Math.max(...rr),
        "Earliest free": Math.max(...load),
      };
    },
  ],
  [
    "Numeric ID",
    10000,
    3844,
    "Convert a sequence number into a short URL using 62 symbols. Repeated division yields the digits from right to left. Try 61, 62 and 3,844. Sequential links are guessable.",
    (n) => {
      let a = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
        v = n,
        s = "";
      while (v) {
        s = a[v % 62] + s;
        v = Math.floor(v / 62);
      }
      return { Decimal: String(n).length, ["Base62 • /" + s]: s.length };
    },
  ],
  [
    "Jobs per second",
    70,
    40,
    "Three consumers process ten jobs each per second. The graph covers ten seconds. A queue absorbs a brief spike but cannot stabilize sustained excess demand.",
    (n) => ({
      Arrivals: 10 * n,
      Processed: 10 * Math.min(n, 30),
      Waiting: 10 * Math.max(0, n - 30),
    }),
  ],
  [
    "Failures to open",
    10,
    3,
    "All ten serial calls would time out after two seconds. Once the breaker opens, subsequent requests fail fast. A later half-open probe can detect recovery.",
    (n) => ({ "Timed out": n, "Fast failures": 10 - n }),
  ],
  [
    "Bits per entry",
    16,
    6,
    "Estimate false positives among 1,000 absent keys with three independent uniform hashes. More bits reduce accidental matches. A positive result should trigger an exact lookup.",
    (n) => {
      let hits = Math.round(1000 * (1 - Math.exp(-3 / n)) ** 3);
      return { "False hits": hits, "True misses": 1000 - hits };
    },
  ],
  [
    "Worker pause in seconds",
    15,
    7,
    "A lease expires at second five. A replacement takes fencing token 2 at expiry. Storage should reject the old writer with token 1 when it returns after the handoff.",
    (n) => ({
      "Lease duration": 5,
      Pause: n,
      [n >= 5 ? "Rejected • late by" : "Accepted • spare"]: Math.abs(n - 5),
    }),
  ],
  [
    "Votes received",
    7,
    3,
    "Seven members elect a leader with four votes. Each member votes once per term, so two candidates cannot both win a majority in the same term.",
    (n) => ({ Votes: n, "Votes needed": Math.max(0, 4 - n) }),
  ],
  [
    "Durable records",
    12,
    9,
    "Of 12 writes, a checkpoint covers the first four durable records or fewer. Replay the durable suffix after a crash. Volatile writes are lost.",
    (n) => ({
      Checkpoint: Math.min(4, n),
      Replay: Math.max(n - 4, 0),
      Lost: 12 - n,
    }),
  ],
  [
    "Shards",
    10,
    4,
    "A single customer owns 400 writes. Spread 600 others evenly. Compare the busiest shard under customer and order partitioning. Splitting by order makes customer queries scatter.",
    (n) => ({
      "Customer key": 400 + Math.ceil(600 / n),
      "Order key": Math.ceil(1000 / n),
    }),
  ],
  [
    "Lost replies",
    20,
    6,
    "Twenty purchases succeed. Retry each missing reply exactly once. A durable operation key lets the receiver recognize a duplicate and replay its original result.",
    (n) => ({ "Blind charges": 20 + n, "With keys": 20 }),
  ],
  [
    "Events replayed",
    6,
    4,
    "Start with zero units and replay stock changes of +12, −4, +3, −1, −2 and +8. A snapshot shortens replay. Correct old mistakes with new events.",
    (n) => {
      let e = [12, -4, 3, -1, -2, 8].slice(0, n);
      return {
        Stock: e.reduce((a, b) => a + b, 0),
        Received: e.reduce((a, b) => a + Math.max(b, 0), 0),
      };
    },
  ],
  [
    "Gossip rounds",
    9,
    4,
    "One informed node starts a rumor. In this ideal schedule each informed host reaches a fresh peer every round. Repeated contacts slow real convergence.",
    (n) => ({
      Informed: Math.min(128, 2 ** n),
      Waiting: Math.max(0, 128 - 2 ** n),
    }),
  ],
  [
    "Location bits",
    18,
    9,
    "Alternate longitude and latitude splits starting with longitude. The chart shows cell dimensions in degrees. A nearby search must include neighbors across cell boundaries.",
    (n) => ({
      Longitude: 360 / 2 ** Math.ceil(n / 2),
      Latitude: 180 / 2 ** Math.floor(n / 2),
    }),
  ],
  [
    "Tree height",
    12,
    6,
    "Verifying one leaf against a trusted Merkle root requires one sibling digest per level in a balanced binary tree. Compare proof length with the number of leaves.",
    (n) => ({ Leaves: 2 ** n, Siblings: n }),
  ],
  [
    "Copies including leader",
    5,
    2,
    "A five-member Raft cluster commits an entry from its current term after three members persist it. Losing the majority blocks new commitments.",
    (n) => ({ Copies: n, "Required majority": 3 }),
  ],
  [
    "Replication lag in ms",
    800,
    300,
    "Read at 200 ms after an acknowledged write. A lagging replica may still show the old value. Pinning that session to the primary trades capacity for freshness.",
    (n) => ({ Lag: n, "Read delay": 200, "Stale for": Math.max(n - 200, 0) }),
  ],
  [
    "Simultaneous misses",
    50,
    16,
    "A popular key expires. Let one loader fetch it while others wait. Compare database queries with uncoordinated cache-aside loading. Bound waits if the loader fails.",
    (n) => ({ "Cache aside": n, "Single flight": 1 }),
  ],
  [
    "Edge hit rate (%)",
    100,
    85,
    "Of 1,000 requests, the edge serves hits and the origin handles misses. A high hit rate protects the origin. Plan for synchronized expiry and cold starts.",
    (n) => ({ Edge: 10 * n, Origin: 1000 - 10 * n }),
  ],
  [
    "Documents",
    6,
    4,
    "Index red bike, blue bike, red car, bike red, truck and small red bike. Intersect the two term posting lists to find documents containing both terms.",
    (n) => {
      let d = [
        "red bike",
        "blue bike",
        "red car",
        "bike red",
        "truck",
        "small red bike",
      ].slice(0, n);
      let ids = (w) => d.flatMap((s, i) => (s.includes(w) ? [i] : [])),
        a = ids("red"),
        b = ids("bike");
      return {
        Red: a.length,
        Bike: b.length,
        Both: a.filter((x) => b.includes(x)).length,
      };
    },
  ],
  [
    "Window width in seconds",
    10,
    5,
    "Bucket events at times 0,1,3,4,5,7,9,10,11. Each window includes its start and excludes its end. Boundary events enter the next window.",
    (n) => {
      let out = {};
      for (let t of [0, 1, 3, 4, 5, 7, 9, 10, 11]) {
        let a = Math.floor(t / n) * n,
          k = a + "–" + (a + n);
        out[k] = (out[k] || 0) + 1;
      }
      return out;
    },
  ],
  [
    "Search span in ms",
    160,
    120,
    "A gateway needs 15 ms, then waits for parallel inventory and search calls. Trace context joins these spans. Speeding up the shorter branch cannot shorten the critical path.",
    (n) => ({ Search: n, Inventory: 80, "End to end": 15 + Math.max(n, 80) }),
  ],
  [
    "Role level",
    3,
    1,
    "A viewer can read. An editor can also write. An owner can also delete. Enforce permissions at the server for each requested resource.",
    (n) => ({ Allowed: n, Denied: 3 - n }),
  ],
  [
    "Daily users in thousands",
    500,
    100,
    "Each daily user makes 40 requests. Divide by seconds per day, then allow a sixfold peak. Size against measured workload patterns before making purchases.",
    (n) => {
      let r = (n * 40000) / 86400;
      return { "Mean RPS": Math.ceil(r), "Peak RPS": Math.ceil(6 * r) };
    },
  ],
  [
    "Rows in thousands",
    500,
    60,
    "At 100 rows per page, compare a scan with a single cold index lookup. Model fanout 100 and one extra data page. Indexes add maintenance cost on writes.",
    (n) => ({
      "Scan pages": n * 10,
      "Indexed pages": Math.ceil(Math.log(n * 1000) / Math.log(100)) + 1,
    }),
  ],
  [
    "Concurrent buyers",
    15,
    4,
    "One ticket remains. Every buyer reads the same snapshot. A conditional decrement that checks available stock inside the write permits one successful claim.",
    (n) => ({ "Read then set": n, "Atomic claim": 1 }),
  ],
  [
    "Read quorum",
    5,
    2,
    "Writes reach three of five replicas. Read and write sets must overlap if their sizes sum to more than five. Overlap alone cannot guarantee linearizability.",
    (n) => ({ Reads: n, Writes: 3, "Minimum overlap": Math.max(n + 3 - 5, 0) }),
  ],
  [
    "Recovery minutes",
    120,
    30,
    "A 99.9% availability target over 30 days permits 43.2 minutes of downtime. Include detection, leader election and client recovery.",
    (n) => ({ Downtime: n, Budget: 43.2 }),
  ],
  [
    "Orders per customer",
    50,
    15,
    "Update a current address stored once versus one duplicated into every order. Compare touched records. Historical shipping snapshots may deliberately keep the original address.",
    (n) => ({ Normalized: 1, Denormalized: n }),
  ],
  [
    "DNS TTL in seconds",
    180,
    90,
    "A resolver caches at time zero and refreshes exactly at each expiry. The origin changes at second 30. Short TTLs raise lookup volume but can reduce staleness.",
    (n) => ({ TTL: n, "Stale interval": Math.ceil(30 / n) * n - 30 }),
  ],
  [
    "Arrivals in one second",
    500,
    210,
    "Workers can serve 150 requests. Keep 40 more in a bounded queue and reject the rest early to control waiting time.",
    (n) => ({
      Served: Math.min(n, 150),
      Queued: Math.min(40, Math.max(0, n - 150)),
      Rejected: Math.max(0, n - 190),
    }),
  ],
  [
    "Stop after step",
    4,
    3,
    "Create order, reserve stock, charge and confirm. Before confirmation each completed step needs a compensating action on failure. Persist each event in an outbox with its local change.",
    (n) => ({ Completed: n, Compensations: n === 4 ? 0 : n }),
  ],
  [
    "Messages sent",
    200,
    50,
    "Compare sample JSON payloads of 120 bytes with 64 binary bytes plus five bytes of gRPC framing. Encoding and schema determine real sizes. Headers are excluded.",
    (n) => ({ "JSON bytes": 120 * n, "Binary bytes": 69 * n }),
  ],
];

const bonus = [
  [
    "Big O",
    "Items",
    64,
    16,
    "Double the input to compare a binary search with a scan and a nested loop. Growth rates hide constant factors.",
    (n) => ({
      Binary: Math.ceil(Math.log2(n + 1)),
      Linear: n,
      Quadratic: n * n,
    }),
  ],
  [
    "Reservoir sampling",
    "Stream length",
    100,
    25,
    "Keep five samples from an unknown-length stream. Each arrival after five replaces a random slot with probability 5/i. A fixed seed makes this replayable.",
    (n) => {
      let r = [],
        s = 42;
      for (let i = 1; i <= n; i++) {
        s = (s * 16807) % 2147483647;
        let j = i <= 5 ? i - 1 : Math.floor((s / 2147483647) * i);
        if (j < 5) r[j] = i;
      }
      return Object.fromEntries(r.map((x, i) => ["Slot " + (i + 1), x]));
    },
  ],
  [
    "Turing machines",
    "Machine steps",
    7,
    3,
    "Increment unary 11111. Move right over each one. On the blank write one and halt. The head stays put after the final write.",
    (n) => ({
      Head: Math.min(n, 5),
      Steps: Math.min(n, 6),
      Ones: n >= 6 ? 6 : 5,
    }),
  ],
  [
    "Hash tables",
    "Buckets",
    16,
    5,
    "Place 32 even IDs by remainder. A shared factor between stride and bucket count can leave slots unused. Compare five and eight buckets.",
    (n) => {
      let c = Array(n).fill(0);
      for (let i = 0; i < 32; i++) c[(2 * i) % n]++;
      return Object.fromEntries(c.map((x, i) => ["Bin " + i, x]));
    },
  ],
  [
    "Memory allocation",
    "Bytes requested",
    48,
    25,
    "Separated holes of 8, 16 and 24 bytes total 48 bytes. First fit needs a contiguous hole and can fail despite enough free space.",
    (n) => ({
      Requested: n,
      "Hole selected": [8, 16, 24].find((x) => x >= n) || 0,
      "Total free": 48,
    }),
  ],
  [
    "Prompt caching",
    "Common prefix (%)",
    100,
    70,
    "Assume 2,000 input tokens and reusable blocks of 100. Keep shared instructions first to match longer prefixes. Output generation still costs work.",
    (n) => {
      let k = Math.floor(n / 5) * 100;
      return { Cached: k, Prefill: 2000 - k };
    },
  ],
  [
    "Quantization",
    "Bits per weight",
    16,
    8,
    "A million weights use less memory at lower precision but allow fewer distinct values. This estimate ignores metadata and per-group scales.",
    (n) => ({ "Original KB": 2000, "Packed KB": 125 * n }),
  ],
  [
    "Kubernetes probes",
    "Startup time (s)",
    90,
    42,
    "Probe startup every five seconds starting at five. Six consecutive failures trigger a restart. Readiness controls traffic and liveness can restart a hung process.",
    (n) => ({ Startup: n, Allowance: 30 }),
  ],
  [
    "API gateway & quotas",
    "Requests per second",
    500,
    240,
    "Verify caller identity, then check the shared 200/s quota before forwarding. Per-worker counters can overshoot a global limit.",
    (n) => ({ Forwarded: Math.min(n, 200), Throttled: Math.max(n - 200, 0) }),
  ],
  [
    "WebSockets, SSE & polling",
    "Clients",
    5000,
    1000,
    "A five-second poll repeats during silence. Compare one push per minute per client. SSE streams server events and WebSockets allow both directions.",
    (n) => ({ "Poll requests": 12 * n, "Push messages": n }),
  ],
  [
    "Kafka partitions & consumer groups",
    "Consumers",
    12,
    4,
    "Six ordered partitions feed one consumer group. Each partition belongs to one member at a time. Adding consumers beyond six cannot improve parallelism.",
    (n) => ({ Working: Math.min(6, n), Idle: Math.max(0, n - 6) }),
  ],
  [
    "Pub/sub & fan-out",
    "Subscribers",
    15,
    4,
    "Independent subscriptions each receive all 100 events. Competing workers share one subscription and divide the same events. Ignore retries here.",
    (n) => ({ Broadcast: n * 100, Competing: 100 }),
  ],
  [
    "Batch vs stream",
    "Batch interval (s)",
    60,
    20,
    "Uniform arrivals wait an average of half a batch interval. Streaming can reduce delay but must manage incremental state.",
    (n) => ({ "Mean wait": n / 2, "Maximum wait": n }),
  ],
  [
    "Connection pools & backpressure",
    "Concurrent queries",
    120,
    70,
    "A pool lends 20 connections. Cap the wait list at 30 to bound memory growth. Include every app replica when sizing the pool.",
    (n) => ({
      Running: Math.min(n, 20),
      Waiting: Math.max(0, Math.min(n - 20, 30)),
      Rejected: Math.max(n - 50, 0),
    }),
  ],
  [
    "Retry storms & jitter",
    "Attempts per layer",
    5,
    3,
    "Three nested services retry a persistent error independently. Attempt counts multiply. Retry at one layer and randomize delays within a deadline.",
    (n) => ({ Nested: n ** 3, "Single layer": n }),
  ],
  [
    "Timeouts & bulkheads",
    "Blocked requests",
    50,
    32,
    "Isolate slow exports in 20 of 50 slots. Compare capacity available for checkout with a shared pool. Reservations trade utilization for isolation.",
    (n) => ({ Shared: 50 - n, Reserved: 30 }),
  ],
  [
    "Cache invalidation",
    "TTL in seconds",
    90,
    30,
    "Cache a price at t=0. The price changes at second four. Compare expiry with successful invalidation delivered one second later. Consider this one cached entry only.",
    (n) => ({
      Expiry: Math.max(n - 4, 0),
      Invalidate: Math.min(1, Math.max(n - 4, 0)),
    }),
  ],
  [
    "Write-through vs write-back",
    "Repeated updates",
    120,
    60,
    "A buffer coalesces writes to one key and flushes every 20 updates and at the end. The pending tail needs durable protection.",
    (n) => ({ "Write through": n, "Write back": Math.ceil(n / 20) }),
  ],
  [
    "B+ trees vs LSM trees",
    "Sorted runs",
    12,
    5,
    "On a miss without filters a log-structured store may check every sorted run. Compaction merges runs, reducing probes but increasing write amplification.",
    (n) => ({ Runs: n, Compacted: 1, "Tree levels": 3 }),
  ],
  [
    "MVCC & snapshots",
    "Read timestamp",
    15,
    7,
    "Versions commit at 1, 5, 8 and 13. Select the newest commit no later than the snapshot timestamp. Old readers delay reclamation.",
    (n) => ({
      Snapshot: n,
      Visible: Math.max(...[1, 5, 8, 13].filter((t) => t <= n)),
    }),
  ],
  [
    "Two-phase commit",
    "Yes votes",
    5,
    4,
    "All five participants must durably prepare to commit. One no vote aborts. Coordinator failure after preparation can block participants.",
    (n) => ({ Yes: n, No: 5 - n }),
  ],
  [
    "CQRS & materialized views",
    "Commands/s",
    120,
    75,
    "A write model emits one event per command. A read model projects 60 events per second. Observe backlog after ten seconds and consider stale queries.",
    (n) => ({
      Events: n * 10,
      Projected: Math.min(60, n) * 10,
      Pending: Math.max(n - 60, 0) * 10,
    }),
  ],
  [
    "Change data capture",
    "Retention (min)",
    60,
    18,
    "Resume a change stream after a 25-minute outage. If the source discarded required log records, rebuild a snapshot at a safe offset.",
    (n) => ({
      Retention: n,
      Outage: 25,
      "Missing minutes": Math.max(25 - n, 0),
    }),
  ],
  [
    "Object storage & multipart upload",
    "Part size (MB)",
    100,
    25,
    "A 500 MB video loses one full part. With multipart upload retry just that part. Collect the part IDs and finalize the object once.",
    (n) => ({ "Whole retry": 500, "Part retry": n }),
  ],
  [
    "Video streaming & adaptive bitrate",
    "Bandwidth (Mbps)",
    20,
    5,
    "Select the highest rendition below 80% of available throughput. Four seconds of video should download before playback drains the buffer.",
    (n) => ({
      Link: n,
      Selected: [0.5, 1, 2, 4, 8, 12].filter((x) => x <= n * 0.8).pop(),
    }),
  ],
  [
    "Spatial search & ride matching",
    "Radius in km",
    10,
    3,
    "First fetch grid cells around the rider, then filter exact distances. At four drivers per square kilometer doubling radius quadruples candidates.",
    (n) => ({ Circle: Math.round(Math.PI * n * n * 4), Square: 16 * n * n }),
  ],
  [
    "Vector search & RAG",
    "Retrieved passages",
    20,
    6,
    "Keep 1,024 of 4,096 tokens for instructions and response. Each retrieved passage adds 320 tokens. Rerank or truncate when context runs out.",
    (n) => ({ Demand: 320 * n, Budget: 3072 }),
  ],
  [
    "Graph databases",
    "Hops",
    5,
    2,
    "Traverse ten neighbors per person assuming no overlap. Real graphs revisit nodes. Track visited IDs, bound depth and precompute popular paths.",
    (n) => ({ Previous: 10 ** (n - 1), Frontier: 10 ** n }),
  ],
  [
    "OAuth & session expiry",
    "Lifetime (min)",
    60,
    10,
    "A resource server checks audience, expiry and permissions. A token issued at minute zero may survive logout at minute five without revocation checks.",
    (n) => ({ Lifetime: n, "After logout": Math.max(0, n - 5) }),
  ],
  [
    "Observability & tail latency",
    "Parallel calls",
    100,
    10,
    "Each independent call has a 1% chance of being slow. The page waits for all calls. Subtract the probability of all calls being fast from one.",
    (n) => {
      let fast = 0.99 ** n * 100;
      return { "Fast %": fast, "Slow %": 100 - fast };
    },
  ],
  [
    "Canary & blue-green releases",
    "Canary share (%)",
    100,
    5,
    "The canary fails 8% of requests and the old version fails 1%. Compare expected errors across 10,000 requests. Check version-specific rates before promotion.",
    (n) => ({ "New errors": 8 * n, "Old errors": 100 - n }),
  ],
  [
    "Autoscaling & cold starts",
    "Warmup (s)",
    90,
    30,
    "Traffic doubles from 300 to 600/s. Capacity grows to 700/s after warmup. Each warmup second adds 300 jobs and takes three more seconds to drain.",
    (n) => ({ Warmup: n, Drain: 3 * n }),
  ],
  [
    "Disaster recovery • RPO / RTO",
    "Lag (s)",
    120,
    60,
    "At 50 updates per second, a failed region risks every unreplicated update. RPO limits tolerable lost time and RTO limits recovery duration. Compare a 30-second RPO.",
    (n) => ({ "Exposed writes": 50 * n, "Target maximum": 1500 }),
  ],
  [
    "Serverless economics",
    "Active hours/day",
    24,
    4,
    "A fixed worker costs 12 units per day. Functions at this load cost one unit per active hour. Find the crossover before considering cold starts.",
    (n) => ({ Function: n, Fixed: 12 }),
  ],
  [
    "OLTP vs OLAP",
    "Reports",
    20,
    10,
    "A hundred writes cost one unit each. Reports cost 20 units each on the primary. A warehouse isolates analytical work but depends on ingestion freshness.",
    (n) => ({ "Shared load": 100 + n * 20, "Isolated load": 100 }),
  ],
  [
    "Microservices vs monolith",
    "Serial calls",
    15,
    5,
    "The same logic takes 20 ms locally. Each serial network boundary adds 3 ms. Distribution can improve release independence while increasing latency.",
    (n) => ({ Local: 20, Distributed: 20 + n * 3 }),
  ],
  [
    "Watermarks & late data",
    "Lateness (s)",
    20,
    4,
    "The newest event timestamp is 25. The watermark trails it by the selected delay. Finalize the 0–20 second window when the watermark reaches 20.",
    (n) => ({ Watermark: 25 - n, Boundary: 20 }),
  ],
  [
    "Pagination • cursor vs offset",
    "Page number",
    100,
    25,
    "An offset query skips previous pages. A cursor seeks from a unique ordered key. Compare rows read with 20 records per page after the seek.",
    (n) => ({ Offset: n * 20, Cursor: 20 }),
  ],
  [
    "Leaderboards & sorted sets",
    "Players",
    10000,
    5000,
    "A sorted index on score and player ID updates a logarithmic path. A plain list may scan everyone. Tie-break equal scores deterministically.",
    (n) => ({ List: n, Index: Math.ceil(Math.log2(n + 1)) }),
  ],
  [
    "Dead-letter queues",
    "Poison messages (%)",
    25,
    5,
    "Among 100 jobs invalid ones always fail. Cap them at three attempts and park them for inspection and controlled replay.",
    (n) => ({ Completed: 100 - n, Parked: n, Retries: n * 2 }),
  ],
];
bonus.push(
  [
    "Distributed IDs • Snowflake",
    "Sequence bits",
    16,
    12,
    "Split an ID into time, worker and sequence fields. Each extra sequence bit doubles IDs per worker per millisecond. Ensure worker IDs are unique and handle clock rollback.",
    (n) => ({ "One worker": 2 ** n, "Eight workers": 8 * 2 ** n }),
  ],
  [
    "Logical clocks",
    "Remote timestamp",
    40,
    12,
    "A local Lamport clock reads 10. On message receipt take the larger timestamp and advance once. Causal order implies increasing timestamps, but the converse need not hold.",
    (n) => ({ Local: 10, Remote: n, Received: Math.max(10, n) + 1 }),
  ],
  [
    "CRDT counters",
    "Local increments",
    50,
    15,
    "Two replicas track their own monotonic components. An older snapshot included five remote increments, now seven. Merge using the maximum per component to avoid counting the same events twice.",
    (n) => ({ Naive: n + 5 + 7, Merged: n + Math.max(5, 7) }),
  ],
  [
    "Synchronous vs async replication",
    "Replica RTT (ms)",
    200,
    40,
    "Assume a five-millisecond primary flush, followed by one round trip and five milliseconds to flush remotely. Local acknowledgment is faster but risks losing acknowledged writes on failover.",
    (n) => ({ "Local ack": 5, "Remote ack": 10 + n }),
  ],
  [
    "Read repair & anti-entropy",
    "Stale replicas",
    10,
    4,
    "Ten replicas hold a versioned record. A read reaches two stale copies at most and one up-to-date source in the model. A background reconciliation pass also handles cold keys.",
    (n) => {
      let stale = Math.min(n, 9);
      return {
        Before: stale,
        "After read repair": Math.max(stale - 2, 0),
        "After full sync": 0,
      };
    },
  ],
  [
    "Distributed cache • Redis",
    "Keys in thousands",
    500,
    100,
    "Each key-value pair needs 600 data bytes and an estimated 80 bytes of metadata. Provision another copy for failover. Eviction and persistence need their own headroom.",
    (n) => ({
      "Raw MB": n * 0.6,
      "Primary MB": n * 0.68,
      "With replica": n * 1.36,
    }),
  ],
  [
    "Hot keys & request coalescing",
    "Readers per second",
    2000,
    800,
    "A hot item attracts simultaneous requests during a 100 ms reload. Estimate arrivals at a constant rate. One shared refresh can protect the database.",
    (n) => ({ "Independent fills": Math.ceil(n / 10), "Coalesced fill": 1 }),
  ],
  [
    "Write amplification",
    "Compaction passes",
    10,
    3,
    "Write one 10 MB batch to a log and a sorted file. Each full compaction pass rewrites another 10 MB here. Real overlap and compression change amplification.",
    (n) => ({ "Logical MB": 10, "Physical MB": 10 * (2 + n) }),
  ],
  [
    "Connection reuse & TLS",
    "Requests",
    30,
    8,
    "Compare separate TCP and TLS handshakes with a reusable connection. Assume two setup round trips per new connection and a 30 ms RTT, excluding payload and server work.",
    (n) => ({ "Separate setup ms": 60 * n, "Reused setup ms": 60 }),
  ],
  [
    "HTTP/2 multiplexing",
    "Parallel resources",
    36,
    18,
    "Assume six HTTP/1.1 connections, no pipelining, identical 60 ms responses and enough bandwidth for all HTTP/2 streams. Multiplexing can reduce waves of requests.",
    (n) => ({ "HTTP/1.1 ms": Math.ceil(n / 6) * 60, "HTTP/2 ms": 60 }),
  ],
  [
    "REST vs GraphQL",
    "Fields requested",
    20,
    6,
    "A fixed REST response has 20 equal-size fields. A GraphQL selection requests only the required fields. Account for server-side joins and query cost limits separately.",
    (n) => ({ "Fixed bytes": 2000, "Selected bytes": 100 * n }),
  ],
  [
    "N+1 query problem",
    "Users on a page",
    100,
    25,
    "Fetching each user's posts separately needs a query per user after loading the page. Group IDs into one parameterized batch to avoid repeated round trips.",
    (n) => ({ Lazy: 1 + n, Batched: 2 }),
  ],
  [
    "Webhooks & duplicate delivery",
    "Redeliveries",
    25,
    5,
    "A provider retries one notification after timeouts. Persist the event ID with its effects and acknowledge after commit. This prevents repeated application of the same event.",
    (n) => ({ Deliveries: n + 1, "Unique effects": 1 }),
  ],
  [
    "Exactly-once effects & offsets",
    "Records per batch",
    100,
    30,
    "A consumer crashes after writing a full batch but before advancing its offset. Replay can apply a batch twice unless effects are deduplicated or committed atomically with position.",
    (n) => ({ "Blind writes": 2 * n, Deduplicated: n }),
  ],
  [
    "Queue visibility timeout",
    "Job duration (s)",
    120,
    42,
    "A job becomes visible again every 30 seconds until acknowledged. Assume immediate reclamation and completion before renewal on exact boundaries. Heartbeats extend the lease.",
    (n) => ({ "Possible starts": Math.ceil(n / 30), "With renewal": 1 }),
  ],
  [
    "DNS routing & multi-region latency",
    "Mumbai users (%)",
    100,
    65,
    "Mumbai traffic takes 25 ms locally and 170 ms to a remote region. Other users take 35 ms at that remote region. Compare weighted mean RTT under one region and regional routing.",
    (n) => ({
      "Remote only": (n * 170 + (100 - n) * 35) / 100,
      Regional: (n * 25 + (100 - n) * 35) / 100,
    }),
  ],
  [
    "Chat delivery & offline sync",
    "Offline minutes",
    120,
    12,
    "A conversation receives five messages per minute. Retain 300 recent messages in memory and use a durable sequence cursor for the remainder. Track acknowledgments per device.",
    (n) => ({
      Pending: 5 * n,
      Recent: Math.min(300, 5 * n),
      Archive: Math.max(0, 5 * n - 300),
    }),
  ],
  [
    "News feed • fan-out on write vs read",
    "Followers (thousands)",
    100,
    25,
    "One publish can write one reference to every feed or save a single post for readers to pull. Compare operations if ten percent read. Hybrid feeds avoid celebrity write storms.",
    (n) => ({ "Push copies": n * 1000, "Pull lookups": n * 100 }),
  ],
  [
    "Autocomplete & prefix tries",
    "Prefix length",
    8,
    3,
    "A trie walks one edge per symbol. Cache a top-ten list at each prefix for fast suggestions. Compare lookup work with scanning 1,000 candidates in this illustrative worst case.",
    (n) => ({ "Scan checks": 1000 * n, "Trie steps": n + 10 }),
  ],
  [
    "Web crawler scheduling",
    "Hosts",
    50,
    12,
    "A polite crawler permits one fetch per host every two seconds and has 20 workers taking one second per request. Rate is limited by whichever bound is tighter.",
    (n) => ({
      "Host limit": n / 2,
      Workers: 20,
      "Pages per sec": Math.min(n / 2, 20),
    }),
  ],
  [
    "Notification service",
    "Recipients",
    10000,
    5000,
    "A broadcast uses one push and one email per recipient. Batch push calls in groups of 500, track delivery keys per channel and honor opt-outs before enqueueing.",
    (n) => ({ "Push calls": Math.ceil(n / 500), "Email jobs": n }),
  ],
  [
    "Ticket booking • expiring holds",
    "Active holds",
    100,
    35,
    "A venue has 100 seats and 30 confirmed bookings. Conditional holds prevent overbooking. Release unconfirmed holds on expiry and recheck ownership when payment arrives.",
    (n) => ({
      Confirmed: 30,
      Held: Math.min(70, n),
      Available: Math.max(0, 70 - n),
    }),
  ],
  [
    "Payment ledger & settlement",
    "Transfer amount",
    1000,
    300,
    "Move units between two balances in a single atomic ledger operation. Starting balances are 1,000 and 200. The conserved total is a useful reconciliation invariant.",
    (n) => ({ Sender: 1000 - n, Receiver: 200 + n, Total: 1200 }),
  ],
  [
    "File sync & block deduplication",
    "Changed blocks",
    100,
    6,
    "A file consists of 100 four-megabyte chunks. When a local edit changes only some blocks, upload the changed chunks then publish the new version manifest.",
    (n) => ({ "Full MB": 400, "Delta MB": 4 * n }),
  ],
  [
    "Inference batching & GPU capacity",
    "Batch size",
    32,
    8,
    "Assume 12 ms setup and two milliseconds per input on one accelerator. Batching amortizes setup but adds waiting time while a batch fills. Compare steady-state throughput in requests per second.",
    (n) => ({ Unbatched: 1000 / 14, Batched: (1000 * n) / (12 + 2 * n) }),
  ],
);

const topics = mastery.units
  .slice(0, 35)
  .map((u, i) => [u.title, ...models[i]])
  .concat(bonus);

// Select a pattern to resolve the incident. Each entry also points to a relevant local experiment.
const incidents = [
  "26|A small API expects 8,000 users. What determines worker count?|Measure peak requests and sustainable worker throughput.",
  "71|Orders vanish when workers are replaced.|Move persistent state out of ephemeral processes.",
  "4|One node saturates while three sit idle.|Distribute traffic to healthy workers.",
  "20|Repeated catalogue reads exhaust SQL.|Cache popular records with bounded expiry.",
  "21|Static images dominate requests while emails stall checkout.|Cache images at the edge and enqueue receipts.",
  "59|Replacing a worker removes product photos.|Keep objects in durable shared storage.",
  "30|One crash overloads the remaining fleet.|Reserve spare capacity in independent failure domains.",
  "33|A booking rush exceeds a payment quota.|Shed excess work early to protect admitted requests.",
  "12|Read replicas did not relieve write saturation.|Partition write ownership across primaries.",
  "12|One shop generates half the orders.|Subpartition the hot shop by order ID.",
  "12|Buyers always request their own order history.|Group orders by customer and sort by time.",
  "31|Each cart is accessed by customer ID with no joins.|A managed key-value store can partition these independent keys.",
  "47|Billing and analytics both need every order.|Publish to independent subscriptions.",
  "22|Text searches scan the full catalogue.|Map tokens to document IDs before ranking.",
  "13|A payment reply vanishes on a mobile network.|Retry with the original operation identifier.",
  "7|Optional suggestions hang the checkout page.|Bound calls, open a breaker and fall back.",
  "45|Millions of chat users are mostly idle.|Push updates over long-lived connections.",
  "69|A job runs for seconds each morning.|Compare on-demand execution with idle fleet costs.",
  "62|Users paraphrase help articles.|Retrieve by semantic similarity and enforce access controls.",
  "48|Invoicing coincides with peak ordering.|Schedule batch work off peak and limit its concurrency.",
  "23|Sensor events arrive late.|Use event-time windows and set a lateness policy.",
  "28|Money moves between records with strict invariants.|Commit related changes within a transaction.",
  "63|Suggest friends of friends.|Bound a two-hop graph traversal and exclude existing links.",
  "64|Client code holds a database password.|Rotate it, keep credentials server-side and authorize operations.",
  "68|Readers on other continents experience high latency.|Place regional copies near readers and specify freshness.",
  "26|An interview begins with a vague chat product brief.|Clarify scale and guarantees before choosing technology.",
  "26|Morning traffic breaks a system sized on daily averages.|Estimate a peak multiplier and reserve headroom.",
  "73|Inserts shift rows on successive feed pages.|Use an ordered cursor with a unique tie-breaker.",
  "19|An edited address reverts for several seconds.|Pin reads to the primary until a replica catches up.",
  "3|Adding a server moves nearly every cached key.|Use stable ring intervals to limit reassignment.",
  "34|Payment fails after inventory is reserved.|Compensate by releasing reserved inventory.",
  "30|How much downtime can a monthly availability target tolerate?|Translate the target into an error budget.",
  "68|An accidental delete reached every replica.|Recover from a tested point-in-time backup.",
  "29|How many copies must a read contact to intersect a write?|Compare read and write set sizes with the replica count.",
  "43|A slow boot triggers a restart loop.|Give startup its own probe allowance.",
  "45|Browsers need one-way score updates.|A server-sent event stream avoids repeated polling.",
  "20|A popular entry expires simultaneously for every reader.|Coalesce concurrent fills by key.",
  "67|Provisioning takes a minute before a scheduled sale.|Prewarm enough workers before launch.",
  "50|Clients reconnect in synchronized waves.|Add bounded randomized delay to retries.",
  "50|Every layer retries a persistent failure.|Assign the retry budget to one layer.",
  "33|Ranking failures block the entire feed.|Serve a simpler chronological result under pressure.",
  "66|A binary fails on some hosts.|Deploy a small canary and compare error rates.",
  "10|A partition isolates yesterday’s leader.|Require a majority and fence stale writers.",
  "44|An API supplier limits aggregate calls.|Share the outbound quota across all replicas.",
  "51|Large exports consume all processing slots.|Reserve independent pools for interactive work.",
  "66|Production dependencies differ from test.|Roll out identical pinned artifacts and validate configuration.",
  "43|An optional dependency removes all frontends from rotation.|Separate process health from optional dependency status.",
  "66|One malformed configuration spreads globally.|Validate rules and stage the rollout by region.",
  "68|Disaster recovery depends on identity in the failed region.|Make the recovery path independently operable.",
  "60|Millions watch the same premiere.|Share reusable video renditions across edge caches.",
  "33|Browsing activity overwhelms payments.|Reserve capacity for checkout.",
  "1|A flash sale starts with everyone refreshing.|Bound admission at the edge.",
  "61|Dinner dispatch needs nearby drivers.|Refresh a spatial index and filter by exact distance.",
  "59|Every photo needs several resolutions.|Produce durable variants once and reuse them.",
  "41|AI requests share long instructions.|Keep reusable prefix tokens in the same order.",
  "67|Launch-night traffic overwhelms sign-in.|Prewarm and load-test the entire login path.",
  "12|Worldwide gamers need nearby opponents.|Partition matchmaking by region and gradually widen searches.",
  "21|A goal sends viewers back to the same replay.|Cache immutable video chunks near viewers.",
  "13|A phone resends a transfer on reconnect.|Deduplicate by a durable transfer ID.",
  "34|A payment commits and the event publisher crashes.|Write an outbox event inside the payment transaction.",
  "59|An upload finished but playback fails.|Expose processing status until renditions pass validation.",
  "46|Messages must remain ordered within each conversation.|Use the conversation ID as the partition key.",
  "28|Two customers both reserved the final seat.|Enforce a unique claim in a transaction.",
  "61|Two dispatchers see the same nearby driver.|Claim availability atomically after filtering by location.",
  "47|A score change should reach every region.|Give each interested region an independent subscription.",
  "56|A two-database debit and credit must agree.|For compatible participants coordinate a durable atomic commit.",
  "51|Fraud checks have a tight deadline.|Precompute features and bound service waits.",
  "74|Players request rank after every round.|Update an ordered score index with a stable tie-breaker.",
  "23|Devices replay old measurements after reconnecting.|Deduplicate by event ID and group by device time.",
  "57|A viral article serializes all view increments.|Aggregate striped counters into a read projection.",
  "68|A global sale loses a region.|Test standby capacity and transfer write ownership safely.",
  "62|Ranking every video for each user costs too much.|Retrieve a candidate set before reranking.",
  "14|Investigate an unexplained payout discrepancy.|Replay immutable ledger entries and corrections.",
  "32|A client cannot resolve a hostname.|Check DNS records and cached answers first.",
  "4|Changing workers signs users out.|Share sessions or verify portable credentials.",
  "27|Queries filter by tenant and then sort by time.|Index the tenant followed by timestamp.",
  "54|Random writes saturate disk seeks.|Buffer updates and flush sorted runs.",
  "18|An isolated Raft leader receives new writes.|Wait for the required majority before confirming.",
  "28|An order must never exist without its items.|Commit the header and lines together.",
  "28|Two buyers observe one unit remaining.|Use a conditional decrement and verify affected rows.",
  "9|Transfers acquire the same two locks in opposite order.|Acquire locks consistently by account ID.",
  "9|A paused worker wakes after losing its lease.|Reject stale fencing tokens at storage.",
  "2|A one-off scan evicts popular cache entries.|Bypass low-reuse scans or apply admission control.",
  "51|A synchronous report starves API traffic.|Route exports through a bounded separate pool.",
  "1|Traffic doubles across fixed time boundaries.|Apply a sliding window across adjacent intervals.",
  "1|Several dashboard panels legitimately load together.|Allow a short burst funded by saved tokens.",
  "35|Old mobile clients break when APIs change.|Preserve field meanings and version incompatible changes.",
  "25|A logged-in user accesses another tenant’s invoice.|Authorize access to that specific resource.",
  "24|One request in a hundred stalls.|Propagate trace context and inspect high-percentile spans.",
].map((x) => x.split("|"));

const labs = (() => {
  let section = "Topics",
    kind = "",
    index = 0,
    panel = "Run",
    filename = "",
    query = "",
    fromCase = -1;
  const scores = () => db.designStats || (db.designStats = {});
  const storeScore = (key, value) => {
    scores()[key] = value;
    save();
  };
  const title = (i) => topics[i][0];
  const done = (i) => !!db.learn["System lab " + (i + 1)];
  const chapter = () =>
    kind === "case"
      ? mastery.units[35 + index]
      : kind === "topic" && index < 35
        ? mastery.units[index]
        : null;
  function refresh() {
    render();
    window.scrollTo(0, 0);
  }
  function open(type, i, origin = -1) {
    kind = type;
    index = i;
    filename = "";
    fromCase = origin;
    panel = type === "topic" ? "Run" : "Read";
    if (type === "topic") storeScore("last", i);
    refresh();
  }
  function back() {
    if (!kind) return false;
    if (fromCase >= 0) {
      open("drill", fromCase);
      return true;
    }
    kind = "";
    refresh();
    return true;
  }
  function chart(vals) {
    const max = Math.max(0.00001, ...Object.values(vals));
    return Object.entries(vals)
      .map(
        ([k, v]) =>
          '<div class="lxbar"><span>' +
          E(k) +
          '</span><i><b style="width:' +
          (100 * v) / max +
          '%"></b></i><strong>' +
          Number(v.toFixed(3)).toLocaleString("en-IN") +
          "</strong></div>",
      )
      .join("");
  }
  function run() {
    const [name, label, max, init, desc, fn] = topics[index];
    const value = scores()["v" + index] || init;
    return (
      '<section class="lxsplit"><div class="card stack"><div class="eyebrow">Experiment ' +
      pad(index + 1) +
      "</div><p>" +
      E(desc) +
      "</p><label>" +
      E(label) +
      ' <b id="lxnum"></b><input type="range" id="lxinput" min="1" max="' +
      max +
      '" value="' +
      Number(value) +
      '"></label><div class="actions">' +
      [
        ["Minimum", 1],
        ["Reset", init],
        ["Maximum", max],
      ]
        .map(([s, n]) =>
          btn(
            s,
            () => {
              let slider = $("#lxinput");
              slider.value = n;
              slider.oninput();
              slider.onchange();
            },
            "soft",
          ),
        )
        .join("") +
      '</div></div><div class="lxscreen"><div class="eyebrow">Live result</div><div id="lxout" aria-live="polite"></div><small>Illustrative model · values update locally</small></div></section>' +
      '<div class="card stack"><h3>Follow the calculation</h3><p>The input <code>n</code> represents ' +
      E(label.toLowerCase()) +
      '. The function returns the values plotted above. Compare the low and high settings, then explain what changed.</p><pre class="lxcode" id="lxsample"></pre><div class="actions">' +
      btn(
        "View model code",
        () => {
          panel = "Code";
          refresh();
        },
        "primary",
        "code",
      ) +
      btn(
        "Ask tutor",
        () =>
          startChat(
            "Walk me through this model with a worked example, the main trade-off and one interview follow-up.",
            name,
            desc + "\n" + $("#lxsample").textContent + "\n" + String(fn),
          ),
        "soft",
        "ai",
      ) +
      "</div></div>"
    );
  }
  function mount() {
    if ($("#lab")) simulation();
    let slider = $("#lxinput");
    if (slider) {
      slider.oninput = () => {
        const n = +slider.value,
          values = topics[index][5](n);
        $("#lxnum").textContent = " · " + n;
        $("#lxout").innerHTML = chart(values);
        guide.update(n);
        $("#lxsample").textContent =
          "model(" + n + ")  →  " + JSON.stringify(values, null, 2);
      };
      slider.onchange = () => storeScore("v" + index, +slider.value);
      slider.oninput();
    }
    let search = $("#lxfind");
    if (search) {
      search.oninput = () => {
        query = search.value;
        let count = 0;
        document.querySelectorAll(".lxitem").forEach((el) => {
          el.hidden = !el.textContent
            .toLowerCase()
            .includes(query.toLowerCase().trim());
          if (!el.hidden) count++;
        });
        $("#lxcount").textContent = count + " results";
      };
      search.oninput();
    }
  }
  function code(u) {
    let files = Object.assign(
      {},
      kind === "topic"
        ? {
            "model.js":
              "const model = " +
              String(topics[index][5]) +
              ";\nconsole.log(model(" +
              (+scores()["v" + index] || topics[index][3]) +
              "));",
          }
        : {},
      u?.files || {},
    );
    const key = filename || Object.keys(files)[0],
      src = files[key];
    return (
      '<section class="card stack"><div class="actions">' +
      Object.keys(files)
        .map((f) =>
          btn(
            f,
            () => {
              filename = f;
              refresh();
            },
            key === f ? "primary" : "soft",
          ),
        )
        .join("") +
      "</div><p>" +
      E(
        key === "model.js"
          ? topics[index][4]
          : "Read the demo first, then the implementation and its tests. Python files are for study and copying. Interactive examples use JavaScript in the Topics section.",
      ) +
      '</p><div class="actions">' +
      btn(
        "Copy code",
        () => {
          Device.copy(src);
          notice("Copied " + key);
        },
        "soft",
      ) +
      btn(
        "Explain with tutor",
        () =>
          startChat(
            "Explain the functions in this file, trace a small input, and point out limitations.",
            key,
            src,
          ),
        "soft",
        "ai",
      ) +
      '</div><pre class="lxcode">' +
      E(src) +
      "</pre></section>"
    );
  }
  function quiz(u) {
    return (
      '<div class="stack">' +
      u.quiz
        .map(([q, options, correct, explanation], j) => {
          let key = "q" + index + "-" + j,
            pick = scores()[key];
          return (
            '<section class="card stack"><div class="eyebrow">Question ' +
            (j + 1) +
            " / " +
            u.quiz.length +
            "</div><h3>" +
            E(q) +
            "</h3>" +
            options
              .map((o, k) =>
                btn(
                  o,
                  () => {
                    storeScore(key, k);
                    render();
                  },
                  pick === k ? (k === correct ? "lxright" : "lxwrong") : "soft",
                ),
              )
              .join("") +
            (pick == null
              ? ""
              : "<p><b>" +
                (pick === correct ? "Correct. " : "Try again. ") +
                "</b>" +
                E(explanation) +
                "</p>") +
            "</section>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function flash(u) {
    return (
      '<div class="stack">' +
      u.cards
        .map(
          ([q, a], i) =>
            '<details class="card lxflip"><summary>' +
            pad(i + 1) +
            "   " +
            E(q) +
            "</summary><p>" +
            E(a) +
            "</p></details>",
        )
        .join("") +
      "</div>"
    );
  }
  function read(u) {
    return (
      '<article class="card lxread">' +
      (u.pic
        ? '<details open><summary>Architecture diagram</summary><div class="lxwide"><img alt="' +
          E(u.title) +
          '" src="' +
          u.pic +
          '"></div></details>'
        : "") +
      u.doc +
      "</article>"
    );
  }
  function lesson() {
    const u = chapter();
    const tabsHere =
      kind === "case"
        ? ["Read", "Code"]
        : u
          ? ["Run", "Read", "Code", "Quiz", "Flashcards"]
          : ["Run", "Read", "Code"];
    const t = kind === "case" ? u.title : title(index);
    return (
      '<div class="stack">' +
      head(
        t,
        kind === "case"
          ? "Worked system design"
          : u
            ? "MannieTech • Chapter " + pad(index + 1)
            : "Visual lab • " + pad(index + 1),
        btn("Back", back, "soft"),
      ) +
      tabs(tabsHere, panel, (p) => {
        panel = p;
        filename = "";
      }) +
      (panel === "Run"
        ? run() + guide.run(guide.model(index), scores()["v"+index] || topics[index][3])
        : panel === "Read"
          ? kind === "case" ? read(u) : guide.read(guide.model(index)) + (u ? read(u) : "")
          : panel === "Quiz"
            ? quiz(u)
            : panel === "Flashcards"
              ? flash(u)
              : code(u)) +
      '<div class="actions">' +
      (kind === "topic"
        ? btn(
            done(index) ? "Completed ✓" : "Mark complete",
            () => {
              db.learn["System lab " + (index + 1)] = !done(index);
              save();
              render();
            },
            "primary",
          )
        : "") +
      btn(
        "Next →",
        () => open(kind, (index + 1) % (kind === "case" ? 5 : topics.length)),
        "soft",
      ) +
      btn("Back", back, "soft") +
      "</div></div>"
    );
  }
  function drill() {
    const [topic, q, answer] = incidents[index],
      key = "d" + index,
      pick = scores()[key],
      right = +topic - 1;
    const pool = [
      index,
      (index + 37) % incidents.length,
      (index + 61) % incidents.length,
    ].sort((a, b) => ((a * 137) % 83) - ((b * 137) % 83));
    return (
      '<div class="stack">' +
      head(
        "Incident " + (index + 1) + " / " + incidents.length,
        "Choose a change, then open the related model.",
        btn("Back", back, "soft"),
      ) +
      '<section class="card stack"><h2>' +
      E(q) +
      "</h2>" +
      pool
        .map((k) =>
          btn(
            incidents[k][2],
            () => {
              storeScore(key, k);
              render();
            },
            pick === k ? (k === index ? "lxright" : "lxwrong") : "soft",
          ),
        )
        .join("") +
      (pick == null
        ? ""
        : '<div class="lxscreen"><h3>' +
          (pick === index ? "Resolved" : "Reconsider the bottleneck") +
          "</h3><p>" +
          E(answer) +
          " " +
          E(topics[right][4]) +
          "</p></div>" +
          btn(
            "Explore " + title(right),
            () => open("topic", right, index),
            "primary",
          )) +
      btn(
        "Next incident →",
        () => open("drill", (index + 1) % incidents.length),
        "soft",
      ) +
      "</section></div>"
    );
  }
  function directory() {
    let mode =
      section === "Topics"
        ? "topic"
        : section === "Incidents"
          ? "drill"
          : section === "Designs"
            ? "case"
            : "mock";
    let items =
      mode === "topic"
        ? topics.map((t) => t[0])
        : mode === "drill"
          ? incidents.map((x) => x[1])
          : mode === "case"
            ? mastery.units.slice(35).map((x) => x.title)
            : mastery.interviews.map((x) => x.title);
    return (
      '<div class="between"><input type="search" id="lxfind" placeholder="Search ' +
      section.toLowerCase() +
      '" aria-label="Search ' +
      section.toLowerCase() +
      '" value="' +
      E(query) +
      '"><small id="lxcount"></small></div><div class="lxgrid">' +
      items
        .map((t, i) => {
          let checked =
            mode === "topic"
              ? done(i)
              : mode === "drill" && scores()["d" + i] === i;
          let sub =
            mode === "topic"
              ? i < 35
                ? "Chapter • Python • Quiz"
                : "Read • Run • JavaScript"
              : mode === "drill"
                ? "Troubleshoot"
                : mode === "case"
                  ? "Architecture • Python"
                  : "Practice interview";
          return button(
            '<span class="lxid">' +
              (checked ? "✓" : pad(i + 1)) +
              "</span><span><b>" +
              E(t) +
              "</b><small>" +
              sub +
              "</small></span>" +
              icon("right"),
            () => open(mode, i),
            "lxitem",
            t,
          );
        })
        .join("") +
      "</div>"
    );
  }
  function view() {
    if (kind === "topic" || kind === "case") return lesson();
    if (kind === "drill") return drill();
    if (kind === "mock")
      return (
        head(
          "Interview practice",
          "Sketch your own answer before reading the walkthrough.",
          btn("Back", back, "soft"),
        ) +
        read(mastery.interviews[index]) +
        btn("Back", back, "soft")
      );
    const count = topics.filter((x, i) => done(i)).length,
      solved = incidents.filter((x, i) => scores()["d" + i] === i).length;
    let resume =
      Number.isInteger(scores().last) && topics[scores().last]
        ? scores().last
        : 0;
    return (
      head(
        "System design",
        "Explore a concept, run a model and test your reasoning.",
      ) +
      '<div class="stack lxroot"><div class="lxhero"><div><div class="eyebrow">Offline workshop   /   ' +
      count +
      " of " +
      topics.length +
      " complete</div><h2>" +
      E(title(resume)) +
      '</h2><div class="actions">' +
      btn(
        scores().last == null ? "Start learning" : "Resume lab",
        () => open("topic", resume),
        "lxgo",
        "right",
      ) +
      btn(
        "Traffic simulator",
        () => {
          section = "Simulator";
          refresh();
        },
        "lxghost",
      ) +
      '</div></div><div class="lxart" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>' +
      '<div class="lxmetrics"><b>' +
      solved +
      " / " +
      incidents.length +
      " incidents</b><b>" +
      Object.keys(scores()).filter(
        (k) =>
          /^q\d+-\d+$/.test(k) &&
          mastery.units[+k.slice(1).split("-")[0]]?.quiz[
            +k.split("-")[1]
          ]?.[2] === scores()[k],
      ).length +
      " / 140 quiz answers</b><b>280 flashcards</b></div>" +
      tabs(
        ["Topics", "Incidents", "Designs", "Interviews", "Simulator", "Review"],
        section,
        (s) => {
          section = s;
          query = "";
        },
      ) +
      (section === "Simulator"
        ? scenario()
        : section === "Review"
          ? classicSystem()
          : directory()) +
      '<details class="card lxflip"><summary>Sources and license</summary><p>Offline chapters, diagrams, Python examples, quizzes and interviews from MannieTech / system-design-mastery, revision 1c4ff32. Local models and exercises are original, inspired by Sam Rose, Bugpit and Server Survival. These simplified models illustrate trade-offs.</p><pre>' +
      E(mastery.license) +
      "</pre></details></div>"
    );
  }

  const parts = [
    ["Worker", 3, "100 dynamic requests/s"],
    ["Database shard", 4, "80 database operations/s"],
    ["Edge cache", 3, "Serve static assets locally"],
    ["Read cache", 3, "Absorb 75% of dynamic reads"],
    ["Firewall", 2, "Filter all invalid requests in this model"],
    ["Queue", 3, "Defer 50% of writes for one tick"],
    ["Search index", 3, "Move searches off SQL"],
    ["Object storage", 2, "Bypass application uploads"],
    ["GPU batch", 3, "Serve 40 AI requests/s"],
    ["Read replica", 2, "Offload up to 60 reads/s"],
    ["Health checks", 1, "Route around one failed worker"],
  ];
  const waves = [
    ["First launch", 14, 120, 40, 0, 0, 0, 0, 0, 0],
    ["Media release", 20, 160, 30, 650, 100, 0, 0, 0, 0],
    ["Sale under attack", 33, 280, 60, 300, 0, 30, 900, 0, 0],
    ["Search rush", 47, 340, 110, 140, 0, 200, 0, 0, 1],
    ["AI premiere", 54, 280, 120, 450, 60, 120, 500, 65, 1],
  ];
  let wave = 0,
    counts = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    report = false;
  function evaluate(w, c) {
    const [
      name,
      budget,
      r,
      writes,
      staticFiles,
      uploads,
      search,
      spam,
      ai,
      crash,
    ] = w;
    const [
      nodes,
      shards,
      edge,
      cache,
      firewall,
      queue,
      idx,
      store,
      gpus,
      replicas,
      checks,
    ] = c;
    let app =
      r +
      writes +
      (edge ? 0 : staticFiles) +
      (store ? 0 : uploads) +
      search +
      (firewall ? 0 : spam);
    let pending = queue ? Math.floor(writes / 2) : 0;
    let sql =
      Math.max(0, Math.ceil(r * (cache ? 0.25 : 1)) - 60 * replicas) +
      writes -
      pending +
      (idx ? 0 : search * 4);
    let cost = c.reduce((s, v, i) => s + v * parts[i][1], 0);
    let tests = [
      ["Worker load", app, 100 * Math.max(0, nodes - crash)],
      ["SQL load", sql, 80 * shards],
      ["Inference", ai, 40 * gpus],
      ["Budget", cost, budget],
    ];
    let issues = tests
      .filter((x) => x[1] > x[2])
      .map((x) => x[0] + " exceeds capacity by " + (x[1] - x[2]));
    if (spam && !firewall) issues.push("Unfiltered invalid requests");
    if (crash && !checks)
      issues.push("No health checks to redirect failed requests");
    return { tests, issues, pending, cost };
  }
  function scenario() {
    const w = waves[wave],
      result = evaluate(w, counts);
    return (
      '<div class="stack"><section class="card stack">' +
      tabs(
        waves.map(
          (x, i) => "Wave " + (i + 1) + (scores()["w" + i] ? " ✓" : ""),
        ),
        "Wave " + (wave + 1) + (scores()["w" + wave] ? " ✓" : ""),
        (s) => {
          wave = +s.split(" ")[1] - 1;
          report = false;
        },
      ) +
      "<h2>" +
      E(w[0]) +
      '</h2><p>Build a service for a one-second burst. Stay within budget and serve the workload. Searches cost four SQL operations without an index. Queued writes drain after the burst.</p><div class="actions">' +
      [
        "reads",
        "writes",
        "assets",
        "uploads",
        "searches",
        "invalid",
        "AI jobs",
        "failed worker",
      ]
        .map((s, i) =>
          w[i + 2] ? tag(w[i + 2] + " " + s, i >= 5 ? "peach" : "mint") : "",
        )
        .join("") +
      '</div><div class="lxscreen"><h3>' +
      result.cost +
      " / " +
      w[1] +
      " credits</h3>" +
      result.tests
        .slice(0, 3)
        .map(
          ([s, a, b]) =>
            '<div class="lxbar"><span>' +
            s +
            '</span><i><b style="width:' +
            Math.min(100, (100 * a) / Math.max(1, b)) +
            "%;background:" +
            (a > b ? "#ffab95" : "#a4ebcf") +
            '"></b></i><strong>' +
            a +
            " / " +
            b +
            "</strong></div>",
        )
        .join("") +
      "<p>" +
      (report
        ? result.issues.length
          ? E(result.issues.join(" • "))
          : "Passed ✓   " + result.pending + " deferred writes to drain."
        : "Adjust components and test the design.") +
      '</p></div><div class="actions">' +
      btn(
        "Run traffic",
        () => {
          report = true;
          if (!result.issues.length) storeScore("w" + wave, true);
          render();
        },
        "primary",
      ) +
      btn(
        "Reset build",
        () => {
          counts = counts.map((x, i) => (i < 2 ? 1 : 0));
          report = false;
          render();
        },
        "soft",
      ) +
      '</div></section><div class="lxgrid">' +
      parts
        .map(([s, price, d], i) => {
          const adjust = (delta) => {
            counts[i] = Math.min(
              [0, 1, 8, 9].includes(i) ? 12 : 1,
              Math.max(0, counts[i] + delta),
            );
            report = false;
            render();
          };
          return (
            '<div class="card"><b>' +
            s +
            " · " +
            price +
            " credits</b><small>" +
            d +
            '</small><div class="actions">' +
            button("−", () => adjust(-1), "btn soft", "Remove " + s) +
            "<b>" +
            counts[i] +
            "</b>" +
            button("+", () => adjust(1), "btn soft", "Add " + s) +
            "</div></div>"
          );
        })
        .join("") +
      '</div><details class="card"><summary>Inspect simulation code</summary><pre class="lxcode">' +
      E(String(evaluate)) +
      "</pre></details></div>"
    );
  }
  return { view, mount, back, open, evaluate, waves };
})();
