"use strict";
// Original short problems. Stable IDs identify skills across retakes. Keys are local practice material.
const flexBank = (() => {
  const items=[];
  function add(id,topic,title,type,prompt,key,why,options={}) {
    const item = {
      id:"flex-"+id, topic, title, type, prompt, key, answer:why,
      criteria:["Choose the right principle","Check the boundary or unit","Verify the result"],
      version:1, minutes: type==="Number"?3:2, difficulty:options.difficulty||"Intermediate",
      source:"Cadence original", ...options
    };
    items.push(item);
    practiceBank.tasks[item.id]=item;
  }
  const multi=(id,topic,title,prompt,correct,other,why)=>add(id,topic,title,"Select all",prompt,correct,why,{options:[...correct,...other]});
  const numeric=(id,topic,title,prompt,key,tolerance,why)=>add(id,topic,title,"Number",prompt,key,why,{tolerance});
  const out=(id,topic,title,prompt,key,why)=>add(id,topic,title,"Predict output",prompt,key,why);
  const fill=(id,topic,title,prompt,key,why)=>add(id,topic,title,"Fill in code",prompt,key,why);
  const alg="Algorithms", systems="Systems", data="Data analysis", product="Product", ml="AI engineering", reasoning="Reasoning";
  multi("heap",alg,"Heap guarantees","A nonempty binary min-heap contains distinct integers. Select every guaranteed property.",
    ["The minimum is at the root","Every parent is smaller than each of its children"],
    ["The second-smallest element is always the left child","The backing array is sorted"],
    "The heap orders each parent against its children. Siblings can appear in either order. The valid array [1, 4, 2] disproves both remaining claims.");
  out("stack",alg,"Trace the stack","Python. Enter only the printed integers, separated by spaces.\nstack = [2, 5]\nfor x in [3, 4, 1]:\n    while stack and stack[-1] > x:\n        stack.pop()\n    stack.append(x)\nprint(len(stack), stack[-1])","1 1",
    "After 3 the stack is [2, 3]. Appending 4 gives [2, 3, 4]. The final 1 pops all three before entering, leaving length 1 and top 1.");
  fill("lower",alg,"First valid index","Complete the missing comparison operator in a lower-bound search. Return the first index whose value is at least target.\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    if a[mid] ___ target:\n        lo = mid + 1\n    else:\n        hi = mid",["<"],
    "Use <. Equality stays eligible, so the right boundary moves to mid. With <= the search skips duplicate target values.");
  numeric("pairs",alg,"Unordered comparisons","Each pair of distinct nodes among 73 nodes is checked exactly once. How many checks are made?",2628,0,
    "There are 73 choices followed by 72 others. Divide by two for the two orderings of each pair. 73 × 72 / 2 = 2,628.");
  multi("queue",systems,"Reliable processing","A worker can crash after storing a payment but before acknowledging delivery. Which strategies prevent counting that event twice?",
    ["Write the event ID and balance change in one transaction, applying the change only on a new ID","Use a unique event ID as the ledger row key and derive the total from committed rows"],
    ["Cache the ID in worker memory only","Acknowledge after the write without deduplicating"],
    "The deduplication decision must survive a restart and be atomic with the effect. Acknowledgement ordering alone leaves a redelivery window.");
  out("micro",systems,"Event loop order","In a browser, give the console labels in order separated by spaces.\nconsole.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');","A D C B",
    "A and D run synchronously. The promise microtask C runs after that stack clears, before the timer task B.");
  fill("update",systems,"Atomic reservation","Supply the missing SQL predicate. The counter is a nonnegative integer. Exactly one seat is requested.\nUPDATE shows SET remaining = remaining - 1\nWHERE id = ? AND ___;\nUse remaining on the left, a comparison and a single integer on the right.",["remaining>0","remaining>=1","remaining!=0","remaining<>0"],
    "Use remaining > 0 or remaining >= 1. The condition and decrement happen together. Check the affected row count to distinguish success from a sold-out show.");
  numeric("throughput",systems,"Peak throughput","A service receives 3.6 million requests in one hour. Its peak is 3.5 times the hourly average rate. Enter peak requests per second.",3500,0,
    "Divide 3,600,000 by 3,600 seconds for 1,000 requests per second. Multiplying by 3.5 gives a peak of 3,500.");
  multi("grain",data,"Join at the right grain","An order can have many line items. Select every way to total order revenue once per order that has at least one item.",
    ["Filter orders with EXISTS on items and sum order amounts","Join to a list of distinct item order IDs, then sum order amounts"],
    ["Sum distinct order amounts after the join","Sum order amounts after joining all item rows"],
    "EXISTS and a unique set of order IDs both keep one row per order. Equal-price orders are distinct orders and must both count.");
  out("null",data,"Missing observations","Rows in x(v) contain 2, NULL, 2 and 8. Predict these three SQL outputs as space-separated integers.\nSELECT COUNT(*), COUNT(v), COUNT(DISTINCT v) FROM x;","4 3 2",
    "COUNT(*) sees four rows. COUNT(v) omits the null. The remaining unique values are 2 and 8.");
  fill("group",data,"Filter a grouped result","Enter one SQL keyword for the blank.\nSELECT account, SUM(amount) FROM events\nGROUP BY account ___ SUM(amount) > 100;",["having"],
    "HAVING filters the aggregate after grouping. WHERE would apply to individual events before the total is known.");
  numeric("weighted",data,"Weighted conversion","Campaign A converted 15 of 40 users. Campaign B converted 12 of 80 different users. Enter the combined conversion percentage.",22.5,0.01,
    "Combine numerators and denominators first. 27 / 120 × 100 = 22.5%. Averaging the two rates would ignore different audience sizes.");
  multi("guardrail",product,"Decision under a guardrail","A paid trial lifts activation but support requests exceed the pre-agreed safety threshold. Which next steps are justified?",
    ["Pause expansion and inspect support categories by cohort","Verify instrumentation and compare against the defined rollback rule"],
    ["Expand immediately because activation increased","Redefine the threshold after seeing the result to declare success"],
    "A breached guardrail warrants investigation and application of the pre-agreed rule. A primary metric alone cannot overrule a safety constraint.");
  numeric("retention",product,"Cohort retention","Of 360 new users, 84 returned on day 7. Another 22 returned only on day 8. Enter exact day-7 retention as a percentage to two decimals.",23.333333333333,0.005,
    "84 / 360 × 100 = 23.33%. Day-8-only users are outside an exact day-7 metric.");
  numeric("price",product,"Break-even renewal","The old plan renewed at ₹400 per user with 900 renewals. At ₹450, how many whole renewals preserve the same revenue before costs?",800,0,
    "Existing revenue is ₹360,000. Divide by ₹450 per renewal to get 800. Check cancellation and service costs before interpreting profit.");
  numeric("effort",product,"Prioritize within capacity","Three independent features have (effort, expected users helped) of A (4, 80), B (3, 55), C (2, 35). Capacity is 5. Benefits do not overlap and features cannot be split. Enter the maximum users helped.",90,0,
    "A alone helps 80. Neither B nor C fits beside A. B and C together cost 5 and help 90.");
  multi("leak",ml,"Leakage checks","An application is scored when submitted. Select all features that leak future data.",
    ["The outcome of the review completed the following week","The number of customer calls in the week after the application"],
    ["The submission hour","The number of previous applications as of the previous day"],
    "A valid feature must be available at scoring time. Future calls and outcomes violate that boundary even if they correlate strongly.");
  numeric("recall",ml,"Recall from counts","A model produces 48 true positives, 16 false positives and 12 false negatives. Enter recall as a percentage.",80,0.01,
    "Actual positives equal 48 + 12. Recall is 48 / 60 = 80%. Using false positives instead would give precision of 75%.");
  out("topk",ml,"Retrieval trace","Python. Predict the two printed values, separated by a space.\nranked = [7, 7, 2, 5]\nrelevant = {2, 5, 7}\nhits = relevant.intersection(ranked[:3])\nprint(len(hits), len(relevant - hits))","2 1",
    "The first three slots contain 7 twice and 2 once. The set has two hits. Only 5 remains missing.");
  fill("threshold",ml,"Inclusive classification","Enter the Python comparison operator. Positive predictions include a score exactly on the threshold and all larger scores.\npositive = score ___ threshold",[">="],
    "Use >= to include equality. Verify with a value just below, exactly at and just above the threshold.");
  multi("logic",reasoning,"Necessary conclusions","Every reviewer has completed training. Some reviewers are mentors. Which conclusions must be true?",
    ["Some mentors completed training","At least one trained person is a reviewer"],
    ["All mentors are reviewers","All trained people are mentors"],
    "The reviewers who are mentors witness both valid conclusions. The premises say nothing about every mentor or every trained person.");
  numeric("bayes",reasoning,"Drawing without replacement","A bag contains three green and five blue tokens. Draw two without replacement. Give the probability of two greens as a percentage to two decimals.",10.714285714,0.005,
    "Multiply 3/8 by 2/7. The result is 3/28 or approximately 10.71%. The second draw has only seven tokens available.");
  out("order",reasoning,"Order the demos","Four demos A, B, C, D appear once each. B is immediately after D. A is before D. C is last. Give the order as space-separated letters.","A D B C",
    "Reserve slot four for C. The pair D B must fit after A, so A goes first and D B fill slots two and three.");
  numeric("rates",reasoning,"Parallel work","Two independent workers process 24 and 36 records per minute. Both start together. How many minutes are needed for 1,500 records when work can be freely divided?",25,0,
    "Together they process 60 records per minute. Divide 1,500 by 60 to obtain 25 minutes.");
  const topics=[alg,systems,data,product,ml,reasoning];
  for (const [title,groups] of [["Engineering reasoning",[alg,systems]],["Business decisions",[data,product]],["AI and logic",[ml,reasoning]]])
    practiceBank.presets[title]=groups.map(group=>[group,10,50,...items.filter(x=>x.topic===group).map(x=>x.id)]);
  return {items,topics};
})();
