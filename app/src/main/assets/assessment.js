"use strict";
const assessment = (() => {
  const modes=["Custom test","Adaptive practice","Revision set"];
  const formats=["All formats","Single choice","Select all","Number","Predict output","Fill in code"];
  const topics=[...flexBank.topics,"Aptitude","CS core"];
  const pool=[...flexBank.items,...Array.from({length:20},(_,i)=>({...practiceBank.tasks["q"+i],
    topic:i<10?"Aptitude":"CS core",type:"Single choice",minutes:2}))];
  const isBuilder=name=>modes.includes(name);
  const version="1.12";
  function generator(seed) {
    let n=2166136261;
    for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619);
    return ()=>{
      n=(n+0x6D2B79F5)|0;
      let r=Math.imul(n^(n>>>15),1|n);
      r^=r+Math.imul(r^(r>>>7),61|r);
      return ((r^(r>>>14))>>>0)/4294967296;
    };
  }
  function shuffle(list,rand) {
    const a=list.slice();
    for (let i=a.length-1;i>0;i--) {
      const j=Math.floor(rand()*(i+1));
      [a[j],a[i]]=[a[i],a[j]];
    }
    return a;
  }
  const norm=x=>String(x).trim().replace(/\s+/g," ");
  function grade(t,negative) {
    const value=norm(t.draft||"");
    if(t.type==="Select all"){
      const marked=new Set(t.selected||[]);
      if(!marked.size)return 0;
      const good=t.key.filter(k=>marked.has(k)).length;
      if(good<marked.size)return negative?-0.25:0;
      return good/t.key.length;
    }
    if(!value)return 0;
    if(t.type==="Number"){
      if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))return 0;
      return Math.abs(Number(value)-t.key)<=t.tolerance+(t.tolerance?1e-10:0)?1:0;
    }
    if(t.type==="Fill in code"){
      const token=s=>norm(s).toLowerCase().replace(/\s*(>=|<>|!=|>|<)\s*/g,"$1");
      return t.key.some(k=>token(value)===token(k))?1:0;
    }
    return value===norm(t.key)?1:0;
  }
  function choose(cfg,history,seed,now=Date.now()){
    const last=new Map();
    for(const a of history)if(a.kind==="Assessment"&&a.finished)
      for(const t of a.items)if(!t.company&&!last.has(t.id)&&Number.isFinite(t.grade))
        last.set(t.id,{grade:t.grade,flag:t.flags,due:!!a.due&&a.due<=now});
    const revision=cfg.preset==="Revision set",adaptive=cfg.preset==="Adaptive practice";
    const rank=t=>{
      const e=last.get(t.id);
      if(!e)return 2;
      if(e.grade<1)return 0;
      if(e.flag||e.due)return 1;
      return 3;
    };
    const eligible=pool.filter(t=>(cfg.subject==="All subjects"||cfg.subject===t.topic)&&
      (cfg.format==="All formats"||cfg.format===t.type)&&(!revision||rank(t)<2));
    const mixed=shuffle(eligible,generator(seed+"/draw"));
    if(adaptive||revision)mixed.sort((a,b)=>rank(a)-rank(b));
    const picked=mixed.slice(0,Number(cfg.quantity));
    return {available:eligible.length,picked,repeat:picked.filter(t=>rank(t)<2).length};
  }
  function builder(cfg,history,selectField) {
    const selection=choose(cfg,history,cfg.seed);
    const adaptive=cfg.preset==="Adaptive practice",revision=cfg.preset==="Revision set";
    return '<div class="stack"><p>'+(revision?"Revisit incorrect, partially correct, flagged or due questions from the latest graded attempt for each item.":adaptive?
      "Start with missed questions, then flagged or due work, then unseen questions. Your test stays fixed once you start.":
      "Build a test from original short questions. Each question has the same weight.")+'</p><div class="pxGrid">'+
      selectField("Subject","subject",["All subjects",...topics])+selectField("Question format","format",formats)+
      selectField("Number of questions","quantity",["1","3","5","8","10","15","20","30","40"])+
      selectField("Minutes","budget",["5","10","15","20","30","45","60","90"])+
      '</div><small role="status" id="oaPool">'+selection.available+' eligible · '+selection.picked.length+' selected'+
      (selection.picked.length<+cfg.quantity?" · Not enough matches. Reduce the count or broaden the filters.":"")+
      (adaptive||revision?" · "+selection.repeat+" for review":"")+'</small></div>';
  }
  function seedField(cfg) {
    return '<label>Test seed (optional)<input id="px_seed" autocomplete="off" maxlength="32" placeholder="Generated at launch" value="'+E(cfg.seed)+'"></label>'+
      '<small>A seed repeats the draw and choice order with the same settings, bank and history. It is visible in your report. Use a short label without personal details.</small>';
  }
  function renderAnswer(t) {
    if(t.type==="Select all")return '<div role="group" aria-label="Select all that apply"><small>Select all that apply</small>'+
      t.choices.map(value=>{
        const chosen=t.selected?.includes(value);
        return '<label class="pxOption oaCheck"><input type="checkbox" data-oa-index="'+t.choices.indexOf(value)+'" '+(chosen?"checked":"")+'>'+E(value)+'</label>';
      }).join("")+"</div>";
    const labels={"Number":"Numerical answer","Fill in code":"Missing code","Predict output":"Predicted output"};
    return '<label>'+labels[t.type]+'<input type="text" id="pxAnswer" maxlength="300" autocomplete="off" spellcheck="false" value="'+E(t.draft)+'"></label><small>'+
      (t.type==="Number"?(t.tolerance?"Absolute tolerance ±"+t.tolerance:"Exact value required")+". Enter a number without units.":
        t.type==="Fill in code"?"Enter only the missing fragment.":"Use the requested order. Extra whitespace is ignored.")+'</small>';
  }
  function bind(t,save){
    for(const el of document.querySelectorAll("[data-oa-index]"))el.onchange=()=>{
      t.selected=[...document.querySelectorAll("[data-oa-index]:checked")].map(x=>t.choices[+x.dataset.oaIndex]);
      save();
    };
  }
  function rule(t){
    return t.company?"Self-review":t.type|| (t.options?"Single choice":t.number!=null?"Number":t.lang||
      (t.labCase?"Scored case":t.design?"Design":"Written response"));
  }
  // Item bodies, reference keys, source files and local fixtures remain in the frozen item copies.
  function manifest(a,minutes,seed) {
    return {version:1,bank:version,scoring:"2027.01-v1",seed,minutes,negative:!!a.negative,
      sections:a.locks?.map(({section,end})=>({section,seconds:Math.round((end-a.started)/1000)}))||[],
      items:a.items.map(t=>({id:t.id,revision:t.version||1,section:t.section,weight:t.weight,format:rule(t),
        tools:t.lang?"Code editor and runner":t.design?"Design lab":t.chart?"Worksheet and chart":t.labCase?"Case table and CSV":"Answer field",
        order:t.choices?.map(v=>t.options.indexOf(v))}))};
  }
  function comparable(a,b) {
    if(!a.manifest||!b.manifest||a.id===b.id||b.finished>=a.finished||a.kind!=="Assessment"||b.kind!=="Assessment")return false;
    if([a,b].some(s=>s.items.some(t=>t.company||!Number.isFinite(t.grade)||t.self!=null||t.hint||t.unavailable)))return false;
    const shape=s=>JSON.stringify([s.manifest.bank,s.manifest.scoring,s.manifest.minutes,s.manifest.negative,s.manifest.sections,
      s.manifest.items.map(({order,...rest})=>rest),s.items.map(t=>t.lang)]);
    return shape(a)===shape(b);
  }
  function report(a,history) {
    if(!a.manifest)return "";
    const m=a.manifest;
    const ref=history.find(h=>comparable(a,h));
    const score=h=>Math.max(0,h.items.reduce((sum,t)=>sum+t.weight*t.grade,0));
    const delta=ref?+(score(a)-score(ref)).toFixed(2):null;
    return (ref?'<div class="pxTurn"><strong>Since the last comparable test · '+(delta>0?"+":"")+delta+
      ' points</strong><p>'+E(new Date(ref.finished).toLocaleString())+' · '+ +score(ref).toFixed(2)+' → '+ +score(a).toFixed(2)+
      ' / 100. Same questions, weights, grading rules, language and time limits.</p></div>':
      '<small>Comparisons require two fully auto-graded tests with matching items, versions, languages and rules.</small>')+
      '<details class="designPart"><summary>Test record · '+E(m.seed)+'</summary><p>Bank '+E(m.bank)+' · scoring '+E(m.scoring)+
      ' · '+(m.minutes?m.minutes+' minutes':'Untimed')+' · '+(m.negative?"Choice penalty on":"No choice penalty")+'</p>'+
      (m.sections.length?'<p>'+m.sections.map(r=>E(r.section)+" closes at "+r.seconds/60+" min").join(" · ")+'</p>':"")+
      '<ol>'+m.items.map(t=>'<li>'+E(t.id)+' v'+E(t.revision)+' · '+E(t.format)+' · '+E(t.tools)+' · '+ +t.weight.toFixed(2)+' pts</li>').join("")+
      '</ol><small>The report export includes this record, selected answers and local question snapshots.</small></details>';
  }
  return {modes,isBuilder,generator,shuffle,grade,choose,builder,seedField,renderAnswer,bind,manifest,report,comparable};
})();
