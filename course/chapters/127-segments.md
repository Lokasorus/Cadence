{"id": "segments", "p": "book", "g": "Operating systems", "title": "Segmentation", "level": "Intermediate", "tags": ["Bounds for variable-size regions", "Operating systems"], "prerequisites": "Contiguous allocation and offsets", "related": ["paging", "allocation"], "sources": {"Segmentation in Operating System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/segmentation-in-operating-system/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Bounds for variable-size regions

A compiler describes code, global data and a growing stack as regions with different uses. In a simple segmented machine each logical address is a segment identifier plus a byte displacement. A descriptor supplies a base, a length and permitted operations. The processor checks the displacement before adding the base.

A useful analogy is a room number and a seat number. Seat 12 may be valid in one room and invalid in another. A page number instead selects a uniformly sized block. Segmentation exposes meaningful regions and makes per-region sharing natural, but variable sizes complicate placement and growth.

|Property|Simple segmentation|Simple paging|
|---|---|---|
|Size|Depends on region|Fixed per page size|
|Address selection|Segment and displacement|Page and offset|
|Typical waste|Holes between regions|Unused portion of last page|

```dot
"Segment ID" -> "Descriptor"
"Descriptor" -> {"Base" "Limit and permissions"}
"Offset + width" -> "Limit and permissions" -> {"Reject" "Accept"}
{"Base" "Accept"} -> "Base plus offset"
```

## Worked example

Code begins at 1000 and has length 120. Data begins at 3000 and has length 64. A four-byte access at data offset 60 covers offsets 60 to 63, which fit. Starting at 61 would touch offset 64, one byte beyond the end. Checking only the first byte would wrongly accept it.

## Implementation

Save as `segments.py` and run `python segments.py` with Python 3.11 or newer.

```python
segments = {"code":(1000,120,"rx"),"data":(3000,64,"rw")}
def locate(name,offset,width,op):
    base,length,rights = segments[name]
    if width <= 0 or offset < 0 or width > length-offset:
        return "bounds"
    if op not in rights:
        return "rights"
    return base+offset

print(locate("data",60,4,"w"))
print(locate("data",61,4,"w"))
print(locate("code",0,1,"w"))
assert locate("data",64,1,"r") == "bounds"
assert locate("code",119,1,"x") == 1119
```

```text
3060
bounds
rights
```

## Reading the result

The subtraction form avoids adding a large offset and width before checking them. In a fixed-width unsigned implementation first reject an offset greater than the length to prevent underflow. Descriptor lookup and arithmetic take constant time in this model. The system still has to find a contiguous region when allocating a segment.

## Interview questions

### How does relocation work?

Move the contents and change the base descriptor while preserving offsets. Synchronize users of the segment before old storage is reclaimed.

### What happens when the data region grows?

An adjacent allocation may prevent growth in place. The allocator can relocate, reserve slack or use paging beneath the segment.

### Does a segmentation fault prove segmented hardware is in use?

No. The name is also used for invalid memory accesses on systems using paged address spaces. Inspect the fault address and mapping permissions.

## Revision

Choose the descriptor, validate the complete byte interval and rights, then relocate. Region size and physical placement are separate design choices.
