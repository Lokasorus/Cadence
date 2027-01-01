"""Classify deliveries once. A study event belongs to its session's UTC start."""
from datetime import datetime
from study import START, END

def clean(data):
    def unique(table,key):
        rows = data[table]
        result = {r[key]:r for r in rows}
        if len(result) != len(rows) or None in result:
            raise ValueError("invalid key in "+table)
        return result
    sessions = unique("sessions","sid")
    users = unique("learners","uid")
    seen, rows, issues = {}, [], []
    for e in data["events"]:
        eid = e["eid"]
        if not eid:
            raise ValueError("missing event key")
        if eid in seen:
            if e != seen[eid]:
                raise ValueError("conflicting "+eid)
            issues.append((eid,"duplicate"))
            continue
        seen[eid] = e
        s = sessions.get(e["sid"])
        sec = e["seconds"]
        if e["kind"] != "study":
            reason = "other"
        elif s is None or s["uid"] not in users:
            reason = "orphan"
        elif sec is None:
            reason = "missing"
        elif type(sec) is not int or not 0 <= sec <= 7200:
            reason = "range"
        else:
            instant = datetime.fromisoformat(s["started"])
            if not START <= instant < END or s["started"][:10] < users[s["uid"]]["joined"]:
                raise ValueError("outside eligibility")
            rows.append(dict(**e,uid=s["uid"],started=s["started"],
                             week=(instant-START).days//7+1))
            continue
        issues.append((eid,reason))
    return rows, issues

def weekly(data):
    rows,_ = clean(data)
    return [{r["uid"] for r in rows if r["week"]==w and r["seconds"]>=300}
            for w in (1,2,3)]
