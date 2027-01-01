def pages(count, size):
    if count < 0 or size < 1:
        raise ValueError("invalid dimensions")
    return (count + size - 1) // size

assert [pages(n,2) for n in [0,1,4,5]] == [0,1,2,3]
