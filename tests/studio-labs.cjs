const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=f=>fs.readFileSync(path.join(__dirname,"../app/src/main/assets",f+".js"),"utf8");
const {studioLabs:r,interviewActions:q}=vm.runInNewContext(source('studio-labs')+'\n'+source('interview-actions')+'\n;({studioLabs,interviewActions})');
const cells={B2:1000,C2:400,D2:5,B3:1000,C3:440,D3:9};
for(const [formula,value] of [
  ['=C2/B2*100',40],['=ROUND(100*SUM(C2:C3)/SUM(B2:B3),2)',42],['=COUNT(B2:D3)',6],
  ['=100*(C3-C2)/B3',4],['=AVERAGE(C2:C3)',420],['=MAX(B2:D3)-MIN(B2:D3)',995],
  ['=B2/(B3-B2)',null],['=X1+1',null],['=1+3*5',16],['=1+alert()',null],['=SUM(B3:B2)',null],['1',null]
])assert.equal(r.calculate(formula,cells),value,formula);
assert.equal(r.capacity({}).gb,undefined);
const numbers={requests:"86400",peak:"5",writePct:"20",bytes:"100",days:"2",copies:"3"};
assert.equal(r.capacity(numbers).writes,1);
for(const wrong of [{peak:".1"},{copies:"1.5"},{writePct:"101"},{requests:"-4"}])assert.ok(r.capacity({...numbers,...wrong}).error);
const t={id:"code",lang:"JS",run:"Sample failed",runEventId:"r"};
const input={...q.frame(t,{items:[t,{}],mode:"Practice"}),turnId:"a",turns:[{eventId:"e",question:"What is your approach?"}]};
const action={action:"clarify",eventIds:["e"],turnId:"a",objectiveId:"code",text:"What happens for an empty list?"};
for (const a of input.allowedActions){
 const message={...action,action:a};
 if(a==="open_task")message.taskId="code";
 if(a==="probe_result")message.eventIds=["e","r"];
 if(["wait","transition"].includes(a))message.text="Take a moment.";
 assert.equal(q.validate(input,message).action,a);
}
for (const change of [{turnId:"b"},{objectiveId:"x"},{taskId:"x"},{action:"run"},{action:"probe_result"},{eventIds:["x"]},{eventIds:[]},{text:"What is YOUR approach ?"},{text:"What? Why?"},{action:"finish"},{text:"No question"}])assert.throws(()=>q.validate(input,{...action,...change}),JSON.stringify(change));
const sim=q.frame(t,{items:[t],mode:"Simulation"});
assert.ok(!sim.allowedActions.includes("offer_hint")&&sim.allowedActions.includes("finish"));
assert.equal(q.validate({...input,...sim},{...action,action:"finish",text:"That completes our round."}).action,"finish");
console.log("Formula, capacity and all eight interview actions passed, including invalid and stale replies.");
