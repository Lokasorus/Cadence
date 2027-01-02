"""Build a local-only disposition ledger and identify draft pairs worth comparing."""
from collections import defaultdict, Counter
from pathlib import Path
import json, re, sys
from itertools import combinations

def rows(folder,name):
    with (folder/(name+".private.jsonl")).open(encoding="utf8") as f:
        for line in f:
            yield json.loads(line)

def links(questions):
    # Index text shingles, retaining numbers for final verification. Never auto-merge.
    grams=[]
    inverted=defaultdict(list)
    for i,q in enumerate(questions):
        words=re.findall(r"\w+",q["prompt"].casefold())
        tokens=set(zip(words,words[1:],words[2:]))
        grams.append(tokens)
        if len(tokens)<12:continue
        for token in tokens:inverted[token].append(i)
    pairs=Counter()
    for bucket in inverted.values():
        if 2<=len(bucket)<=24:
            pairs.update(combinations(bucket,2))
    result=defaultdict(list)
    for (i,j),matches in pairs.items():
        if matches<6:continue
        left,right=grams[i],grams[j]
        similarity=len(left&right)/len(left|right)
        if similarity<.72:continue
        for a,b in [(i,j),(j,i)]:
            result[questions[a]["id"]].append({"id":questions[b]["id"],"similarity":round(similarity*100)})
    return {k:sorted(v,key=lambda t:(-t["similarity"],t["id"])) for k,v in result.items()}

def audit(folder):
    if folder.is_relative_to(Path(__file__).resolve().parents[1]):raise ValueError("Use a private directory outside the repository.")
    refs=json.loads((folder/"evidence.private.json").read_bytes())
    ledger={key:dict(drafts=[],fragments=0,manual=False) for key in refs}
    drafts=list(rows(folder,"questions"))
    for q in drafts:
        for key in set(x["file"] for x in q["evidence"]):
            ledger[key]["drafts"].append(q["id"])
    for r in rows(folder,"fragments"):
        ledger[r["source"]["file"]]["fragments"]+=1
    for r in rows(folder,"manual-review"):
        ledger[r["sha"]]["manual"]=True
    for r in ledger.values():
        r["status"]="needs transcription" if r["manual"] else "drafts and fragments" if r["drafts"] and r["fragments"] else "drafts only" if r["drafts"] else "fragments only" if r["fragments"] else "no retained text"
    near=links(drafts)
    counts=Counter(row["status"] for row in ledger.values())
    summary={"sources":len(ledger),"drafts":len(drafts),"possiblePairs":sum(map(len,near.values()))//2,"sourcesByStatus":dict(counts)}
    for name,data in (("source-ledger",ledger),("similar",near),("audit",summary)):
        (folder/(name+".private.json")).write_text(json.dumps(data,sort_keys=True),encoding="utf8")
    print(json.dumps(summary))
if __name__=="__main__":audit(Path(sys.argv[1]).resolve())
