{"id": "mern-keys", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Rendering lists and stable keys", "level": "Intermediate", "tags": ["Keep a draft attached to its lesson after sorting", "React fundamentals"], "prerequisites": "Components, array mapping and immutable copies", "related": ["mern-components", "mern-immutable"], "sources": {"Rendering Lists – React": "https://react.dev/learn/rendering-lists", "Preserving and Resetting State – React": "https://react.dev/learn/preserving-and-resetting-state"}, "date": "2027-01-01", "project": true}

## Keep a draft attached to its lesson after sorting

A learner types a private reminder beside CSS and reverses the lesson list. The reminder appears beside JS. Both titles are correct, so inspecting the sorted array alone misses the failure. The draft belongs to an input element that was reused for a different record.

When a component returns a collection, React needs a way to associate children across renders. Within one sibling list a stable key and compatible element type let React match a row to its previous identity. An array index describes a position. When sorting changes the record at that position, a key based on the index still names the old position. A durable lesson ID follows the record.

## Make the hidden state observable

The inputs below are uncontrolled. Their current values live in the browser's input nodes. The parent stores only the order of the lesson records. Reversing a fresh copy changes the order without mutating the prior array. The crossing arrows in the diagram show that the two identities move in opposite directions. The input associated with CSS should travel with it.

```dot
"First CSS" -> "Second CSS" [label="id 7, draft stays"]
"Second JS" -> "First JS" [label="id 9"]
"First CSS" -> "First JS" [label="index bug",style=dashed]
```

## Worked example

Start with CSS at index zero and JS at index one. Enter Keep this in the CSS note. Reverse the array. The next first child has key 9, which previously belonged to the second child. The next second child has key 7 and retains the CSS input. Reversing again restores the original order. With position keys the first input would retain the text even when its visible label changed to JS.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-keys`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
CSS then JS
```

## Reading the result

To reproduce the failure, use the second argument to map as the key and rebuild. Type before reversing and inspect both inputs by their accessible names afterward. Matching only the visible order would pass in both versions. Restore the ID before shipping.

Random keys generated while rendering have a different cost. Every render can look like entirely new rows, losing input state and rebuilding DOM. Stable keys preserve identity within the same parent. Removing a row entirely still unmounts it. Keep drafts outside the row, keyed by lesson ID, if filtering must preserve them while absent.

## Interview questions

### Does a key become an ordinary prop?

React uses it during matching. Pass the lesson or its ID separately when a child needs the value. Inspect the child's actual props if the ID appears undefined.

### Can the same ID appear twice?

It must distinguish siblings in this collection. Two separate lists may reuse the same IDs. If one list displays two attempts at the same lesson, use an attempt ID.

### Would controlled inputs solve the indexing mistake?

Values derived from an ID-indexed store could display correctly, but focus and other row-local state could still follow the position. Fix identity and choose input ownership independently.

## Revision

Match keys to durable sibling identities. Test edits through reorder, insertion and removal. Persist drafts separately if unmounting must not discard them.
