import os
raw = os.environ.get("PAGE_SIZE","")
if not (raw.isascii() and raw.isdecimal() and len(raw) <= 3 and 1 <= int(raw) <= 100):
    raise SystemExit("invalid page size")
size = int(raw)
print((41 + size - 1) // size)
