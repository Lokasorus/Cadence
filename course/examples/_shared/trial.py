"""Fabricated onboarding study. Fixed margins for teaching, not observed effects.
One independent account per row. All have seven days of follow-up in UTC.
A keeps the standard checklist. B offers a guided first study session.
"""
from random import Random

def trial(seed=42):
    rng = Random(seed)
    ids = [f"U{i:04d}" for i in range(1,4001)]
    rng.shuffle(ids)
    records = []
    for arm,people,active,errors in [
        ("A",ids[:2000],820,40),("B",ids[2000:],900,70)]:
        reached = set(rng.sample(people,active))
        failed = set(rng.sample(people,errors))
        for uid in people:
            records.append(dict(uid=uid,arm=arm,activated=int(uid in reached),
                                error=int(uid in failed)))
    return sorted(records,key=lambda r:r["uid"])

def counts(records,metric):
    if not records or len({r["uid"] for r in records}) != len(records):
        raise ValueError("empty or duplicate account")
    groups = {"A":[],"B":[]}
    for r in records:
        if r["arm"] not in groups or r[metric] not in (0,1):
            raise ValueError("check assignment and outcome")
        groups[r["arm"]].append(r[metric])
    if not all(groups.values()):
        raise ValueError("missing arm")
    return [(sum(v),len(v)) for v in groups.values()]
