{"id": "mern-derived", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "State placement and derived data", "level": "Intermediate", "tags": ["Keep a filtered list and its count in agreement", "React fundamentals"], "prerequisites": "Controlled fields and array filters", "related": ["mern-controlled", "mern-task-filter"], "sources": {"Choosing the State Structure – React": "https://react.dev/learn/choosing-the-state-structure", "Sharing State Between Components – React": "https://react.dev/learn/sharing-state-between-components", "You Might Not Need an Effect – React": "https://react.dev/learn/you-might-not-need-an-effect"}, "date": "2027-01-01", "project": true}

## Keep a filtered list and its count in agreement

The planner reports two open tasks while showing none after a search. The filter updates one array, the checkbox updates another and the header stores a separate count. Fixing every event handler is fragile because every new way to change the source data creates another synchronization path.

State should represent facts the component needs to remember. A query and an open-only preference are independent choices. With a known list and those choices, the visible rows can be calculated during rendering. A derived value is the result of such a calculation. Storing the result again introduces a second possible answer to the same question.

## Place shared facts where consumers meet

The search field and checkbox both affect the list and count. Put their current values in App, the nearest shared owner here. Controls receives those values and callbacks. The list and its summary use one computed array. Neither child has to ask the other for updates. The diagram converges on a single predicate before it splits toward the two views.

```dot
"Three source tasks" -> "Filter"
"Search text" -> "Filter" [label="title contains"]
"Open only" -> "Filter" [label="exclude done"]
"Filter" -> "Summary" [label="length"]
"Filter" -> "List" [label="same rows"]
```

## Worked example

The fixture contains open CSS, completed JS and open SQL. Initially all three qualify. Enter js and observe one of three. Enable Open only. The sole matching task is complete, so there are now zero matches. Clear the query while keeping the checkbox selected. CSS and SQL return. The denominator stays three because it describes the entire source, including hidden rows.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-derived`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
3 of 3
```

## Reading the result

A checkbox exposes checked as a boolean. Reading its value instead can leave a truthy string in state and make the filter appear stuck. Test toggling back off. The empty message helps distinguish an active filter from missing data.

Computing during render scans the rows on each relevant render. An effect that stores another copy can first commit stale results, then schedule a corrective render. For expensive lists measure the filter cost, consider an index or cache a pure calculation with accurate dependencies. Preserve one authoritative list even when optimizing.

## Interview questions

### Why keep query in state when term can be computed?

Raw input preserves what the learner typed. The normalized term follows from that value. A separately submitted search would need its own committed query if it changes only on Enter.

### Where should an expanded-row flag live?

If only one row cares and it may reset on unmount, keep it local. If expansion must survive filtering, store expanded IDs in a parent that survives row removal.

### What happens when the server paginates?

The current page length cannot represent the whole matching population. Ask the server for a total with the same filters, or label the number as rows loaded and avoid an unsupported denominator.

## Revision

Keep independent facts in their shared owner. Derive rows and counts together, label the denominator and test combinations of controls.
