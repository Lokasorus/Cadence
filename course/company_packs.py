"""Group OCR evidence locally. Usage: python company_packs.py private-db-dir private-output-dir"""
import hashlib,json,re,sqlite3,sys
from pathlib import Path
from collections import Counter,defaultdict
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
if out.is_relative_to(Path(__file__).resolve().parents[1]):raise ValueError('Choose private output outside the repository')
out.mkdir(exist_ok=True,parents=True)
packs=out/'companies';packs.mkdir(exist_ok=True)
d=sqlite3.connect((root/'local.sqlite').as_uri()+'?mode=ro',uri=True)
refs=defaultdict(list)
for k,p,c,s,t,kind in d.execute("select * from sources order by path"):
    refs[k].append(dict(path=p,company=c,collection=s,titles=json.loads(t),kind=kind))
counter=Counter();by=defaultdict(dict);fragments=[];manual=[];topics=Counter()
def token(s):return hashlib.sha256(s.encode()).hexdigest()[:24]
def topic(s):
    for name,rg in [('SQL',r'\bsql\b|write a query|select\s+.+from\b'),('Coding',r'function description|given an? (?:array|string|integer|tree|graph)|return (?:an |the )?integer|input format|code question|constraints'),('Quantitative',r'probability|percentage|interest rate|ratio of|profit|average speed'),('CS core',r'thread|database|processes|network|inheritance|compiler|operating system'),('Behavioral',r'tell me about|experience with|time when you'),('Data analysis',r'regression|standard deviation|confidence interval|dataframe'),('Product',r'prioritiz|user retention|conversion rate')]:
        if re.search(rg,s,re.I):return name
    return 'Other'
def segments(text):
    return re.split(r'(?im)(?=^(?:\s{0,3}(?:(?:code )?question\s*(?:no\.?\s*)?\d{1,3}\b|q[. ]?\d{1,3}\s*[:.)]|problem\s+\d{1,3}\b)))',text)
for k,pages,issue in d.execute('select * from extracted order by k'):
    if k not in refs:continue
    sources=refs[k]
    names={g['company'] for g in sources}-{'Unassigned'}
    label=next(iter(names)) if len(names)==1 else 'Unassigned'
    names_list=sorted(set(n for r in sources for n in r['titles']))
    pages=json.loads(pages);counter['unique_files']+=1
    if not pages:manual.append(dict(sha=k,sources=sources,reason=json.loads(issue) or ['no readable text']));continue
    counter['files_with_text']+=1
    for page,raw in pages:
        counter['pages_or_images']+=1
        for pos,txt in enumerate(segments(raw)):
            text=txt.strip()
            if not text:continue
            words=re.findall(r'[A-Za-z]{2,}',text)
            plain=re.sub(r'\s+',' ',text)
            key=token(re.sub(r'\s+',' ',text).casefold())
            noisy=bool(re.search(r'(?i)(?:\b(?:phone|e-?mail|registration|applicant|candidate|student)\s*(?:id|no|name|number|:)|https?://|\[private\]|[^\s]+@[^\s]+)',text))
            code=bool(re.search(r'(#include|using namespace|public static void|def \w+\(|function\s+\w+\s*\(|int main\()',text))
            likely=bool(re.search(r'(?i)(\?|\b(?:which|given|compute|calculate|implement|design|determine|consider|evaluate|write a|how (?:many|much)|what (?:is|are|will)|find (?:a|the)|choose (?:the|a)|function description|return the|you have|you are given)\b)',plain))
            cand=likely and not noisy and not code and len(words)>=11 and 55<=len(text)<4950
            evidence=dict(file=k,page=page,part=pos,issues=json.loads(issue))
            if not cand:
                fragments.append(dict(company=label,source=evidence,text=text,reason='check privacy' if noisy else 'code or solution' if code else 'fragment or non-question'));continue
            if key in by[label]:
                by[label][key]['evidence'].append(evidence);continue
            cat=topic(plain);topics[cat]+=1
            line=next((r for r in text.splitlines() if len(r)>20 and len(re.findall('[a-zA-Z]{3,}',r))>=3),plain)
            title=names_list[0] if len(names_list)==1 else line[:85].strip()
            by[label][key]=dict(id=token(label+'|'+key),company=label,title=title,prompt=text,topic=cat,reviewed=False,evidence=[evidence])
def save(name,content):
    (out/name).write_bytes(json.dumps(content,ensure_ascii=False,separators=(',',':')).encode())
def jsonl(name,rows):
    with (out/name).open('w',encoding='utf8') as h:
        for r in rows:h.write(json.dumps(r,ensure_ascii=False)+'\n')
allrows=[];report=[]
for c,items in sorted(by.items()):
    rows=sorted(items.values(),key=lambda x:(x['topic'],x['title']))
    filename=re.sub(r'[^a-zA-Z0-9.-]+','-',c)+'.json'
    save('companies/'+filename,dict(format='cadence-company-v1',items=rows))
    report.append([c,len(rows),filename]);allrows.extend(rows)
counter.update(candidates=len(allrows),fragments=len(fragments),manual=len(manual),company_labels=len(set(by)-{'Unassigned'}),unassigned=len(by.get('Unassigned',{})),source_files=sum(map(len,refs.values())))
save('coverage.json',dict(counts=counter,topics=topics,companies=report))
save('evidence.private.json',refs)
jsonl('fragments.private.jsonl',fragments);jsonl('manual-review.private.jsonl',manual)
jsonl('questions.private.jsonl',allrows)
for i in range(0,len(allrows),500):
    save('Practice-%02d.json'%(1+i//500),dict(format='cadence-company-v1',items=allrows[i:i+500]))
print(counter,topics)
print(sorted([(n,c) for c,n,_ in report],reverse=True)[:10])
