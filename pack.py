"""python3 pack.py /path/to/system-design-mastery (markdown-it-py)."""
from pathlib import Path
from markdown_it import MarkdownIt
import ast,base64,html,json,re,sys
root=Path(sys.argv[1]).resolve()
md=MarkdownIt('commonmark',{'html':False}).enable('table')
md.renderer.rules['link_open']=lambda *_:'<span class="ref">'
md.renderer.rules['link_close']=lambda *_:'</span>'
md.renderer.rules['image']=lambda *_:''
def render(file):
    doc=md.render(re.sub(r'</?(?:summary|details|br)\b[^>]*>', '\n\n',file.read_text()))
    assert not re.search(r'<(?:script|object|embed|iframe|style|link)\b|\son\w+\s*=[\'"]',doc,re.I)
    return doc
def diagram(path):
    data=path.read_bytes()
    assert not re.search(b'<script|foreignObject|href=|url\\(http',data,re.I)
    return 'data:image/svg+xml;base64,'+base64.b64encode(data).decode()
def plain(s):
    return html.unescape(re.sub('<[^>]+>','',s.replace('<br>','\n')))
cards=[row.split('\t') for row in next((root/'flashcards').glob('*.tsv')).read_text().splitlines() if row and row[0]!='#']
qs=next(ast.literal_eval(n.value) for n in ast.parse((root/'quiz/questions.py').read_text()).body if isinstance(n,ast.AnnAssign) and n.target.id=='QUESTIONS')
def item(p):
    i=p.name[:2]
    case=p.parent.name=='designs'
    r=p/'README.md'
    return dict(title=r.read_text().splitlines()[0].split('·')[-1].strip(),doc=render(r),pic=diagram(root/'assets'/('designs' if case else '')/(p.name+'.svg')),
      files={f.name:f.read_text() for f in sorted(p.glob('*.py'),key=lambda k:(k.name!='demo.py',k.name))},
      quiz=[] if case else [q[1:] for q in qs if q[0]==i],
      cards=[] if case else [[plain(q).partition('\n')[2],plain(a)] for q,a,_ in cards if plain(q).startswith(i+' ')])
data=dict(license=(root/'LICENSE').read_text(),units=[item(p) for loc in [root,root/'designs'] for p in sorted(loc.glob('[0-9][0-9]-*'))],
 interviews=[dict(title=f.read_text().splitlines()[0].lstrip('# '),doc=render(f)) for f in sorted((root/'interviews').glob('[0-9]*.md'))])
print(len(data['units']),len(data['interviews']),sum(len(u['quiz']) for u in data['units']),sum(len(u['cards']) for u in data['units']))
Path(__file__).resolve().with_name('app').joinpath('src/main/assets/mastery.js').write_text('const mastery = '+json.dumps(data,ensure_ascii=False)+';\n')
