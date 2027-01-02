"use strict";
// Text interviews and their evaluator have separate response shapes. The model never executes work.
const interviewActions = (() => {
  const instruction = [
    "Select one next move for this mock interview. Use the last candidate answer and the supplied evidence. Do not score, give a solution or invent a run.",
    "Return JSON with exactly turnId, objectiveId, action, text, eventIds and, for open_task only, taskId.",
    "Use only allowedActions. Copy the identifiers. Include the latest answer eventId and only observed event IDs. probe_result also needs runEventId.",
    "ask changes a constraint for a strong answer. clarify probes a specific gap. probe_result asks for a diagnosis. open_task asks the learner to demonstrate a claim in this topic's workspace.",
    "offer_hint asks if a hint would help without giving one. For those five actions text is exactly one brief question ending in ?. Avoid repeating resolved questions.",
    "wait acknowledges a request to think, transition ends the topic, finish invites the learner to submit. For these actions text is one short statement. Do not mention tooling, scoring, reference answers or hidden tests.",
  ].join(" ");
  function frame(t,a) {
    const actions=["ask","clarify","wait"];
    const practical=!!(t.lang||t.design||t.chart||t.labCase);
    if(practical)actions.push("open_task");
    if(t.run&&!t.unavailable)actions.push("probe_result");
    if(a.mode==="Practice"&&!t.hint)actions.push("offer_hint");
    actions.push(a.items.indexOf(t)===a.items.length-1?"finish":"transition");
    return {objectiveId:t.id,allowedActions:actions,taskId:practical?t.id:undefined,
      runEventId:t.run&&!t.unavailable?t.runEventId:undefined,
      mode:a.mode,questionDepth:a.depth,hintUsed:!!t.hint};
  }
  const normalize=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  function validate(input,data) {
    const invalid=()=>{throw Error("Invalid interview action")};
    const last=input.turns.at(-1)?.eventId;
    const ids=new Set(input.turns.map(x=>x.eventId).filter(Boolean));
    if(input.runEventId)ids.add(input.runEventId);
    if(!last || data?.turnId!==input.turnId || data.objectiveId!==input.objectiveId ||
        !input.allowedActions.includes(data.action) ||
        Object.keys(data).some(k=>!["turnId","objectiveId","action","text","eventIds","taskId"].includes(k)) ||
        !Array.isArray(data.eventIds)||!data.eventIds.includes(last)||data.eventIds.length>ids.size||
        data.eventIds.some(x=>!ids.has(x))||new Set(data.eventIds).size!==data.eventIds.length||
        typeof data.text!=="string"||!data.text.trim()||data.text.length>380||
        (data.action==="open_task"?data.taskId!==input.taskId:Object.hasOwn(data,"taskId"))||
        (data.action==="probe_result"&&(!input.runEventId||!data.eventIds.includes(input.runEventId))))invalid();
    const text=data.text.trim(), question=!["wait","transition","finish"].includes(data.action);
    if((question?!/^[^?？]+[?？]$/.test(text):/[?？]/.test(text)) ||
        !normalize(text)||input.turns.some(x=>normalize(x.question)===normalize(text)))invalid();
    return {action:data.action,text,eventIds:data.eventIds,objectiveId:data.objectiveId,turnId:data.turnId};
  }
  function probe(t) {
    const notes=t.designNotes;
    if(!notes)return;
    if(notes.states){
      const {rows}=studioLabs.paths(notes.states);
      const pair=rows.find(([a,b,ev],i)=>rows.some(([c,d,f],j)=>i!==j&&a===c&&ev===f&&b!==d));
      if(pair)return "Your state model has two destinations for “"+pair[2].slice(0,50)+"” from “"+pair[0].slice(0,36)+"”. What guard selects the destination?";
    }
    const cap=studioLabs.capacity(notes);
    if(!cap.error)return "Your estimate implies "+Number(cap.peak.toPrecision(4))+" requests per second at peak. What breaks first if half of that traffic hits one key?";
    const hop=studioLabs.paths(notes.sequence||"").rows[0];
    if(hop)return "Suppose “"+hop[1].slice(0,36)+"” processes the request but its response never reaches “"+hop[0].slice(0,36)+"”. What happens on retry?";
    if(notes.contract)return "Which part of your interface contract lets a caller distinguish a retry from a new request?";
  }
  return {instruction,frame,validate,probe};
})();
