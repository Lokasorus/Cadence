from pathlib import Path
import sys, json

cases = [("empty",0,0),("full",2,1),("partial",3,2)]
rows = []
for name,n,want in cases:
    got = n//2 if sys.argv[1:] == ["broken"] else (n+1)//2
    rows.append(dict(case=name,expected=want,actual=got,passed=got==want))
failed = sum(not row["passed"] for row in rows)
Path("report.json").write_text(json.dumps({"failed":failed,"cases":rows},indent=2))
print("failed",failed)
sys.exit(int(failed > 0))
