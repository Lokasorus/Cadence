"use strict";
// Recognise combinations of operations. Problem titles and tags are deliberately excluded.
function inferCode(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const src = raw
    .slice(0, 80000)
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .split(/\r?\n/)
    .map((x, i) => [i + 1, x.trim().slice(0, 500)])
    .filter(([, x]) => x && !/^(?:\/\/|#|--|import |using namespace )/.test(x));
  const s = src.map(([, x]) => x).join("\n"),
    has = (r) => r.test(s);
  if (!s) return null;
  const find = (r) => (src.find(([, x]) => r.test(x)) || [])[1] || "";
  const short = (x) => (x.length > 125 ? x.slice(0, 120) + "…" : x);
  const done = (title, text, rs, partial = false) => {
    let rows = [];
    for (let r of rs) {
      let pair = src.find(([i, x]) => r.test(x) && !rows.some((a) => a[0] === i));
      if (pair) rows.push([pair[0], short(pair[1])]);
    }
    return { title, text, rows: rows.sort((a, b) => a[0] - b[0]).slice(0, 4), partial };
  };
  const hash =
      /unordered_map|HashMap|Counter\(|defaultdict|new Map\(|\{\s*\}|\.containsKey\(|\.get\(|\.find\(|\bin\s+(?:seen|mp|lookup)\b/,
    sort = /\b(?:sort|sorted)\s*\(/,
    heap = /priority_queue|PriorityQueue|heapq|heappush|heappop/,
    diff = /\b(?:target|goal|sum|k|t)\s*-\s*\w+/i,
    mid = /\b(?:mid|middle|m)\s*=(?!=)/,
    dp = /\b(?:dp|memo|cache|table)\s*[\[(]|@(?:lru_cache|cache)/i,
    transition = /\b(?:dp|memo|table|cache)(?:\[[^\]]+\])+\s*(?:\+=|=(?!=))/i,
    condition = /\bif\s*[ (]/,
    update = /\+=|-=|\^=|\|=|=\s*(?:std::)?(?:max|min)\s*\(/,
    loop = /\b(for|while)\b/,
    ret = /\breturn\s+|cout\s*<<|print\s*\(/,
    stack = /stack\s*<|\.top\(\)|\.peek\(\)|\w+\[-1\]/,
    bit = /1(?:LL)?\s*<</i;
  if (has(/\bselect\b/i) && has(/\bfrom\b/i)) {
    let r = s.match(/\bfrom\s+([\w.]+)/i),
      group = s.match(/\bgroup\s+by\s+([^\n;]{1,70})/i);
    return done(
      "Relational query",
      "Start with " +
        (r ? r[1] : "the input relation") +
        ". " +
        (has(/left\s+(?:outer\s+)?join/i)
          ? "A left join keeps unmatched rows, which can matter for zero counts or missing values. "
          : has(/\bjoin\b/i)
            ? "The join puts related values side by side so they can be compared in one row. "
            : "") +
        (has(/\bwhere\b/i) ? "Filter the input before producing the result. " : "") +
        (group
          ? "Collapse rows sharing " +
            group[1].split(/having|order by/i)[0].trim() +
            " into one group before computing each result."
          : has(/\bdistinct\b/i)
            ? "Discard duplicate output rows."
            : "The select list determines which values survive."),
      [/\bfrom\b/i, /\bjoin\b/i, /\bwhere\b/i, /\bgroup by\b/i],
    );
  }
  if (
    has(bit) &&
    has(/mask/i) &&
    has(/to_string\(|str\(n\)|digit/i) &&
    has(/9\s*[-*,]|perm\(/i) &&
    has(/return\s*n\s*-/)
  ) {
    return done(
      "Count the complement",
      "Count numbers with distinct digits, then subtract from n. Shorter lengths contribute whole blocks of permutations. For the same length, follow n’s prefix and count every smaller unused next digit with all legal suffixes. A repeated digit ends the matching path. The final subtraction includes n itself in the distinct count if the scan finishes.",
      [/9\s*\*/, /mask\s*&/, /\+=.*(?:9\s*-|perm)/, /return\s*n\s*-.*-\s*1/],
    );
  }
  if (has(/pivot/i) && has(/partition/i) && has(/(?:\bk\b|\brank\b)/) && has(/swap\(/)) {
    return done(
      "Quickselect",
      "Partition around a pivot. After the swap, the pivot’s rank tells you which side can contain the requested element. Continue only on that side. Unlike full sorting, the other side needs no more work.",
      [/pivot\s*=/i, /if.*pivot/i, /swap\(/, /pivot.*(?:==|<|>)/i],
    );
  }
  if (has(/mergeSort/i) && has(/merge\s*\(/) && has(/count\[.*\]\s*\+=/))
    return done(
      "Count during merge",
      "As the two sorted halves merge, record how many right-side elements moved before the next left-side element. Add that number to its original index. Every qualifying pair crosses a split once.",
      [/mergeSort/i, /left.*right.*first/, /count.*\+=/, /temp.*push/],
    );
  if (has(/\babs\(/) && has(/\]\s*\*=\s*-\s*1/) && has(/\]\s*<\s*0/))
    return done(
      "In-place marking",
      "Use each absolute value as an index. A negative entry means that index was seen before. Changing its sign stores the visit without an extra set, assuming all indices are valid and entries start positive.",
      [/abs\(/, /\]\s*<\s*0/, /\]\s*\*=/],
    );
  if (has(/\btrie\b/i) && has(/children|links|containsKey/))
    return done(
      "Prefix tree",
      "Share a path of character edges between words with the same prefix. A missing edge rules out the entire prefix. A terminal marker distinguishes an exact word from the start of a longer one.",
      [/links\[|children/, /containsKey|\.get\(/, /setEnd|isEnd/],
    );
  if (has(/dfs\(/) && has(/board\[.*\]\s*=\s*['"]/) && has(/board\[.*\]\s*=\s*\w+/))
    return done(
      "Grid backtracking",
      "Match a cell, temporarily mark it as used, then recurse into neighbouring cells. Restoring the original character after the call lets a different path reuse it while preventing reuse within the current path.",
      [/board.*!=/, /board.*=\s*['"]/, /dfs.*\|\|/, /board.*=\s*\w+;/],
    );
  if (has(/bucket/i) && has(/bucket.*(?:\+\s*1|-\s*1)/i) && has(/\.erase\(|\.remove\(/))
    return done(
      "Bucketed window",
      "Put values into fixed-width buckets. Two in the same bucket are already close enough. Check the adjacent buckets for pairs across a boundary, and evict expired indices to enforce the distance limit.",
      [/bucketSize\s*=/i, /bucket.*count/i, /abs\(/, /erase|remove/],
    );
  if (has(/half\s*=.*\/\s*2/) && has(/half\s*\*\s*half/))
    return done(
      "Exponentiation by squaring",
      "Compute the half power once and square it. An odd exponent needs one extra factor. Halving the exponent at each call keeps recursion logarithmic." +
        (has(/\(\s*5\s*,\s*even.*\(\s*4\s*,\s*odd/)
          ? " Even and odd positions contribute independent factors of five and four."
          : ""),
      [/half\s*=/, /half\s*\*/, /%\s*2/, /even.*odd/],
    );
  if (has(/max_element\(freq/) && has(/\(\s*\w+\s*-\s*1\)\s*\*\s*\(\w+\s*\+\s*1\)/))
    return done(
      "Cooldown lower bound",
      "Let the most frequent tasks set the frame length. All but the last occurrence need a full cooldown block. Add the tied tasks in the last block. The total task count dominates when other work can fill all idle gaps.",
      [/freq\[.*\+\+/, /max_element/, /return.*max/],
    );
  if (has(/target\s*-\s*position.*\/\s*speed/) && has(sort))
    return done(
      "Arrival-time sweep",
      "Convert each position into a time to reach the target, then scan from nearest to farthest. An earlier arrival from behind implies catching the group ahead. Only a strictly later arrival adds a new group.",
      [/target.*speed\[/, sort, /if.*prev/],
    );
  if (has(/digits\[.*\]\s*=\s*0/) && has(/digits\.insert/) && has(/digits.*\+\s*1/))
    return done(
      "Carry propagation",
      "Work from the least significant digit. Stop at the first digit that absorbs the carry. Every trailing nine becomes zero. If the carry reaches past the front, insert a leading one.",
      [/for\s*\(/, /digits.*\+\s*1/, /digits.*=\s*0/, /insert/],
    );
  if (has(/end--/) && has(/start--/) && has(/==\s*' '/) && has(/return\s+end\s*-\s*start/))
    return done(
      "Reverse boundary scan",
      "Skip spaces at the end, then walk backwards over the last word. The distance between the two stopping points gives its length without splitting the string.",
      [/while.*end/, /while.*start/, /return/],
    );
  if (has(/numRows/) && has(/down\s*=\s*false/) && has(/row\+\+/))
    return done(
      "Directional simulation",
      "Keep a buffer per row and flip direction at the first and last rows. Appending each character to its current row reconstructs the path without allocating a sparse grid.",
      [/numRows.*1/, /\[row\]/, /down.*false/, /row\+\+/],
    );
  if (has(/prev\s*\+\s*\w*sum\s*-/i) && has(/n\s*-\s*1\s*-\s*i/))
    return done(
      "Rolling weighted sum",
      "A rotation increases every weight by one, adding the array total. The wrapping element also loses n units of weight. Subtract that correction to update the score in constant time.",
      [/sum\s*\+=/, /prev\s*\+=/, /curr\s*=/, /max\(/],
    );
  if (has(/sum1\s*=\s*sum2\s*=/) && has(/max\(sum1,\s*sum2\)/))
    return done(
      "Merge at shared values",
      "Track a running score for each ordered sequence. At a shared value, either route is reachable, so keep the larger score and add the common element once. Both scans restart from that same score.",
      [/while/, /sum1\s*\+=/, /max\(sum1/, /sum1\s*=\s*sum2/],
    );
  if (has(/compare\(.*\)\s*!=\s*-1/) && has(/anchor\s*=/))
    return done(
      "Alternating runs",
      "Encode adjacent comparisons by their sign. Opposite signs multiply to −1, extending the run. Equality resets the start. When alternation breaks, measure the completed interval and begin again at the boundary.",
      [/compare\s*=/, /anchor\s*=/, /compare.*!=/, /max\(.*anchor/],
    );
  if (has(/\[i\s*-\s*1\]\s*==.*\[i\s*-\s*2\]/) && has(/cur\+\+/))
    return done(
      "Count runs by endpoint",
      "When two consecutive differences agree, every valid slice ending one step earlier extends, and one new length-three slice appears. Accumulate this count at each endpoint and reset on a mismatch.",
      [/if.*\[i/, /cur\+\+/, /\+=\s*cur/, /cur\s*=\s*0/],
    );
  if (
    has(/max\(\s*(\w+)\[\w+\]\s*,\s*\w+\s*\+\s*\1\[/) ||
    has(/max\(\s*0\s*,\s*(?:cur|sum|ending)\s*\+/)
  )
    return done(
      "Best suffix scan",
      "At each position, compare starting fresh with extending the previous suffix. A worse suffix cannot become better by appending the same future elements. Keep the best score encountered separately.",
      [loop, /max\(/, /max\(/, ret],
    );
  if (has(/slow/i) && has(/fast/i) && has(/fast\s*=\s*[\w.]+\[[^\n]*\[|fast.*(?:next|->).*(?:next|->)/i))
    return done(
      "Cycle detection",
      "Move one pointer twice as far as the other. Inside a cycle the faster pointer closes the gap by one position per step, so a meeting reveals a repeated state without storing the path.",
      [/slow\s*=/, /fast\s*=/, /slow\s*[!=]=/],
    );
  if (
    has(/(?:find|root|parent|par)\s*[\[(]/i) &&
    has(/(?:union|unite|join|merge|dsu)\b/i) &&
    has(/(?:par|parent|rank|size)\[/i)
  )
    return done(
      "Disjoint sets",
      "Represent each connected component by one root. Joining roots changes membership for the whole component, so later connectivity checks only compare representatives.",
      [/\bfind\w*\(/i, /(?:par|parent)\[.*\]\s*=[^=]/i, /union|unite|merge/i],
    );
  if (
    has(/(?:\bxor\b|\^=|\w\s*\^\s*\w)/i) &&
    has(hash) &&
    has(/\[\s*0\s*\]\s*=\s*1|0\s*:\s*1/) &&
    has(/\+=.*\[/)
  )
    return done(
      "Prefix XOR frequencies",
      "Two equal prefix XORs cancel, so the interval between them has XOR zero. The map starts with the empty prefix. For each new prefix, count earlier matches before adding the current one to avoid counting an empty interval.",
      [/\[\s*0\s*\]|0\s*:\s*1/, /\^/, /\+=.*\[/, /\]\s*(?:\+\+|\+=)/],
    );
  if (has(/dp\[\s*(\w+)\s*\]\s*=\s*dp\[\s*\1\s*-\s*\w+\s*\]\s*\+\s*1/)) {
    const m = s.match(/dp\[\s*(\w+)\s*\]\s*=\s*dp\[\s*\1\s*-\s*(\w+)/);
    return done(
      "Subsequence by ending value",
      "For each " +
        m[1] +
        ", the only predecessor that can extend this sequence is " +
        m[1] +
        " − " +
        m[2] +
        ". Store the best length by last value. Looking up that predecessor replaces a scan over earlier elements.",
      [loop, transition, /max\(.*dp/],
    );
  }
  if (
    has(hash) &&
    has(/(?:sum|pref\w*)\s*(?:\+=|=\s*\w+\s*\+|=\s*\()/i) &&
    has(/\b(?:sum|pref\w*)\s*-\s*\w+/i)
  ) {
    let expr = s.match(/\b(?:sum|pref\w*)\s*-\s*\w+/i)[0];
    return done(
      "Prefix lookup",
      "An interval sum is a difference of two prefix sums. With the right end fixed, look up " +
        expr +
        " among earlier prefixes. This turns the search for a left endpoint into a dictionary lookup.",
      [/sum|pref/i, /-\s*\w+/, /\]\s*(?:\+\+|=)/, ret],
    );
  }
  if (has(hash) && has(diff) && !has(dp)) {
    let expr = s.match(/\b(?:target|goal|sum|k|t)\s*-\s*\w+(?:\[\w+\])?/i)[0];
    return done(
      "Complement lookup",
      "Fix the current value and compute the one partner that would meet the target, " +
        expr +
        ". A lookup in the stored values replaces scanning all possible pairs. Check the insertion order when the two values are equal.",
      [hash, diff, /\.put\(|\.set\(|\]\s*=[^=]/, ret],
    );
  }
  if (
    has(mid) &&
    has(/while\s*[( ]/) &&
    has(/(?:low|high|left|right|lo|hi|l|r|start|end)\s*=\s*(?:mid|middle|m)\b/i)
  ) {
    let test = find(/\bif.*\b(?:mid|middle|m)\b/);
    let place = has(/(?:position|arr)\[.*\]\s*-\s*last\s*>=/) && has(sort);
    return done(
      place ? "Binary search on distance" : "Binary search",
      place
        ? "Sort the positions, then test a candidate gap by placing each item at the earliest legal position. That leaves the most room for the rest. If enough items fit, every smaller gap also works, so search for the largest feasible gap."
        : "Each midpoint splits the remaining range. " +
            (test ? "The deciding test is “" + short(test.replace(/\s*\{$/, "")) + "”. " : "") +
            "Use its outcome to discard one side. Only the boundary can change the answer, so each iteration roughly halves the search space.",
      [place ? sort : loop, mid, /\bif.*\b(?:mid|m)\b/, /=\s*(?:mid|m)\s*[+-]/],
    );
  }
  if (has(heap) && has(/dist(?:ance)?\[/i) && has(/(?:adj|graph|edges)\b/i))
    return done(
      "Heap-based shortest paths",
      "Keep tentative distances in the heap. When a shorter route reaches a neighbour, update its distance and requeue it. With nonnegative edges, processing the nearest pending node first makes the minimum distance final.",
      [heap, /dist.*[<>]/i, /dist.*=[^=]/i, /\.push|heappush/],
    );
  if (has(heap))
    return done(
      "Priority queue",
      "Keep candidates ordered at the point of retrieval, so each step can use the current extreme without sorting the entire collection again. " +
        (has(/greater\s*<|heappop/)
          ? "The smallest key is available first."
          : has(/priority_queue</)
            ? "A C++ priority queue defaults to the largest value first."
            : ""),
      [heap, /push|add\(/, /pop|poll/, ret],
    );
  if (has(/lower_bound|bisect_left/) && has(/\.back\(\)|tails?\[|tails?\.|\.push_back/))
    return done(
      "Ordered frontier",
      "Find the first stored value at least as large as the current one. Replacing that boundary keeps a smaller candidate available for future extensions, while appending grows the frontier.",
      [/lower_bound|bisect_left/, /push_back|append/, ret],
    );
  if (has(/lower_bound|upper_bound|bisect_/))
    return done(
      "Sorted boundaries",
      "Use the ordered range to locate a cutoff without scanning it. A lower bound counts values strictly below the key. An upper bound also counts values equal to it. Their difference measures a range.",
      [sort, /lower_bound|bisect_left/, /upper_bound|bisect_right/, ret],
    );
  if (
    has(/\.pop_back\(|\.pop\(/) &&
    has(/\.push_back\(|\.append\(/) &&
    has(/(?:backtrack|combination|subset|permut|partition|dfs|helper|recur|solve)\w*\(/i)
  ) {
    return done(
      "Backtracking",
      "Choose an element, explore the branch with that choice fixed, then remove it so the next branch starts from the same state. " +
        (has(/==.*\[\w+\s*-\s*1\]/) && has(/continue/)
          ? "Skipping equal neighbours at the same depth avoids generating equivalent branches."
          : "A terminating case records or rejects a candidate."),
      [/if.*(?:==|>=)/, /push_back|append/, /\.pop(?:_back)?\(/, /continue/],
    );
  }
  if (has(dp)) {
    let rule = find(transition),
      state = (rule.match(/\b(?:dp|memo|table|cache)(?:\[[^\]]+\])+/i) || [])[0];
    let objective =
      has(/max\(/) && !has(/min\(/)
        ? "Keep the best score across alternatives."
        : has(/min\(/) && !has(/max\(/)
          ? "Choose the least costly alternative."
          : has(/\+=|[+].*dp\[/)
            ? "Contributions from smaller states are combined by addition."
            : "The same state can feed several later choices.";
    return done(
      has(bit) ? "Bitmask dynamic programming" : "Dynamic programming",
      (state
        ? "The key " + state + " identifies a reusable subproblem. "
        : "Store an answer for each set of state parameters. ") +
        (has(bit) ? "Bits compactly encode which choices are present. " : "") +
        objective +
        (rule
          ? " The code records this with “" + short(rule) + "”."
          : " Memoization avoids expanding identical calls repeatedly."),
      [dp, transition, /if.*(?:return|dp|memo)/, ret],
    );
  }
  if (
    has(/(?:queue\s*<|deque\(|popleft\(|\.poll\()/) &&
    has(/(?:adj|graph|visited|level|node|dist|bfs|tree)/i)
  )
    return done(
      "Breadth-first traversal",
      "Queue the starting state and expand older entries before newly discovered ones. That order visits a graph in layers, so each additional layer corresponds to another edge.",
      [/queue|deque/, /\.pop|\.poll|\.front/, /\.push|append/, /vis|level/i],
    );
  if (has(stack) && has(/while.*(?:\.top\(|\.peek\(|\[-1\]|\.back\()/) && has(/\.pop/))
    return done(
      "Monotonic stack",
      "Compare a new element with the top candidate. The loop repeatedly removes entries that fail the ordering test. The surviving top becomes the nearest remaining boundary, and each pushed entry can be removed only once.",
      [/while.*(?:\.top\(|\.peek\(|\[-1\]|\.back\()/, /\.pop/, /\.push|append/],
    );
  if (
    has(/(?:\b(?:l|left|start|i)\+\+|(?:left|start|l|i)\s*\+=\s*1)/) &&
    has(/(?:right|end|r|j)\s*-\s*(?:left|start|l|i)\s*\+\s*1/) &&
    has(/while/)
  )
    return done(
      "Sliding window",
      "Expand the right boundary, then move the left boundary to restore the window condition. Reusing the overlap avoids recomputing the entire interval each time. The endpoint difference plus one gives its inclusive length.",
      [loop, /while/, /left\+\+|l\+\+|i\+\+/, /-.*\+\s*1/],
    );
  if (
    has(/(?:slow|left|lo|l|i)\s*<\s*(?:right|hi|r|j)\b/) &&
    has(/(?:right|hi|r|j)--|--(?:right|hi|r|j)/) &&
    has(/(?:left|lo|l|i)\+\+|\+\+(?:left|lo|l|i)/)
  )
    return done(
      "Opposing pointers",
      "Keep the unresolved range between two endpoints. " +
        (has(sort) ? "Sorting makes endpoint comparisons meaningful. " : "") +
        "Each move settles or discards one endpoint, shrinking the work left for the next step.",
      [sort, /while/, /--/, /\+\+/],
    );
  if (has(/(?:->|\.)(?:left|right)\b/) && has(/(?:->|\.)right/))
    return done(
      "Binary tree traversal",
      "Treat each child as the root of a smaller tree. The left and right branches give the current node separate contributions, and the base case stops descent at a missing child or leaf.",
      [condition, /\.left|->left/, /\.right|->right/, ret],
    );
  if (has(/\bdfs\w*\(/i) && has(/vis|adj|graph/i))
    return done(
      "Depth-first traversal",
      "Follow a neighbour recursively before continuing with siblings. Tracking visitation or the parent keeps the walk from immediately retracing the same edge.",
      [/dfs/i, /vis|parent/i, loop, /dfs/i],
    );
  if (has(/(?:pow|exp)\w*\(/i) && has(/>>=\s*1|\/=\s*2/) && has(/%\s*2|&\s*1/))
    return done(
      "Exponentiation by squaring",
      "Read the exponent a bit at a time. An odd bit contributes the current power to the result. Squaring the base and halving the exponent moves to the next bit in logarithmically many steps.",
      [/&\s*1|%\s*2/, /\*/, />>=|\/=/],
    );
  let line = find(update) || find(/(?:\]|\b\w+)\s*=\s*[^=].*(?:\+|-|\*|\/|\[)/),
    test = find(condition),
    last = src.filter(([, x]) => ret.test(x)).pop();
  let summary =
    (has(sort)
      ? "Sorting fixes an order so neighbouring values can be processed together. "
      : has(hash)
        ? "A dictionary retains earlier information for reuse. "
        : "") +
    (test ? "The branch “" + short(test) + "” separates cases. " : "") +
    (line ? "The key update appears to be “" + short(line) + "”. " : "") +
    (last ? "The output is “" + short(last[1]) + "”." : "");
  return done(
    has(sort) ? "Ordered scan" : has(hash) ? "Keyed lookup" : "Code walkthrough",
    summary || "I couldn’t identify a reliable strategy in this excerpt.",
    [sort, loop, condition, update, ret],
    true,
  );
}

let sourceCache = new Map();
function attachSources() {
  const compact = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  let aliases = new Map(),
    staged = new Map(),
    matches = new Map();
  for (let p of problems) {
    if (p.code) continue;
    for (let s of [p.id.split("~")[1] || "", p.title]) {
      const key = compact(s);
      if (key.length < 2) continue;
      const a = aliases.get(key) || new Set();
      a.add(p);
      aliases.set(key, a);
    }
  }
  for (let r of repos) {
    if (
      r.star ||
      !r.files ||
      !(
        /competitive|codeforces|codechef|leetcode|atcoder|geeksfor|gfg|dsa|solutions|programming|problems|algorithm|(?:^|[\/_-])(?:cf|cp|lc)(?:$|[\/_-])/i.test(
          r.name,
        ) || r.practice
      )
    )
      continue;
    let key = r.rid + "@" + r.pushed;
    let candidates = sourceCache.get(key);
    if (!candidates) {
      candidates = (JSON.parse(Device.book(r.rid)).files || []).filter(
        (f) =>
          /\.(?:cpp|py|kt|go|rs|c|java|js|ts|cs|swift|sql|rb|php|dart)$/i.test(f.path) &&
          f.body &&
          f.body.length < 80000,
      );
    }
    staged.set(key, candidates);
    for (let f of candidates) {
      let parts = f.path.replace(/\.[^.]+$/, "").split("/"),
        name = parts.pop(),
        parent = parts.pop() || "";
      let path = (r.name.split("/").pop() + "/" + f.path).toLowerCase();
      let scope = /codeforces|(?:^|\/)cf[\/_-]/.test(path)
        ? "Codeforces"
        : /atcoder/.test(path)
          ? "AtCoder"
          : /geeksfor|gfg/.test(path)
            ? "GeeksforGeeks"
            : /codechef/.test(path)
              ? "CodeChef"
              : /leetcode/.test(path)
                ? "LeetCode"
                : "";
      let ids = [
        name,
        parent + name,
        name.replace(/^(?:cf|lc)?[0-9]+[-. _]+/i, ""),
        name.replace(/^cf[-_ ]?/i, ""),
      ];
      let cf = name.match(/^(?:cf[-_ ]?)?(\d{2,6})[-_ .]?([a-z]\d?)(?:$|[-_ .])/i);
      if (cf) ids.push(cf[1] + cf[2]);
      if (/^(?:main|solution|solve|index|answer)$/i.test(name))
        ids = [parent, parent.replace(/^\d+[-. _]+/, "")];
      let found = new Set();
      for (let id of ids)
        for (let p of aliases.get(compact(id)) || []) {
          if (scope && p.site !== scope) continue;
          if (!scope && compact(id).length < 5 && !(cf && p.site === "Codeforces")) continue;
          found.add(p);
        }
      if (found.size === 1) {
        const p = [...found][0];
        matches.set(p, matches.has(p) ? null : { code: f.body, source: r.name + " / " + f.path });
      }
    }
  }
  sourceCache = staged;
  for (let [p, m] of matches) if (m) Object.assign(p, m);
  for (let p of problems) p.approach = inferCode(db.notes[p.id]?.code || p.code);
}
function showApproach(p) {
  let a = p.approach;
  if (!a)
    return `<div class="box"><h3>Waiting for solution code</h3><p>This record has no readable source. Link a matching GitHub solution or add a file below. Cadence will infer the approach automatically.</p></div><details><summary>Topic hint only</summary><p>${E(clue(p))}</p></details>`;
  return `<article class="insight"><div class="eyebrow">${a.partial ? "Partial analysis" : "Intuition inferred from code"}</div><h2>${E(a.title)}</h2><p>${E(a.text)}</p>
 ${a.rows.length ? `<details><summary>Evidence in your solution</summary><pre>${E(a.rows.map(([i, x]) => "L" + i + "   " + x).join("\n"))}</pre></details>` : ""}
 <small>Local pattern analysis can miss details. Check the matched lines.</small></article>`;
}
function acceptSource(text) {
  const el = $("#myCode") || $("#source");
  if (!el || !text.trim() || text.includes("\0"))
    return notice("Open a problem and choose a text source file");
  el.value = text;
  el.dispatchEvent(new Event("input"));
  notice("Loaded source. Save to keep it.");
}
function previewApproach(input, where) {
  let timer;
  $("#" + input).oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!$("#" + input) || !$("#" + where)) return;
      const a = inferCode(val(input));
      $("#" + where).innerHTML = a ? showApproach({ approach: a }) : "";
    }, 250);
  };
}
