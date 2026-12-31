{"id": "paging", "p": "book", "g": "Operating systems", "title": "Paging", "level": "Intermediate", "tags": ["Splitting an address into page and offset", "Operating systems"], "prerequisites": "Binary arithmetic and memory allocation", "related": ["tlb", "segments"], "sources": {"Paging - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/paging-in-operating-system/", "Translation Lookaside Buffer (TLB) in Paging - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/translation-lookaside-buffer-tlb-in-paging/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Splitting an address into page and offset

A process requests a continuous array spanning several pages. Physical memory may contain enough free frames without any two being adjacent. Paging lets consecutive virtual pages point to arbitrary physical frames of the same size. A page table associates each virtual page with a frame and information such as presence and permissions.

For page size P divide the virtual byte address by P. The quotient selects a page table entry. The remainder locates a byte within that page. Translation changes the page number while preserving the offset. When P is a power of two, the low bits already contain the offset.

```math
v=pP+d,\quad 0\leq d<P,\qquad a=\mathrm{frame}(p)P+d
```

Checking access rights is part of translation. A present page can still reject a store. A nonresident page may have a valid backing object even though it has no current frame.

```dot
"Virtual address" -> {"Page number" "Offset"}
"Page number" -> "Check entry and rights" -> "Frame number"
{"Frame number" "Offset"} -> "Physical byte address"
```

## Worked example

Use 4 KiB pages. Virtual address 8191 is page 1, offset 4095. If page 1 maps to frame 7, the physical byte is 32767. Address 8192 belongs to page 2. If that page maps to frame 3, the next virtual byte lands at physical 12288. A two-byte load crossing the boundary needs both translations.

## Implementation

Save as `paging.py` and run `python paging.py` with Python 3.11 or newer.

```python
P = 4096
table = {1:(7,"r"),2:(3,"rw")}
def translate(address,access):
    page,offset = divmod(address,P)
    if page not in table:
        raise LookupError("unmapped")
    frame,rights = table[page]
    if access not in rights:
        raise PermissionError(access)
    return frame*P+offset

for address in (8191,8192):
    print(address,translate(address,"r"))
assert translate(8192,"w") == 12288
try:
    translate(8191,"w")
except PermissionError:
    print("write refused")
else:
    raise AssertionError("read-only mapping")
```

```text
8191 32767
8192 12288
write refused
```

## Reading the result

The dictionary stands in for the page table. With 32-bit virtual addresses and 4 KiB pages there are 20 page-number bits and 12 offset bits. A flat table with four-byte entries needs 2²⁰ × 4 bytes, or 4 MiB per fully represented address space. Multilevel tables save space for unused regions at the cost of additional dependent reads.

## A second case · Paging and translation

Paging decouples contiguous virtual addresses from physical placement. The CPU divides the address by page size to obtain a page index and uses the remainder as a displacement. A valid page entry supplies a frame and access permissions. The displacement stays within that frame.

For address 515, dividing by 256 gives page 2 with offset 3. Page 2 maps to frame 5, so the physical byte is 5 × 256 + 3 = 1283. Assume page 1 maps to frame 6. Virtual addresses 511 and 512 cross from physical byte 1791 to 1280.

A translation can exist while the requested operation is forbidden. A write to a read-only mapping can still fault.

## Interview questions

### Does paging remove fragmentation?

Fixed-size frames eliminate the need for contiguous physical placement of ordinary pages. Partly filled pages still waste space internally and large contiguous physical requests can still be difficult.

### Can two pages map to one frame?

Yes. Shared libraries and shared memory can use identical physical pages. Protection can differ across the mappings.

### Why would a database choose larger pages?

Fewer translations cover a large working set. But a sparse workload may waste memory and larger physical allocations can be harder to obtain.

## Revision

Compute page and displacement, validate the mapping and permissions, then combine frame and displacement. Recalculate at every boundary.
