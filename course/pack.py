"""Build local lesson literals. Source data is maintained with the app, never fetched at runtime."""
from pathlib import Path
import csv,json,ast
root=Path(__file__).resolve().parent
def lines(name):return (root/(name+'.txt')).read_text().splitlines()
def dump(data):return json.dumps(data,ensure_ascii=False)
cx,ds=json.loads((root/'ai.json').read_text())
assert (len(cx),len(ds))==(21,51)
links={
'Operating systems':'https://pages.cs.wisc.edu/~remzi/OSTEP/',
'DBMS':'https://sqlbolt.com/',
'Networks':'https://gaia.cs.umass.edu/kurose_ross/interactive/',
'OOP':'https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines',
'Computer architecture':'https://www.geeksforgeeks.org/computer-organization-architecture/computer-organization-and-architecture-tutorials/',
'Generative AI':'https://docs.langchain.com/oss/python/langchain/agents',
'Agentic AI':'https://github.com/entbappy/Complete-Agentic-AI-Course',
'Model internals':'https://huggingface.co/learn/llm-course/chapter1/1',
'Low-level design':'https://github.com/adityatandon15/Low-Level-Design-Course'}
groups={}
rows=[]
models={r.split('|')[0]:r.split('|',4)[1:] for r in lines("models")}
for source in ['units','ai','lld']:
    if source=='lld':g='Low-level design'
    for line in lines(source):
        if line.startswith('#'):
            g=line[1:]
            groups[g]=[]
            continue
        if source=='lld':
            i=len(rows)-sum(map(len,groups.values()))
            ids=json.loads((root/'videos.json').read_text())
            title=line.split('~')[0]
            lang='C++17'
        else:
            i=len(groups[g])
            title,note,question,right,wrong,*fields=line.split('|',6 if source=='ai' else 7)
            ids={'Generative AI':cx,'Agentic AI':ds}.get(g,[])
            code=lab=''
            lang='JavaScript'
            if source=='ai':
                key,code=fields
                param,m,lab,fn=models[key]
                code=code.replace('§','|').replace(r'\\','§').replace(r'\n','\n').replace('§','\\')
                lang='Shell' if code.startswith("docker ") else 'Python'
                if lang=='Python':ast.parse(code)
            else:
                param,m,fn=fields
            u=dict(title=title,note=note,question=question,right=right,wrong=wrong,param=param,max=int(m),lab=lab,code=code,lang=lang,video=ids[i] if i<len(ids) else '')
            groups[g].append(dump(u)[:-1]+',run:'+fn.strip()+'}')
        rows.append([g,i+1,title,lang,'C++ output replay' if source=='lld' else param,links[g],('https://www.youtube.com/watch?v='+ids[i]) if i<len(ids) else ''])
assert len(groups['Generative AI'])==21 and len(groups['Agentic AI'])==51
with (root.parent/'Coverage.csv').open('w') as f:
    w=csv.writer(f)
    w.writerow(['Track','Lesson','Topic','Example','Activity','Track reference','Video'])
    w.writerows(rows)
out='const referencesByTrack='+dump(links)+';\nconst subjects={\n'+',\n'.join(dump(g)+':['+',\n'.join(units)+']' for g,units in groups.items())+'};\n'
(root.parent/'app/src/main/assets/units.js').write_text(out)
print(len(rows),'lessons', {g:len(x) for g,x in groups.items()})
