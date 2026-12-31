"use strict";
const guide = (() => {
  const clips = new Map(), high = "High-level design";
  let active;
  const nf = new Intl.NumberFormat("en-IN", {maximumSignificantDigits: 6});
  const fmt = n => n == null ? "—" : Number.isInteger(n) ? n.toLocaleString("en-IN") :
    n && Math.abs(n) < 0.001 ? n.toExponential(2) : nf.format(n);
  const link = url => btn("Related reading on GeeksforGeeks", () => Device.browse(url), "soft");
  const model = i => {
    const [title,param,max,init,lab,run] = topics[i];
    return {g:high,i,title,param,max,init,lab,run};
  };
  const metrics = obj => Object.entries(obj).map(([k,v])=>`<span>${E(k)} <b>${fmt(v)}</b></span>`).join("");
  const snap = (u,n)=>`<div class="fn-snap"><b>${E(u.param)} · ${n}</b><div>${metrics(u.run(n))}</div></div>`;
  function read(u) {
    const [idea,example,risk,url] = lessonNotes[u.g][u.i];
    const hld = u.g === high;
    return `<article class="card fn-read">
      <section><h2>How it works</h2><p>${E(idea)}</p></section>
      <section class="fn-case"><h3>Worked example</h3><p>${E(example)}</p></section>
      <section class="fn-risk"><h3>What to watch for</h3><p>${E(risk)}</p></section>
      ${u.question ? `<details><summary>Check yourself · ${E(u.question)}</summary><p>${E(u.right)}</p></details>` : ""}
      <div class="actions">${link(url)}</div></article>` +
      (hld ? `<section class="card fn-read"><h3>Inside the simulation</h3><p>${E(u.lab)}</p>
        ${[...new Set([1,u.init,u.max])].map(n=>snap(u,n)).join("")}
        <details><summary>Inspect the calculation in JavaScript</summary><pre class="lxcode">${E(u.run.toString())}</pre></details></section>` : "");
  }
  // Evaluate the same parameters as the locally executable teaching models.
  function method(u,n) {
    let r=u.run(n);
    if (["Agentic AI","Generative AI","Model internals"].includes(u.g)) {
      switch (u.param) {
        case "Retrieved passages": return `Reserve 1,024 slots, then add ${n} × 320. That makes ${fmt(r.Used)} tokens against a 4,096-token window. ${r.Overflow ? "Trim at least "+fmt(r.Overflow)+" tokens." : fmt(r.Free)+" slots remain."}`;
        case "Daily requests": return `Every request costs 2 units. Another 10 units apply to each complete group of four. For ${n} requests that gives ${2*n} + ${10*r.Escalations} = ${r.Routed} units. This assumes the routing policy keeps quality acceptable.`;
        case "Temperature × 10": return `Temperature = ${n/10}. Subtract the largest logit before exponentiating to avoid overflow. The relative weights are 1, ${fmt(Math.exp(-10/n))} and ${fmt(Math.exp(-20/n))}. Divide each by their sum to get the plotted probabilities.`;
        case "Payload number": return `Input ${['{}','{"q":"2"}','{"q":0}','{"q":1}','{"q":5}','{"q":6}'][n-1]}. ${!r.Present?"The quantity is missing.":!r.Integer?"The quoted digits form a string.":!r.Accepted?"The integer falls outside [1, 5].":"The integer satisfies both inclusive bounds."} A flag of 1 means that check passed.`;
        case "Independent branches": return `Three workers need ⌈${n}/3⌉ = ${Math.ceil(n/3)} rounds. Multiply by 80 ms and add one 20 ms join for ${r["3 workers ms"]} ms. A partial last round still costs a full 80 ms.`;
        case "Overlap in tokens": return `After the first 200 tokens, each window adds only ${200-n} new tokens. Covering 800 more takes ${r.Windows-1} extra windows. Their overlapping prefixes duplicate ${fmt(r["Extra tokens"])} tokens in total.`;
        case "Top k": return `Relevant ranks included are ${[1,4,7].filter(x=>x<=n).join(", ")}. Precision divides ${r.Hits} hits by ${n} retrieved items. Recall divides by all 3 relevant items. Adding a distractor lowers precision without changing recall.`;
        case "Requested amount": return n>80?"Apply the hard limit of 80 first. An approval cannot override this rejection.":n>30?"This request passes the hard limit but exceeds 30. Pause until an authorized reviewer acts.":"The amount is within 1–30, so this toy policy needs no review. Real tools must also check identity and scope.";
        case "Step limit": return `The loop uses min(${n}, 4) × 150 = ${r.Steps*150} ms. ${r.Remaining?"Stopping now leaves "+r.Remaining+" unfinished steps.":"Stopping at success avoids "+r["Saved calls"]+" further calls."}`;
        case "Completed turns": return `Keep ${Math.min(n,4)} turns at 250 tokens each${n>4?" and a 150-token summary":""}. Net saving = ${fmt(r.Full-r.Compact)} tokens. Evicted counts the raw text removed before adding any summary.`;
        case "Generated tokens": return `Both routes spend 200 ms preparing and ${n*20} ms generating. Streaming exposes the first token after 220 ms. The visible wait drops by ${(n-1)*20} ms while completion time stays the same.`;
        case "Crash after step": return `The last checkpoint is 3 × floor(${n}/3) = ${r.Durable}. Recovery replays ${n} − ${r.Durable} = ${r.Replay} steps. Any external write in that interval must tolerate a replay.`;
        case "Acceptance threshold %": return `Keep scores ≥ ${n}. From the valid cases [95, 75, 50], ${r["True accepts"]} pass. From invalid cases [85, 20], ${r["False accepts"]} pass. Rejecting the 85 also loses the valid 75.`;
        case "Incoming jobs per second": return `Each replica serves 12 jobs/s. One falls behind by ${Math.max(0,n-12)} jobs/s and three by ${Math.max(0,n-36)} jobs/s. Multiply by 10 seconds to get the backlog. Exact saturation leaves no spare capacity for bursts.`;
        case "Expansion depth": return `Assume a tree with three new neighbours at every hop. Depth ${n} has 3^${n} = ${r.Frontier} frontier nodes. Adding all levels including the root gives ${r.Visited}. Shared neighbours in a real graph can shrink this total.`;
        case "Query angle °": return `Set the document directions 90° apart. The scores are 100 × cos(${n}°) and 100 × sin(${n}°). They tie at 45°. The factor 100 only changes the scale.`;
        case "Bits per weight": return `Seven billion weights × ${n} bits ÷ 8 = ${r["Packed GB"]} decimal GB. Real memory also includes scales, temporary activations and the key–value cache.`;
        case "Sequence length": return `A full attention matrix contains ${n}² entries. Causal attention permits 1 + … + ${n} = ${fmt(r.Causal)} pairs including the diagonal. Only ${n} keys are needed for the final query.`;
        case "Adapter rank": return `Two thin matrices contain 2 × 1,024 × ${n} = ${fmt(2048*n)} trainable weights. Divide by 1,048,576 to compare with the dense matrix. The frozen base still occupies memory.`;
        case "Probability of preferred answer %": return `Convert the percentage to p = ${n/100}. The two losses are −ln(p) and −ln(1 − p). The loss shrinks as more probability goes to the chosen target. This illustrates a binary loss, not a full preference trainer.`;
      }
    }
    return "";
  }

  function compare(u,n,baseline) {
    if(u.results){
      const a=u.results[baseline-1], b=u.results[n-1];
      const row=(l,r,k)=>`<tr class="${l!==r?"fn-changed":""}"><th>${k+1}</th><td>${E(l??"—")}</td><td>${E(r??"—")}</td></tr>`;
      return `<p>Compare the recorded runs. Highlighted lines differ by position.</p><table><thead><tr><th>Line</th><th>${E(u.choices[baseline-1])}</th><th>${E(u.choices[n-1])}</th></tr></thead><tbody>${Array.from({length:Math.max(a.length,b.length)},(_,k)=>row(a[k],b[k],k)).join("")}</tbody></table>`;
    }
    const a=u.run(baseline), b=u.run(n);
    let keys=[...new Set([...Object.keys(a),...Object.keys(b)])];
    return `<p>${E(u.param)} · ${baseline} compared with ${n}</p><table><thead><tr><th>Measure</th><th>Baseline</th><th>Current</th><th>Change</th></tr></thead><tbody>${keys.map(k=>{
      const d = b[k]-a[k];
      return `<tr><th>${E(k)}</th><td>${fmt(a[k])}</td><td>${fmt(b[k])}</td><td class="${d?"fn-delta":""}">${Number.isFinite(d)?(d>0?"+":"")+fmt(d):"—"}</td></tr>`
    }).join("")}</tbody></table>`;
  }
  function prediction(u,n,round){
    const max=u.max||3;
    let candidates=[...new Set([1,Math.ceil(max/2),max,n===max?1:n+1,Math.ceil(max/3),n])];
    let others=candidates.filter(v=>v!==n);
    const target=others[(round+u.i)%others.length]||n;
    if(u.results) {
      const lines=u.results[target-1], pos=lines.findIndex((l,j)=>u.results.some(a=>a[j]!=null&&a[j]!==l));
      const slot=pos<0?lines.length-1:pos;
      const options=[...new Set(u.results.map(a=>a[slot]).filter(v=>v!=null))];
      return {question:`For “${u.choices[target-1]}”, what does line ${slot+1} print?`,answer:lines[slot],
        options:options.length>1?options:[lines[slot],"No output on this line"],
        why:`<p>${E(u.flow.join(" → "))}</p><pre class="lxcode">${E(lines.join("\n"))}</pre>`};
    }
    const result=u.run(target), samples=candidates.map(v=>u.run(v));
    let ranked=Object.keys(result).map(k=>({k,values:[...new Set(samples.map(s=>s[k]).filter(Number.isFinite).map(fmt))]})).sort((a,b)=>b.values.length-a.values.length);
    const pool=ranked.filter(x=>x.values.length>1);
    let {k,values}=pool[round%pool.length]||ranked[0];
    const answer=fmt(result[k]);
    let options=[answer,...values.filter(x=>x!==answer).slice(0,2)];
    if(options.length===1)options.push(fmt(result[k]===0?1:0));
    const reason=method(u,target);
    return {question:`If “${u.param}” is ${target}, what will “${k}” be?`,answer,options,
      why:snap(u,target)+`<p>${E(reason||u.lab||u.note)}</p><details><summary>Trace the function with n = ${target}</summary><pre class="lxcode">${E(u.run.toString())}</pre></details>`};
  }
  const action=(id,label,c="soft")=>`<button class="btn ${c}" data-guide="${id}">${E(label)}</button>`;
  function quiz() {
    let a=active, p=prediction(a.u,a.n,a.round);
    const ordered=[...p.options];
    for(let i=ordered.length-1;i>0;i--){let k=Math.floor(Math.random()*(i+1)); [ordered[i],ordered[k]]=[ordered[k],ordered[i]]}
    a.options=ordered;
    a.p=p;
    return `<div class="eyebrow">Predict a different run</div><h3>${E(p.question)}</h3><div class="actions">${ordered.map((v,k)=>action("guess"+k,v)).join("")}</div><div aria-live="polite" class="fn-response"></div>`;
  }
  function live() {
    const {u,n,id}=active;
    const baseline=clips.get(id)??(n===1?(u.max||3):1);
    const pinned=clips.has(id);
    const why=!u.results&&method(u,n);
    return `${why?`<div class="fn-case"><h3>Calculate this run</h3><p>${E(why)}</p></div>`:""}
    <div class="between"><h3>Compare runs</h3><div class="actions">${action("pin",pinned?"Replace baseline":"Pin current run","primary")}${pinned?action("clear","Unpin"):""}</div></div>
    ${u.results || why ? "" : `<details><summary>Trace the calculation for ${E(u.param)} = ${n}</summary><pre class="lxcode">${E("const model = " + u.run.toString() + ";\nmodel(" + n + ")")}</pre>${snap(u,n)}</details>`}
    <small>${pinned?"Pinned in this session. ":""}${u.results?"Pick another scenario above to compare its trace.":"Move the slider above to compare settings."}</small>
    ${u.results?`<details><summary>Show both outputs · ${baseline} and ${n}</summary>${compare(u,n,baseline)}</details>`:compare(u,n,baseline)}`;
  }
  function run(u,n) {
    const [idea,example,risk,url]=lessonNotes[u.g][u.i];
    active={u,n,id:u.g+"."+u.i,round:0};
    return `<section id="fn-lab" class="card fn-read"><div id="fn-live">${live()}</div>
      <div id="fn-predict">${quiz()}</div>
      <section><h3>How to interpret the result</h3><p>${E(u.lab&&u.note?u.note:idea)}</p></section>
      <details><summary>Worked example and pitfalls</summary><p>${E(example)}</p><p class="fn-risk">${E(risk)}</p><div class="actions">${link(url)}</div></details>
    </section>`;
  }
  function update(n) {
    if(!active||!document.getElementById("fn-live")||active.n===n)return;
    active.n=n; active.round=0;
    $("#fn-live").innerHTML=live();
    $("#fn-predict").innerHTML=quiz();
  }
  document.addEventListener("click",e=>{
    const el=e.target.closest("#fn-lab [data-guide]");
    if(!el||!active)return;
    const op=el.dataset.guide,a=active;
    if(op==="pin"||op==="clear"){
      if(op==="pin")clips.set(a.id,a.n);else clips.delete(a.id);
      $("#fn-live").innerHTML=live();
    }else if(op==="again"){
      a.round++;$("#fn-predict").innerHTML=quiz();
    }else if(op.startsWith("guess")){
      const good=a.options[Number(op.slice(5))]===a.p.answer;
      el.parentElement.querySelectorAll("button").forEach(b=>{b.disabled=true;if(b.textContent===a.p.answer)b.classList.add("primary")});
      $("#fn-predict .fn-response").innerHTML=`<h3>${good?"Correct":"The model gives"} · ${E(a.p.answer)}</h3>${a.p.why}${action("again","Try another setting")}`;
    }
  });
  return {model,read,run,update};
})();
