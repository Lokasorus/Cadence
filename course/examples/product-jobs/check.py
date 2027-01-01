from resume import observations,resumed

rows = observations()
from collections import defaultdict
def segment(records):
    groups = defaultdict(list)
    for r in records:
        label = r.get("intent") or "unknown"
        groups[label].append(resumed(r))
    return {k:(sum(v),len(v)) for k,v in sorted(groups.items())}
result = segment(rows)
print(result)
assert result=={"continue":(3,6),"review":(2,2)}
unknown = dict(rows[0],intent=None)
assert segment([unknown])=={"unknown":(1,1)}
assert segment([])=={}
print("continue via outline",[r["person"] for r in rows
                              if r["method"]=="outline" and r["intent"]=="continue"])
