"""Read-only directory inventory. Run locally with Python 3.12. No OCR or uploads."""
from pathlib import Path
from collections import Counter,defaultdict
import os,re,json,hashlib,sys
out=Path(__file__).resolve().parent
root=Path(sys.argv[1] if len(sys.argv)>1 else 'H:/').resolve()
names=['All company questions','Companies OA 2025','Company wise prep resource','Company-wise Question 2026','OA','Placements']
placed=['2023_OA_Question','OA-2024','Placement','PLACEMENT 23']
bad={'hands on','handson','intern doc','mech core','vikas','unknown','zzz...unknown','texas','grow','apect ratio','axtiria','fujutsu','deloitee','twillio','zscalar','justpay','srib','edelwiess'}
aliases={'bny melon':'BNY Mellon','bny mellon':'BNY Mellon','de shaw':'D. E. Shaw','deshaw':'D. E. Shaw','amazon':'Amazon','devrev':'DevRev','dev rev':'DevRev','phone pe':'PhonePe','phonepe':'PhonePe','mathwork':'MathWorks','mathworks':'MathWorks','maq software':'MAQ Software','maq':'MAQ Software','sirionlabs, inc':'SirionLabs','sirion lab':'SirionLabs','sap lab':'SAP Labs','sap labs':'SAP Labs','oracle':'Oracle','ukg':'UKG','meesho sde':'Meesho','ibm girls':'IBM','ibm diversity hiring pool campus':'IBM','ibm':'IBM','deloitte appti management q':'Deloitte','axtria inc. ( analyst)':'Axtria','trilogy question':'Trilogy','tredence analysts ds role':'Tredence','reliance last year':'Reliance','accenture-japan':'Accenture','japan accenture':'Accenture','accenture japan':'Accenture','accenture':'Accenture','texas instrument':'Texas Instruments','squarepoint capital':'Squarepoint Capital','ubs':'UBS','databricks':'Databricks','nvidia':'NVIDIA','pwc':'PwC','media.net':'Media.net','paypal':'PayPal','dp world':'DP World','jsw':'JSW','epi':'EPI','cisco':'Cisco','exl':'EXL','ola':'Ola','ion':'ION','arm':'ARM','kla':'KLA','icici bank':'ICICI Bank','zs associates':'ZS Associates','edgeq':'EdgeQ','linkedin':'LinkedIn','browserstack':'BrowserStack','razorpay':'Razorpay','ui path':'UiPath'}
def label(s):
 k=re.sub(r'_(?:iitr|iitk|iitd|nitdelhi)$| oa$','',s.strip('_ ').lower()).replace('_',' ')
 if k in bad or k.startswith('company ('):return ''
 return aliases.get(k,k.title())
def titles(parts):
 if len(parts)<4 or parts[0]!='Placements' or parts[1] not in placed[:3]:return []
 v=parts[3].replace('_',' ').strip()
 if re.match(r'^\d+\s+Ques?\s',v,re.I):return [x.strip() for x in re.split(r'\d+\)\s*',v)[1:] if x.strip()]
 if parts[1]=='OA-2024' and not v.startswith('Question '):return []
 if not re.match(r'^(?:Question )?\d+[. ]',v) and parts[1]=='Placement' and v.lower() not in {'happy number','ramble raffle','networking company','space agency'}:return []
 v=re.sub(r'^(?:Question )?\d+\.?\s+','',v).strip(' ()')
 if not re.search('[A-Za-z]',v) or re.match(r'^(?:apti|solutions?|sql$|rest api$|iit|non coding|coding$|mcq|set |question\s*\d*$)',v,re.I):return []
 return [v]
def typ(p):
 e=p.suffix.lower().lstrip('.')
 for k,s in [('Image','jpg png jpeg heic webp'),('Document','pdf doc docx odt txt ppt xlsx'),('Code or data','cpp java py json html'),('Archive','gz zip'),('Video','mp4')]:
  if e in s.split():return k
 return 'Other'
err=[]; skipped=Counter();sources=[]; counts=Counter(); groups={}; filetypes=Counter()
for name in names:
 d=root/name
 if not d.is_dir() or d.is_symlink() or d.is_junction():err.append(name);continue
 counts[name]=0
 for loc,dirs,files in os.walk(d,onerror=lambda e:err.append(e.filename)):
  dirs[:]=sorted(x for x in dirs if x!='__MACOSX' and not (Path(loc)/x).is_junction() and not (Path(loc)/x).is_symlink())
  for file in sorted(files):
   p=Path(loc)/file
   if file.startswith(('.','~')) or file=='Thumbs.db' or p.is_symlink():continue
   parts=p.relative_to(root).parts;counts[name]+=1
   try:n=p.stat().st_size
   except OSError:err.append(str(p));continue
   ext=typ(p);filetypes[ext]+=1
   if (name=='Placements' and parts[1] not in placed) or re.search(r'resume|verification quer|phone list|student list|candidate.?list|password|credentials',str(p),re.I):
    skipped['Outside selected question folders or sensitive name']+=1;continue
   if parts[1].startswith('Company ( example'):skipped['Template']+=1;continue
   pos=2 if name=='Placements' else 1
   raw=parts[pos] if len(parts)>pos+1 else ''
   company=label(raw) if raw else ''
   key=str(p.parent.relative_to(root))
   if key not in groups:
    groups[key]=dict(folder=key,company=company or 'Unassigned',source=name,original_label=raw,titles=titles(parts[:-1]) if company else [],files=[])
   f=dict(name=file,kind=ext,bytes=n)
   groups[key]['files'].append(f)
   sources.append((p,f))
print('Inventory',counts,filetypes,len(sources),skipped,len(groups),flush=True)
def write():
 result=dict(root=str(root),folders=counts,formats=filetypes,excluded=skipped,errors=err,groups=list(groups.values()))
 (out/'Cadence-company-sources.private.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf8')
write()
sizes=Counter(f['bytes'] for p,f in sources)
for i,(p,f) in enumerate(sources):
 if sizes[f['bytes']]<2:continue
 try:
  with p.open('rb') as stream:f['sha256']=hashlib.file_digest(stream,'sha256').hexdigest()
 except OSError:err.append(str(p))
write()
print('Repeated copies',sum(n-1 for n in Counter(f['sha256'] for p,f in sources if 'sha256' in f).values()),'Errors',len(err))
