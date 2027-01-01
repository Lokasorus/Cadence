{"id": "mern-arrays", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Arrays objects and transformations", "level": "Beginner", "tags": ["Turn session records into a reliable daily summary", "JavaScript fundamentals"], "prerequisites": "Functions, numbers and callback arguments", "related": ["mern-values", "mern-callbacks", "complexity"], "sources": {"Array - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array", "Array.prototype.filter() - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter", "Array.prototype.map() - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map"}, "date": "2027-01-01"}

## Turn session records into a reliable daily summary

A daily summary calls every session a success even when it was canceled. A second version sums the minutes but drops records with zero duration. These mistakes come from mixing three questions in one loop. Which records qualify, which values should appear, and how should those values combine?

Filter selects elements by a predicate. Map transforms each selected element into a value. Reduce carries an accumulator from one step to the next. Writing those stages separately makes each intermediate result available for inspection. The order expresses the business definition. A canceled session should never contribute minutes. A completed zero-minute session can still count as a recorded completion.

## Preserve the information you need

Projection loses fields. Mapping a session to minutes before filtering discards its status and date. Filtering by truthiness of minutes also removes zero. Make the qualification rule explicit, validate the data type and keep identity until the last stage that needs it.

For a sum the identity is zero. Passing that value to reduce handles an empty day predictably. Without an initial accumulator the first element can become the accumulator and an empty array has no element to use, so reduction throws.

```dot
"all sessions" -> "match day and status"
"match day and status" -> "validate minutes"
"validate minutes" -> "count entries"
"validate minutes" -> "sum from zero"
```

## Worked example

Three completed records for Monday contain 15, 0 and 25 minutes. The accumulator visits zero, fifteen, fifteen and forty. A canceled ninety-minute session and a Tuesday entry should vanish before projection. The count remains three even though only two sessions contribute positive time.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
const rows = [
  {day:"Mon", done:true, minutes:15},
  {day:"Mon", done:false, minutes:90},
  {day:"Mon", done:true, minutes:0},
  {day:"Tue", done:true, minutes:10},
  {day:"Mon", done:true, minutes:25}
];
function summary(source, day) {
  const selected = source.filter(s => s.day === day && s.done === true);
  const times = selected.map(s => {
    if (!Number.isSafeInteger(s.minutes) || s.minutes < 0)
      throw Error("bad minutes");
    return s.minutes;
  });
  return { count: times.length, total: times.reduce((a,b) => a+b, 0) };
}
const mon = summary(rows,"Mon");
assert.deepEqual(mon, {count:3,total:40});
assert.deepEqual(summary(rows,"Sun"), {count:0,total:0});
assert.throws(() => summary([{day:"Mon",done:true,minutes:"8"}],"Mon"));
console.log(JSON.stringify(mon));
console.log(JSON.stringify(summary(rows,"Sun")));
```

```text
{"count":3,"total":40}
{"count":0,"total":0}
```

## Reading the result

A missing day returns a count and total of zero. A completed day with a single zero-minute record has the same total but a different count. Preserve the distinction in charts. If the product asks for an average, divide by the selected count and show unavailable for an empty cohort.

The pipeline visits the original array once and the smaller arrays twice. Total runtime remains linear. Temporary arrays hold up to n elements. For a streaming import maintain two running counters in one pass. The same test fixtures should protect that optimization against a changed denominator.

The simplified day labels assume a single week. A historical dashboard must derive a calendar date in the intended timezone before grouping. Otherwise successive Mondays or sessions around midnight merge incorrectly.

## Interview questions

### Does filter copy each matching object?

It creates a new array containing the original references. Mutating a selected object can still affect the source data.

### Why reject a numeric string instead of adding it?

The function expects normalized domain data. A string could turn the sum into concatenation. Convert and validate it at the transport boundary.

### When would you use a single reduce for all stages?

A hot path with large inputs may justify removing temporary arrays. Compare memory and runtime with representative data and retain the explicit business rules.

## Revision

Select before discarding fields, count eligible records explicitly and choose an initial accumulator that handles empty input.
