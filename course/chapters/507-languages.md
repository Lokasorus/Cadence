{"id": "languages", "p": "book", "g": "Computer architecture", "title": "Programming languages", "level": "Beginner", "tags": ["What a variable actually holds", "Computer architecture"], "prerequisites": "Variables, collections and functions", "related": ["compiler", "object-memory"], "sources": {"3. Data model — Python 3.15.3 documentation": "https://docs.python.org/3/reference/datamodel.html", "Move Constructors in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/move-constructors-in-c-with-examples/"}, "date": "2026-12-31"}

## What a variable actually holds

Two functions receive a list of study topics. One appends an item and the caller sees it. The other assigns a new list to its parameter and the caller sees no change. Explaining this requires a language model for names, identities and mutation.

In Python a function parameter becomes a local name initially referring to the supplied object. Mutation changes that object, so all aliases observe the effect. Rebinding changes which object a name denotes. It does not redirect the caller's name. An immutable object such as a tuple prevents changes to its own slots but can contain a mutable list.

Compare a C++ vector passed by value, which copies its elements when called with an ordinary lvalue, with a vector passed by reference, which can modify the caller's vector. Static or dynamic type checking is a separate question from the rules for copying and sharing.

```dot
"Caller variable" -> "Original list"
"Local parameter" -> "Original list" [label="on entry"]
"Local parameter" -> "Replacement list" [label="after assignment"]
"Original list" -> "Shared inner list"
"Shallow copy" -> "Shared inner list"
```

## Worked example

Start with one inner list containing OS. A shallow copy gives a new outer list but both still refer to the same inner list. Appending DBMS to that inner list appears through both paths. A deep copy made beforehand still contains only OS. Reassigning a local parameter to a new list does not replace the outer list held by the caller.

## Implementation

Save as `languages.py` and run `python languages.py` with Python 3.11 or newer.

```python
from copy import deepcopy

def edit(rows):
    rows[0].append("DBMS")
    rows = [["AI"]]
    return rows

original = [["OS"]]
shallow = original.copy()
deep = deepcopy(original)
returned = edit(shallow)
for value in [original, shallow, deep, returned]:
    print(value)
assert shallow is not original
assert shallow[0] is original[0]
assert deep == [["OS"]] and returned == [["AI"]]
```

```text
[['OS', 'DBMS']]
[['OS', 'DBMS']]
[['OS']]
[['AI']]
```

## Reading the result

The identity checks explain why equal displayed values alone do not reveal sharing. Copying an outer list takes O(n) references. A deep copy of ordinary nested lists visits reachable elements and records already copied objects to preserve sharing. It can be expensive or inappropriate for resources such as open files. A function returning a newly constructed value is often easier to reason about than one that both mutates and returns.

## Interview questions

### Why can two equal lists have different identities?

Equality compares contents, while identity asks whether two references designate the very same object.

### Does dynamic typing mean values lack types?

Objects have types that determine supported operations. A name can be rebound to objects of different types over time.

### What bug can arise with a mutable default list argument?

A Python default is created when the function is defined. Calls omitting the argument may share accumulated state. Use a sentinel and create a fresh list inside when independence is intended.

## Revision

Draw the names and the objects separately. Mark whether each statement changes a binding, mutates a shared object or creates a new object.
