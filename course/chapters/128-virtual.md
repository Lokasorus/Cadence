{"id": "virtual", "p": "book", "g": "Operating systems", "title": "Virtual memory", "level": "Intermediate", "tags": ["One address, different views", "Operating systems"], "prerequisites": "Page tables and process isolation", "related": ["paging", "demand"], "sources": {"Virtual Memory in Operating System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/virtual-memory-in-operating-system/", "Copy on Write - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/copy-on-write/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## One address, different views

Two applications print the same address for their first object. They can still hold unrelated values. The address is meaningful within an address space whose mappings the operating system installs for execution. Translation allows private data, shared read-only code and file-backed regions to coexist.

Separate three quantities. Virtual size measures mapped ranges. Resident size counts mapped pages currently in physical memory according to platform accounting. Unique physical consumption counts shared frames only once. Adding the resident sizes of several processes can overstate the memory actually occupied.

Copy-on-write separates logical ownership from immediate duplication. A child and parent initially reference the same physical data through protected mappings. A write that requires private state triggers a fault. The handler can copy the data, redirect the writer and resume the instruction. Unmodified pages continue to be shared.

```dot
"Parent page 0" -> "Shared frame"
"Child page 0 before write" -> "Shared frame"
"Child write" -> "Protection fault" -> "Private copy"
"Child page 0 after write" -> "Private copy"
```

## Worked example

Start with two physical pages holding letters A and B. Two processes each map both pages. There are four resident mappings but only two distinct frames. After a child writes C into the second page, both processes still see two pages each. Physical consumption has grown to three frames, and the parent still reads B.

## Implementation

Save as `virtual.py` and run `python virtual.py` with Python 3.11 or newer.

```python
frames = [bytearray(b"A"),bytearray(b"B")]
parent = [0,1]
child = parent.copy()

def view(mapping):
    return b"".join(frames[i] for i in mapping)

def write_child(page,value):
    if child[page] in parent:
        frames.append(frames[child[page]].copy())
        child[page] = len(frames)-1
    frames[child[page]][0] = value

print(view(parent),view(child),len(frames))
write_child(1,ord("C"))
print(view(parent),view(child),len(frames))
assert view(parent)==b"AB" and view(child)==b"AC"
write_child(1,ord("D"))
assert len(frames)==3
```

```text
b'AB' b'AB' 2
b'AB' b'AC' 3
```

## Reading the result

Copying the list duplicates mappings only. Copying a bytearray allocates independent storage. The membership test scans parent mappings in O(pages) time. Real memory managers track references rather than scanning every address space on every write. Copying a real page costs O(page size). This two-process model handles child writes only and omits reclamation.

## Interview questions

### Does virtual memory require swap?

No. Translation and isolation are useful even with no swap device. Some file-backed pages can be discarded and reread directly from their files.

### Why can a small write cause a large increase in memory?

A one-byte update can make an entire shared page private. Writing one byte in each of many pages forces many copies.

### Why can a successful reservation still lead to later memory pressure?

Some systems commit backing resources lazily. Touching previously untouched pages changes the resident demand and may trigger reclaim or allocation failure.

## Revision

Count virtual mappings, resident pages and distinct frames separately. Track the first private write to explain changes in physical consumption.
