from resume import observations,resumed

rows = observations()
from statistics import median
def summarize(records):
    if len({r["person"] for r in records})!=len(records):
        raise ValueError("repeated participant")
    scan = [r for r in records if r["method"]=="scan"]
    failed = [r for r in scan if not resumed(r)]
    return (len(scan),[r["person"] for r in failed],
            sum(r["revised"] for r in failed),
            median(r["find_s"] for r in scan) if scan else None)
print(summarize(rows))
assert summarize(rows)==(5,["P2","P3","P5"],2,72)
assert summarize(rows[6:])==(0,[],0,None)
try:
    summarize(rows+rows[:1])
except ValueError as e:
    print(e)
else:
    raise AssertionError("participant double counted")
