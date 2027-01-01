const v = require("vscode");
const path = require("node:path");
let end = null;
function activate(ctx) {
  if (!v.workspace.isTrusted) return;
  const root = v.workspace.workspaceFolders?.[0];
  if (!root || root.uri.scheme !== "file") return;
  const key = "cadence:" + root.uri.fsPath;
  let idle, changed = false;
  const state = ctx.workspaceState;
  function file(uri) {
    if (!uri || uri.scheme !== "file") return "";
    const name = path.relative(root.uri.fsPath,uri.fsPath).split(path.sep).join("/");
    return !name || path.isAbsolute(name) || /(^|\/)(\.\.|\.git|\.env[^/]*|node_modules|secrets?)(\/|$)|\.(pem|key|p12|jks)$/i.test(name) ? "" : name.slice(0,200);
  }
  async function snapshot(interactive=false) {
    if (!state.get("linked") || (!interactive && !changed)) return;
    const token = await ctx.secrets.get(key);
    if (!token) return;
    const git = v.extensions.getExtension("vscode.git");
    const api = git && (await git.activate()).getAPI(1);
    const repo = api?.getRepository(root.uri);
    if (repo) await repo.status();
    const status = repo?.state;
    const files = [...new Set([...(status?.indexChanges||[]),...(status?.workingTreeChanges||[]),
      ...(status?.mergeChanges||[]),...(status?.untrackedChanges||[])].map(x=>file(x.uri)).filter(Boolean))].slice(0,40);
    const tabs = [...new Set(v.window.tabGroups.all.flatMap(g=>g.tabs.map(t=>file(t.input?.uri))).filter(Boolean))].slice(0,30);
    const doc = {project:root.name, branch:status?.HEAD?.name||"", files,tabs,
      tasks:state.get("tasks",[]), notes:state.get("notes",""),next:state.get("next","")};
    if (!state.get("linked")) return;
    const r = await fetch("https://cadence-study-labs.ceruleanray128.chatgpt.site/api/incoming",{
      method:"POST", headers:{"Content-Type":"application/json","X-Cadence-Key":token},
      body:JSON.stringify(doc),redirect:"error",signal:AbortSignal.timeout(10000)
    });
    if(!r.ok || !(await r.json()).ok) throw Error("Check your Cadence connection.");
    changed=false;
    if(interactive) v.window.showInformationMessage("Cadence session saved.");
  }
  const automatic = ()=>snapshot().catch(()=>v.window.showWarningMessage("Cadence session could not sync. Retry Finish session."));
  function touch(){
    if(!state.get("linked"))return;
    changed=true;
    clearTimeout(idle);
    idle=setTimeout(automatic,15*60*1000);
  }
  function command(name,fn){
    ctx.subscriptions.push(v.commands.registerCommand("cadence."+name,fn));
  }
  command("connect",async()=>{
    const ok=await v.window.showWarningMessage("Share "+root.name+" with Cadence? This sends the branch, changed paths, editor tabs inside this workspace, tasks and notes on finish, after 15 idle minutes and on close. No source contents are sent.",{modal:true},"Connect");
    if(ok!=="Connect")return;
    const token=await v.window.showInputBox({password:true,prompt:"Paste a VS Code key from Cadence Accounts"});
    if(!token)return;
    if(!/^[a-f0-9]{64}$/.test(token))throw Error("Check your connection key.");
    await ctx.secrets.store(key,token);
    await state.update("linked",true);
    touch();
    await snapshot(true);
  });
  command("finish",async()=>{
    if(!state.get("linked"))return v.window.showInformationMessage("Run Cadence: Connect workspace first.");
    for (const [k,prompt] of [["tasks","Pending tasks, separated by |"],["notes","Last development notes"],["next","Next steps"]]){
      const value=await v.window.showInputBox({prompt,value:k==="tasks"?state.get(k,[]).join(" | "):state.get(k,"")});
      if(value===undefined)return;
      await state.update(k,k==="tasks"?value.slice(0,1200).split("|").map(t=>t.trim()).filter(Boolean).slice(0,30):value.slice(0,1200));
    }
    await snapshot(true);
  });
  command("disconnect",async()=>{
    clearTimeout(idle);
    await state.update("linked",false);
    await ctx.secrets.delete(key);
    v.window.showInformationMessage("Disconnected. Revoke your VS Code key in Cadence to remove the remote snapshot.");
  });
  ctx.subscriptions.push(v.workspace.onDidSaveTextDocument(doc=>{if(file(doc.uri))touch()}),
    v.window.tabGroups.onDidChangeTabs(touch),{dispose:()=>clearTimeout(idle)});
  end=automatic;
}
module.exports={activate,deactivate:()=>end?.()};
