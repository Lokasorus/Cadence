// Exercise connector boundaries with invented messages and an in-memory editor.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const path=require("node:path");
const sent=[], commands={}, saved=new Map(), secrets=new Map();
const context={subscriptions:[],workspaceState:{get:(k,d)=>saved.get(k)??d,update:(k,v)=>saved.set(k,v)},
  secrets:{store:(k,v)=>secrets.set(k,v),get:k=>secrets.get(k),delete:k=>secrets.delete(k)}};
const root={name:"sandbox",uri:{scheme:"file",fsPath:path.resolve("demo")}};
const uri=name=>({scheme:"file",fsPath:path.resolve(root.uri.fsPath,name)});
const inputs=["a".repeat(64),"Test one | Test two","Finished view","Implement toolbar"];
const editor={
  workspace:{isTrusted:true,workspaceFolders:[root],onDidSaveTextDocument(){}},
  window:{tabGroups:{all:[{tabs:["index.js","../outside.js",".env"].map(f=>({input:{uri:uri(f)}}))}],onDidChangeTabs(){}},
    showWarningMessage:()=>"Connect",showInputBox:()=>inputs.shift(),showInformationMessage(){}},
  commands:{registerCommand:(k,f)=>commands[k]=f},
  extensions:{getExtension:()=>({activate:()=>({getAPI:()=>({getRepository:()=>({
      status(){},state:{HEAD:{name:"topic"},workingTreeChanges:[{uri:uri("src/clock.js")},{uri:uri("secret.key")}]}
  })})})})}
};
const mock={module:{exports:{}},require:k=>k==="vscode"?editor:require(k),setTimeout,clearTimeout,AbortSignal,
 fetch:(url,o)=>{sent.push(JSON.parse(o.body));return {ok:true,json:()=>({ok:true})}}};
async function run(){
  vm.runInNewContext(fs.readFileSync("connectors/vscode/extension.js","utf8"),mock);
  mock.module.exports.activate(context);
  await commands["cadence.connect"]();
  await commands["cadence.finish"]();
  assert.deepEqual(sent[1],{project:"sandbox",branch:"topic",files:["src/clock.js"],tabs:["index.js"],tasks:["Test one","Test two"],notes:"Finished view",next:"Implement toolbar"});
  await commands["cadence.disconnect"]();
  assert.equal(secrets.size,0);
  const apps={
    PropertiesService:{getScriptProperties:()=>({getProperty:()=>"test"})},
    Gmail:{Users:{Messages:{list:()=>({messages:[{id:"a"}]}),get:()=>({threadId:"b",internalDate:"10",payload:{headers:[{name:"Subject",value:"Read"}],body:"not exported"}})}}},
    Calendar:{Events:{list:()=>({items:["Interview","Lunch"].map(summary=>({summary,start:{dateTime:"2027-01-02T00:00:00Z"}}))})}},
    UrlFetchApp:{fetch:(url,o)=>{sent.push(JSON.parse(o.payload));return {getResponseCode:()=>200,getContentText:()=>'{"ok":true}'}}}
  };
  vm.runInNewContext(fs.readFileSync("connectors/google/Code.gs","utf8")+"\ncadenceBrief()",apps);
  assert.deepEqual(sent[2],{emails:[{id:"b",title:"Read",at:10}],interviews:[{title:"Interview",at:Date.parse("2027-01-02T00:00:00Z")}]});
  console.log("Synthetic editor and Google connector checks passed.");
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>context.subscriptions.forEach(x=>x?.dispose?.()));
