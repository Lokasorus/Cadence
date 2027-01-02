"""Export existing chapter Q&A for private editorial review. Run with Python 3.12."""
from pathlib import Path
import json,re,hashlib,sys,collections
root=Path(sys.argv[1])
out=Path(__file__).resolve().parent
bank=[];seen=set(); coverage=collections.Counter()
for p in sorted((root/'course/chapters').glob('*.md')):
 raw=p.read_text(encoding='utf8')
 meta=json.loads(raw.splitlines()[0])
 block=raw.split('\n## Interview questions\n')[-1].split('\n## Revision\n')[0]
 questions=re.findall(r'^### ([^\n]+)\n(.*?)(?=^### |\Z)',block,re.M|re.S)
 assert len(questions)==3,p
 for ordinal,(q,a) in enumerate(questions,1):
  q=q.strip();a=a.strip();assert q and a,p
  key=f"chapter/{meta['id']}/interview/{ordinal}"
  assert key not in seen
  seen.add(key)
  bank.append(dict(id=key,chapter=meta['id'],route=meta['p'],group=meta['g'],module=meta.get('module',meta['g']),chapter_title=meta['title'],chapter_level=meta['level'],source=p.relative_to(root).as_posix(),question=q,reference_answer=a,content_hash=hashlib.sha256((q+'\n'+a).encode()).hexdigest(),state='seed_needs_context_review'))
  coverage[meta['p']]+=1
assert len(bank)==2937 and len(set(x['chapter'] for x in bank))==979
(out/'Cadence-interview-seeds.jsonl').write_bytes(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in bank).encode())
print(coverage,len(bank))
