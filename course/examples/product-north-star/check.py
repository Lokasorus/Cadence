from resume import observations,resumed

rows = observations()
def summarize(records):
    if len({r["person"] for r in records})!=len(records):
        raise ValueError("more than one return")
    known = [r for r in records if r["focus_s"] is not None]
    good = sum(resumed(r) for r in known)
    n = len(records)
    if not n:
        return None
    return (good/n,(good+n-len(known))/n)
clicked = {"P1","P2","P3","P4"}
print("clicks",len(clicked),"successes among clicks",
      sum(resumed(r) for r in rows if r["person"] in clicked))
print("complete",summarize(rows))
missing = [dict(r,focus_s=None) if r["person"]=="P6" else r for r in rows]
print("missing",summarize(missing))
assert summarize(rows)==(.625,.625)
assert summarize(missing)==(.5,.625) and summarize([]) is None
