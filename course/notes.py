"""Build the bundled chapters and validate lesson identities. Run after compiling course content."""
import json, subprocess, csv
from pathlib import Path
root = Path(__file__).resolve().parents[1]
assets = root / 'app/src/main/assets'
catalog = json.loads(subprocess.check_output(['node','-e', """
const fs = require('fs')
eval(['mastery','labs','objects','units'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\\n')+
'\\nconsole.log(JSON.stringify({...Object.fromEntries(Object.entries(subjects).map(([k,v])=>[k,v.map(x=>x.title)])),"Low-level design":objectLessons.map(x=>x.title),"High-level design":topics.map(x=>x[0])}))')
"""],cwd=assets))
rows=[]
for file in ['core','ai','lld','hld']:
    rows.extend(json.loads((root/'course'/'reading'/(file+'.json')).read_text()))
assert len(rows)==307
notes={}
audit=[]
for group,titles in catalog.items():
    notes[group]=[]
    for i,title in enumerate(titles,1):
        saved,idea,example,risk,url=rows[len(audit)]
        assert title==saved,(title,saved)
        assert url.startswith("https://www.geeksforgeeks.org/") and not any(c.isspace() for c in url),url
        words=len(' '.join([idea,example,risk]).split())
        assert words>45 and all([idea,example,risk])
        notes[group].append([idea,example,risk,url])
        audit.append([group,i,title,words,url])
assert len(audit)==len(rows)==len({x[1] for x in rows})==len({x[2] for x in rows})
(assets/'fieldnotes.js').write_text("const lessonNotes="+json.dumps(notes,ensure_ascii=False, separators=(',',':'))+";\n")
with (root/'Reading-map.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['Track','Lesson','Topic','New words','Related reading on GeeksforGeeks'])
    w.writerows(audit)
print(len(audit), 'chapters',sum(x[3] for x in audit),'words',len({x[4] for x in audit}),'URLs')
