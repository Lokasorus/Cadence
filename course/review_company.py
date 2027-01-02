"""Create a standalone local review page from company_packs output."""
import sys,json
from pathlib import Path
folder=Path(sys.argv[1]).resolve()
if folder.is_relative_to(Path(__file__).resolve().parents[1]):raise ValueError('Use private directory')
rows=[json.loads(l) for l in (folder/'questions.private.jsonl').read_text(encoding='utf8').splitlines()]
refs=json.loads((folder/'evidence.private.json').read_bytes())
similar=folder/"similar.private.json"
near=json.loads(similar.read_bytes()) if similar.exists() else {}
for item in rows:
 item["matches"]=near.get(item["id"],[])
 item['sources']=[dict(path=r['path'],page=e['page']) for e in item.pop('evidence') for r in refs[e['file']]]
html="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
<title>Cadence · Question review</title>
<style>body{max-width:1180px;margin:28px auto;padding:0 16px;background:#f6f7fc;font:16px/1.55 system-ui;color:#252644}h1{letter-spacing:-1px;line-height:1.1}h2{font-size:19px}header,nav{display:flex;flex-wrap:wrap;gap:10px;align-items:center}header{justify-content:space-between}strong,a{color:#5036bc}main{display:grid;grid-template-columns: minmax(0,1fr) minmax(0,1.4fr);gap:20px;margin-top:18px}section{background:white;padding:18px;border:1px solid #e1e3f1;border-radius:16px;min-width:0}button,input,select,textarea{font:inherit;min-width:0;max-width:100%;box-sizing:border-box;border-radius:9px;background:white;border:1px solid #d5d7ee;padding:9px 12px;color:inherit}button{cursor:pointer;font-weight:600}button:hover,button[aria-current=true]{background:#eeebff}button.go{background:#5739cd;color:white}input,textarea{width:100%}label{display:block;margin:12px 0;font-size:15px}textarea{height:38vh;resize:vertical;font:16px/1.5 monospace}#list button{display:block;width:100%;text-align:left;border:none;overflow-wrap:anywhere;padding:12px;margin:4px 0}small{color:#636587;display:block}#list{max-height:68vh;overflow:auto}a{overflow-wrap:anywhere;display:block}#find{width:250px;flex-grow:1}#note{margin:14px 0}#status{min-height:1.6em}@media(max-width:710px){main{grid-template-columns:1fr}#list{max-height:29vh}body{margin:12px auto}}</style>
<header><strong>Cadence • Private collection</strong><button class=go id=export>Export reviewed prompts</button></header>
<h1>Company question review</h1>
<p>These are OCR drafts. Compare each against the original, repair missing context and remove personal details before approving. Employer labels are provisional. Changes stay in this browser. Export periodically for backup.</p>
<nav><select id=company aria-label=Company></select><select id=topic aria-label=Topic></select><select id=filter aria-label=Status><option>All statuses</option><option>Drafts</option><option>Reviewed</option><option>Excluded</option></select><select id=near aria-label="Similarity"><option value="">All matches</option><option value="similar">Possible duplicates</option><option value="single">No close match found</option></select><input id=find type=search placeholder="Find words from a question" aria-label=Search></nav>
<div id=note></div><main><section><div id=list></div><nav><button id=prev>Previous</button><span id=page></span><button id=next>Next</button></nav></section>
<section><div id=edit hidden><strong id=meta></strong><label>Company<input id=org maxlength=90></label><label>Title<input id=title maxlength=140></label><label>Question<textarea id=body maxlength=4900></textarea></label><nav><button id=approve class=go>Approve</button><button id=draft>Keep draft</button><button id=exclude>Exclude</button></nav><p role=status id=status></p>
<div id=matches></div><details open><summary>Source files on H:</summary><div id=refs></div></details></div></section></main>
<script>
const rows=DATASET,el=id=>document.getElementById(id),prefix="cadence.review.v1.";
const byId=new Map(rows.map(r=>[r.id,r]));let page=0,selected=null,shown=[],n=20;
for(const r of rows){try{Object.assign(r,JSON.parse(localStorage.getItem(prefix+r.id)||"{}"))}catch{}}
for(const k of ["company","topic"]){
 el(k).add(new Option(k==="company"?"All companies":"All topics",""));
 for(const v of [...new Set(rows.map(r=>r[k]))].sort())el(k).add(new Option(v,v))
}
function show(r){
 selected=r; el("edit").hidden=!r;if(!r)return;
 el("meta").textContent=r.topic+" · "+(r.status||"Drafts");el("org").value=r.company;el("title").value=r.title;el("body").value=r.prompt;
 const panel=el("matches");panel.replaceChildren();
 if(r.matches.length){
   const info=document.createElement("p");info.textContent="Possible duplicates. Compare the constraints, numbers and employer attribution before deciding. No automatic merge.";panel.append(info);
   for(const match of r.matches){
    const other=byId.get(match.id);if(!other)continue;
    const d=document.createElement("details"),h=document.createElement("summary"),p=document.createElement("p");
    h.textContent=match.similarity+"% overlap · "+other.company+" · "+other.title;
    p.textContent=other.prompt;d.append(h,p);panel.append(d);
   }
 }
 el("refs").replaceChildren();for(const s of r.sources){const a=document.createElement("a");a.href="file:///H:/"+s.path.split(String.fromCharCode(92)).map(encodeURIComponent).join("/");a.textContent=s.path+" · "+s.page;a.target="_blank";a.rel="noopener";el("refs").append(a)}
 for(const b of el("list").children)b.setAttribute("aria-current",b.dataset.id===r.id)
}
function draw(){
 const q=el("find").value.trim().toLowerCase(),f=el("filter").value;
 shown=rows.filter(r=>(!el("near").value||(el("near").value==="similar")===!!r.matches.length)&&(!el("company").value||r.company===el("company").value)&&(!el("topic").value||r.topic===el("topic").value)&&(f==="All statuses"||f===(r.status||"Drafts"))&&(!q||(r.company+" "+r.title+" "+r.prompt).toLowerCase().includes(q)));
 page=Math.max(0,Math.min(page,Math.ceil(shown.length/n)-1));el("list").replaceChildren();
 const view=shown.slice(page*n,(page+1)*n);
 for(const r of view){const b=document.createElement("button");b.dataset.id=r.id;b.textContent=r.title;const info=document.createElement("small");info.textContent=r.company+" · "+r.topic+" · "+(r.status||"Drafts");b.append(info);b.onclick=()=>show(r);el("list").append(b)}
 el("note").textContent=shown.length+" matching drafts and decisions · "+rows.filter(r=>r.status==="Reviewed").length+" approved across all companies";
 el("page").textContent=(shown.length?page+1:0)+" / "+Math.ceil(shown.length/n);el("prev").disabled=!page;el("next").disabled=(page+1)*n>=shown.length;show(view.includes(selected)?selected:view[0])
}
for(const id of ["company","topic","filter","find","near"])el(id).oninput=()=>{page=0;draw()}
el("next").onclick=()=>{page++;draw()};el("prev").onclick=()=>{page--;draw()};
for(const [k,status] of [["approve","Reviewed"],["draft","Drafts"],["exclude","Excluded"]])el(k).onclick=()=>{
 const r={company:el("org").value.trim(),title:el("title").value.trim(),prompt:el("body").value.trim(),status};
 if(!r.company||!r.title||!r.prompt){el("status").textContent="Fill all three fields first.";return}
 try{localStorage.setItem(prefix+selected.id,JSON.stringify(r))}catch{el("status").textContent="Browser storage full. Export existing reviews first.";return}
 Object.assign(selected,r);el("status").textContent="Saved · "+status;draw()
}
el("export").onclick=()=>{
 const items=rows.filter(r=>r.status==="Reviewed").map(({id,company,title,prompt,topic})=>({id,company,title,prompt,topic,reviewed:true}));
 if(!items.length){el("note").textContent="Approve at least one question first.";return}
 const a=document.createElement("a");a.download="Cadence-reviewed.json";a.href=URL.createObjectURL(new Blob([JSON.stringify({format:"cadence-company-v1",items})],{type:"application/json"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
draw()
</script></html>"""
(folder/('Review-audited.private.html' if similar.exists() else 'Review.private.html')).write_bytes(html.replace('DATASET',json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')).encode())
print(len(rows))
