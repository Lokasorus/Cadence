"use strict";
// The editable source is plain text. Previews and calculations are derived and never used as candidate quotes.
const studioLabs = (() => {
  const inputs = [
    ["requests","Requests per day"],["peak","Peak multiplier"],["writePct","Writes (%)"],
    ["bytes","Bytes per write"],["days","Retention (days)"],["copies","Copies including primary"],
  ];
  const entries = [
    ["sequence","Message sequence","Client -> API | Reserve slot\nAPI -> Store | Conditional update\nStore -> API | Row count"],
    ["states","State transitions","Pending -> Confirmed | Payment accepted\nPending -> Cancelled | Timeout"],
    ["contract","Interface contract","Operation, inputs, response, validation, failure behavior and retry semantics"],
    ["assumptions","Capacity assumptions","Traffic shape, compression, index overhead and what you would measure"],
  ];
  function evidence(t) {
    const values = {};
    for (const [k] of [...entries,...inputs]) {
      const text = t.designNotes?.[k]?.trim();
      if (text) values[k]=text;
    }
    return Object.keys(values).length ? values : undefined;
  }
  function capacity(data) {
    const raw=inputs.map(([k])=>data[k]?.trim());
    if (raw.some(v=>!v)) return {error:"Fill all six fields for an estimate."};
    const [req,peak,share,size,days,copies]=raw.map(Number);
    if (raw.some(v=>!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||+v>Number.MAX_SAFE_INTEGER) ||
        ![req,size,days,copies].every(Number.isSafeInteger) || peak<1 || share>100 || copies<1 || days<1 || size<1)
      return {error:"Use nonnegative numbers, a peak factor of at least 1 and writes from 0 to 100%. Sizes, days and copies must be positive whole numbers."};
    const avg=req/86400;
    return {avg, peak:avg*peak, writes:avg*peak*share/100, gb:req*(share/100)*size*days*copies/1e9};
  }
  function estimates(data) {
    const result=capacity(data);
    if (result.error) return "<small>"+E(result.error)+"</small>";
    const fmt=v=>v.toLocaleString(undefined,{maximumSignificantDigits:5});
    return '<div class="designMetrics">'+[["Average requests/s",result.avg],["Peak requests/s",result.peak],["Peak writes/s",result.writes],["Stored GB",result.gb]]
      .map(([k,v])=>"<div><small>"+k+"</small><strong>"+fmt(v)+"</strong></div>").join("")+"</div>";
  }
  function paths(text) {
    const rows=[], invalid=[];
    const lines=text.split("\n");
    lines.forEach((line,i)=>{
      if (!line.trim()) return;
      const parts=line.match(/^\s*([^|→]+?)\s*(?:->|→)\s*([^|→]+?)\s*\|\s*(.+?)\s*$/);
      if(!parts||parts.slice(1).some(x=>!x.trim())||parts.slice(1,3).some(x=>x.includes("->")))invalid.push(i+1);
      else rows.push(parts.slice(1).map(x=>x.trim()));
    });
    return {rows,invalid};
  }
  function preview(text,state=false) {
    if (!text?.trim()) return "<small>Use one arrow and a label per line. The preview updates as you type.</small>";
    const {rows,invalid}=paths(text);
    let out=invalid.length?'<small role="status">Check arrow or label on lines '+invalid.join(", ")+".</small>":"";
    if (!rows.length)return out;
    const shown=rows.slice(0,24);
    if (rows.length>24) out+="<small>Preview shows the first 24 steps. All lines stay in your notes.</small>";
    const names=[...new Set(shown.flatMap(([a,b])=>[a,b]))];
    if (state) {
      const reachable=new Set([shown[0][0]]), ends=new Set(names), conflicts=new Set(), events=new Map();
      for (const [a,b,label] of shown) {
        ends.delete(a);
        const id=JSON.stringify([a,label]);
        if (events.has(id)&&events.get(id)!==b)conflicts.add(a+" / "+label);
        events.set(id,b);
      }
      for (const name of names) for(const [a,b] of shown) if(reachable.has(a))reachable.add(b);
      const gaps=names.filter(n=>!reachable.has(n));
      out+='<div class="designStates">'+shown.map(([a,b,event])=>'<div><b>'+E(a)+'</b><span>'+E(event)+' →</span><b>'+E(b)+'</b></div>').join("")+'</div>';
      out+="<small>Initial state · "+E(shown[0][0])+"<br>Terminal states · "+E([...ends].join(", ")||"None shown")+
        (gaps.length?"<br>Unreachable from start · "+E(gaps.join(", ")):"")+
        (conflicts.size?"<br>Check conflicting transitions · "+E([...conflicts].join(", ")):"")+"</small>";
      return out;
    }
    const x=n=>85+names.indexOf(n)*166, h=60+shown.length*58, w=names.length*166+100;
    const cap=(s,len)=>E(s.length>len?s.slice(0,len-1)+"…":s);
    out+='<div class="designSequence" tabindex="0" aria-label="Sequence preview. Full steps below."><svg role="img" aria-label="Message flow in time order" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+" "+h+'">';
    out+=names.map(n=>'<g transform="translate('+x(n)+' 0)"><path d="M0 38V'+(h-8)+'" stroke="currentColor" stroke-dasharray="4 5" opacity=".48"/><rect x="-74" y="3" width="148" height="34" rx="9" fill="var(--wash)"/><text y="25">'+cap(n,17)+'</text></g>').join("");
    out+=shown.map(([a,b,label],i)=>{
      const dx=x(b)-x(a),dir=dx<0?-1:1;
      const path=dx?'M0 0H'+dx:'M0 -9h58v18H0';
      return '<g transform="translate('+x(a)+' '+(74+58*i)+')"><text x="'+(dx?dx/2:28)+'" y="-18">'+(i+1)+". "+cap(label,18)+'</text><path stroke="currentColor" fill="none" stroke-width="1.7" d="'+path+'"/><path fill="currentColor" transform="translate('+dx+" "+(dx?0:9)+') scale('+(dx?dir:-1)+' 1)" d="M0 0l-10 -5v10z"/></g>';
    }).join("");
    return out+'</svg></div><ol>'+shown.map(([a,b,m])=>"<li>"+E(a+" → "+b+" · "+m)+"</li>").join("")+"</ol>";
  }
  function section(t,readonly=false) {
    const data=t.designNotes||{};
    if(readonly&&!evidence(t))return "";
    let out=entries.map(([k,name,example])=>{
      if(readonly&&!data[k])return "";
      const body=readonly ? '<p class="pxPre">'+E(data[k])+'</p>' :
        '<textarea aria-label="'+name+'" id="design_'+k+'" maxlength="1200" placeholder="'+E(example)+'">'+E(data[k]||"")+'</textarea>';
      return '<details class="designPart" '+(readonly?"open":"")+'><summary>'+name+'</summary>'+body+
        (["sequence","states"].includes(k)?'<div data-preview="'+k+'">'+preview(data[k],k==="states")+"</div>":"")+"</details>";
    }).join("");
    if(!readonly||inputs.some(([k])=>data[k]))out+='<details class="designPart" '+(readonly?"open":"")+'><summary>Capacity estimate</summary><div class="pxGrid">'+inputs.map(([k,label])=>readonly?
      "<div>"+label+" · "+E(data[k]||"—")+"</div>":'<label>'+label+'<input id="design_'+k+'" inputmode="decimal" maxlength="18" value="'+E(data[k]||"")+'"></label>').join("")+
      '</div><div data-preview="size" role="status">'+estimates(data)+'</div><small>Average rate uses 86,400 seconds per day. Storage uses daily writes × bytes × days × copies. GB is decimal and excludes overhead.</small></details>';
    return out;
  }
  function bind(t,save) {
    for (const [k] of [...entries,...inputs]) {
      const el=$("#design_"+k);
      if(!el)continue;
      el.oninput=()=>{
        t.designNotes??={};
        t.designNotes[k]=el.value;
        if(k==="sequence"||k==="states")$('[data-preview="'+k+'"]').innerHTML=preview(el.value,k==="states");
        else if(inputs.some(([n])=>n===k))$('[data-preview="size"]').innerHTML=estimates(t.designNotes);
        save();
      };
    }
  }
  function exportDesign(t) {
    if(!t.diagram?.trim()&&!evidence(t)&&!t.points)return notice("Add your design before exporting.");
    const notes=evidence(t)||{};
    Device.backup(JSON.stringify({designVersion:1,task:t.title,flow:t.diagram||"",positions:t.points,
      ...notes,estimates:capacity(notes).error?undefined:capacity(notes)},null,2));
  }

  // Small read-only formula grammar. No JavaScript evaluation, names or arbitrary references.
  function calculate(text,rows) {
    const s=text.toUpperCase().replace(/\s+/g,"");
    if(!s.startsWith("=")||s.length>160)return null;
    let i=1;
    const take=str=>s.startsWith(str,i)?(i+=str.length,true):false;
    const fail=()=>{throw Error("formula")};
    function atom(){
      if(take("-"))return -atom();
      if(take("+"))return atom();
      if(take("(")){const n=expr();if(!take(")"))fail();return n}
      const ref=s.slice(i).match(/^[B-D][23]/);
      if(ref){i+=2;return rows[ref[0]]}
      const n=s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if(n){i+=n[0].length;return Number(n[0])}
      const fn=s.slice(i).match(/^(SUM|AVERAGE|MIN|MAX|COUNT|ROUND)\(/);
      if(!fn)fail();
      i+=fn[0].length;
      const args=[];
      do{
        const span=s.slice(i).match(/^([B-D])([23]):([B-D])([23])/);
        if(!span)args.push(expr());
        else {
          i+=5;
          const [,a,b,c,d]=span;
          if(a>c||b>d)fail();
          for(let k=a.charCodeAt(0);k<=c.charCodeAt(0);k++)
            for(let r=+b;r<=+d;r++)args.push(rows[String.fromCharCode(k)+r]);
        }
      }while(take(","));
      if(!take(")")||args.some(v=>!Number.isFinite(v)))fail();
      const sum=args.reduce((a,b)=>a+b,0);
      switch(fn[1]){
        case "SUM":return sum;
        case "AVERAGE":return sum/args.length;
        case "COUNT":return args.length;
        case "MIN":return Math.min(...args);
        case "MAX":return Math.max(...args);
        case "ROUND":
          if(args.length!==2||!Number.isInteger(args[1])||Math.abs(args[1])>8)fail();
          return Math.sign(args[0])*Math.round(Math.abs(args[0])*10**args[1])/10**args[1];
      }
    }
    function term(){
      let n=atom();
      while(true){
        if(take("*"))n*=atom();
        else if(take("/")){const d=atom();if(d===0)fail();n/=d}
        else return n;
      }
    }
    function expr(){
      let n=term();
      while(true){if(take("+"))n+=term();else if(take("-"))n-=term();else return n}
    }
    try{const n=expr();return i===s.length&&Number.isFinite(n)?+n.toFixed(6):null}catch{return null}
  }
  return {calculate,evidence,capacity,paths,preview,section,bind,exportDesign};
})();
