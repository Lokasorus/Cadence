{"id": "mern-task-filter", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Build a task filtering engine", "level": "Intermediate", "tags": ["Turn a planner query into a repeatable result", "JavaScript fundamentals"], "prerequisites": "Predicates, array transformations and sets", "related": ["mern-collections", "mern-immutable", "mern-modules"], "sources": {"Array.prototype.filter() - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter", "Set - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set", "Array - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array"}, "date": "2027-01-01"}

## Turn a planner query into a repeatable result

The planner needs a view of open JavaScript tasks tagged both code and exam. Typing the next character into the search box must allow a previously hidden task to return after a backspace. If every keystroke replaces the master list with a filtered list, removed rows are gone. Keep a canonical list and derive a view from it each time.

Define the query before optimizing. Match a case-insensitive title substring after trimming the query. Require every selected tag with exact spelling. An empty selection imposes no tag constraint. Exclude completed tasks unless the user opts in. Order by ascending due day and use a unique numeric task ID as the tie-breaker. Days are integer offsets in one calendar. There is no timezone conversion in this exercise.

## Compile the options once

A predicate answers one yes-or-no question about a row. A factory validates and normalizes options once, then returns a predicate that remembers them. Test cheap exclusions first. A failed completion check avoids string allocation and tag comparisons. In the diagram only surviving rows reach the sort. The fresh array returned by filtering is safe to reorder as long as we leave the task objects untouched.

```dot
"Four tasks" -> "Three open" [label="drop 4"]
"Three open" -> "JS titles" [label="trim and fold"]
"JS titles" -> "IDs 3 and 1" [label="require both tags"]
"IDs 3 and 1" -> "1 then 3" [label="same day, ID wins"]
```

## Worked example

Enter a padded uppercase JS and choose code and exam. Task 4 is complete. Task 2 matches the title but lacks exam. Tasks 3 and 1 both qualify and are due on day 5. Sorting breaks the tie in favor of 1. Clearing the query restores task 2 at the front because its due day is 1. Sending the word false as a string should fail validation. Treating it as truthy would silently reveal completed rows.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

const tasks = [
  [3,"JS arrays",5,false,["exam","code"]],
  [2,"JS maps",1,false,["code"]],
  [1,"JS events",5,false,["code","exam"]],
  [4,"JS scope",2,true,["exam","code"]]
].map(([id,title,day,done,tags]) => ({id,title,day,done,tags}));

function compile({text="", tags=[], includeDone=false}) {
  if (typeof text !== "string" || typeof includeDone !== "boolean"
      || !Array.isArray(tags) || !tags.every(t => typeof t === "string"))
    throw new TypeError("invalid search options");
  const needle = text.trim().toLowerCase();
  const required = [...new Set(tags)];
  return row => (includeDone || !row.done)
    && row.title.toLowerCase().includes(needle)
    && required.every(t => row.tags.includes(t));
}

function search(rows, options={}) {
  return rows.filter(compile(options))
    .sort((a,b) => a.day - b.day || a.id - b.id)
    .map(row => row.id);
}

const before = structuredClone(tasks);
const match = search(tasks,{text:" JS ", tags:["code","exam"]});
assert.deepEqual(match, [1,3]);
assert.deepEqual(search(tasks), [2,1,3]);
assert.deepEqual(search(tasks,{text:"SQL"}), []);
assert.deepEqual(search(tasks,{includeDone:true}), [2,4,1,3]);
assert.throws(() => search(tasks,{includeDone:"false"}), TypeError);
assert.deepEqual(tasks, before);
console.log("matched", match.join(","), "reset", search(tasks).join(","));
```

```text
matched 1,3 reset 2,1,3
```

## Reading the result

The comparator's first subtraction returns zero on equal days. Only then does the ID difference matter. Returning IDs makes it easy to look up current task details after an edit. The final deep comparison protects the original order as well as contents.

For each surviving title, each required tag may scan the whole tag list. On repeated searches cache a Set per task and refresh it on edits. Sorting the matches typically costs more than a single pass for broad queries. Measure before retaining indexes. Moving pagination to a server requires applying the same ordering before slicing.

## Interview questions

### Why does an empty tag list work?

Every required condition holds when there are none. Changing to any-tag semantics needs an explicit empty-list case because some on an empty array returns false.

### Why are results different after loading a second page?

Sorting page fragments independently cannot move a newly discovered earlier task onto the first page. Apply the complete order across eligible rows first. For changing data consider a snapshot.

### How would you support accent-insensitive search?

Agree on a locale and a normalization policy, apply it to titles and queries and keep display strings intact. Test words whose marks matter before accepting the changed meaning.

## Revision

Retain source rows, validate options, derive a fresh view and make ties deterministic. Test clearing, no matches and malformed inputs.
