"""Export a typed, reconciled snapshot for the weekly spreadsheet exercises."""
from clean import clean
from study import extract
import csv
from pathlib import Path

def export(folder):
    d = extract()
    rows,issues = clean(d)
    assert len(rows) == len({r["eid"] for r in rows}) == 16
    assert len(rows)+len(issues)==len(d["events"])==21
    assert sum(r["seconds"] for r in rows)==6790
    fields = ["eid","sid","uid","started","week","seconds"]
    activity = [{k:r[k] for k in fields} for r in sorted(rows,key=lambda x:x["eid"])]
    ledger = [dict(eid=k,reason=v) for k,v in issues]
    for key,records in {**d,"activity":activity,"exceptions":ledger}.items():
        with (Path(folder)/(key+".csv")).open("w",encoding="utf-8",newline="") as f:
            writer = csv.DictWriter(f,fieldnames=list(records[0]))
            writer.writeheader()
            writer.writerows(records)
    return activity

if __name__ == "__main__":
    export(".")
