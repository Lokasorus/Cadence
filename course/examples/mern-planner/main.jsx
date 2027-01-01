import React from "react";
import {createRoot} from "react-dom/client";
async function send(path,method="GET",input,proof) {
  const headers = {};
  if (proof) headers["x-csrf-token"] = proof;
  if (input) headers["Content-Type"] = "application/json";
  const r = await fetch("/api" + path,{
    method, headers, cache:"no-store", body:input ? JSON.stringify(input) : undefined
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Request failed");
  return data;
}
function Login({session, reload}) {
  const [name, select] = React.useState("Mira");
  const [password, change] = React.useState("");
  const [notice, show] = React.useState("Sign in to your workspace");
  const [busy, wait] = React.useState(false);
  async function login(e) {
    e.preventDefault();
    wait(true);
    try {
      await send("/login","POST",{name,password},session.proof);
      await reload();
    } catch (error) { show(error.message); change(""); }
    finally { wait(false); }
  }
  return <form onSubmit={login}>
    <p>Demo accounts use local-study-demo</p>
    <label>Learner <select value={name} onChange={e => select(e.target.value)}>
      <option>Mira</option><option>Leon</option>
    </select></label>
    <label>Passphrase <input type="password" value={password}
      onChange={e => change(e.target.value)} required /></label>
    <button disabled={busy}>Sign in</button>
    <p id="report" role="status">{notice}</p>
  </form>;
}
function Workspace({session,reload}) {
  const blank = {title:"",note:""};
  const [draft, edit] = React.useState(blank);
  const [filter, setFilter] = React.useState({q:"",order:"title",page:1});
  const [version, refresh] = React.useReducer(n => n + 1,0);
  const [list, display] = React.useState(null);
  const [notice, show] = React.useState("");
  const [busy, wait] = React.useState(false);
  const url = "/tasks?" + new URLSearchParams(filter);
  React.useEffect(() => {
    let current = true;
    display(null);
    send(url).then(data => {
      if (current) display({...data,url});
    }).catch(e => { if (current) display({url,error:e.message}); });
    return () => { current = false; };
  },[url,version]);
  async function save(e) {
    e.preventDefault();
    if (!draft.title.trim()) return show("Enter a title");
    wait(true);
    try {
      const {id,title,note,revision} = draft;
      const saved = await send(id ? "/tasks/" + id : "/tasks",
        id ? "PUT" : "POST",{title,note,revision},session.proof);
      edit(blank);
      show("Saved " + saved.title);
      setFilter(old => ({...old,page:1,q:""}));
      refresh();
    } catch (error) { show(error.message); }
    finally { wait(false); }
  }
  async function logout() {
    wait(true);
    try { await send("/logout","POST",{},session.proof); await reload(); }
    catch (error) { show(error.message); }
    finally { wait(false); }
  }
  return <section>
    <h2>{session.name} workspace</h2>
    <button onClick={logout} disabled={busy}>Sign out</button>
    <form onSubmit={save}>
      <fieldset disabled={busy}>
        <legend>{draft.id ? "Edit task" : "New task"}</legend>
        <label>Title <input maxLength={60} value={draft.title}
          onChange={e => edit({...draft,title:e.target.value})} /></label>
        <label>Note <textarea maxLength={500} value={draft.note}
          onChange={e => edit({...draft,note:e.target.value})} /></label>
        <button>{draft.id ? "Save changes" : "Add task"}</button>
        {draft.id && <button type="button" onClick={() => {
          edit(blank); show("");
        }}>Cancel edit</button>}
      </fieldset>
    </form>
    <p id="report" role="status">{notice}</p>
    <label>Search <input type="search" value={filter.q} maxLength={60}
      onChange={e => setFilter({...filter,page:1,q:e.target.value})} /></label>
    <label>Sort <select value={filter.order}
      onChange={e => setFilter({...filter,page:1,order:e.target.value})}>
      <option value="title">Title</option><option value="new">Newest</option>
    </select></label>
    <button onClick={refresh}>Refresh</button>
    {!list || list.url !== url ? <p>Loading</p> :
      list.error ? <p role="alert">{list.error}</p> : <>
        {!list.rows.length && <p>No matching tasks</p>}
        <ul>{list.rows.map(row => <li key={row.id}>
          <strong>{row.title}</strong> <span>{row.note}</span>{" "}
          <button disabled={busy} onClick={() => {edit(row); show("");}}>
            Edit {row.title}
          </button>
        </li>)}</ul>
        <button disabled={filter.page === 1}
          onClick={() => setFilter({...filter,page:filter.page - 1})}>Previous</button>
        <span>Page {filter.page}</span>
        <button disabled={!list.more}
          onClick={() => setFilter({...filter,page:filter.page + 1})}>Next</button>
      </>}
  </section>;
}
function App() {
  const [session, setSession] = React.useState(null);
  async function load() {
    setSession(null);
    try { setSession(await send("/session")); }
    catch { setSession({error:true}); }
  }
  React.useEffect(() => { load(); },[]);
  return <main>
    <style>{`main{max-width:42rem;margin:auto;font:1rem/1.6 system-ui}
      input,textarea,select,button{font:inherit;max-width:100%;box-sizing:border-box}
      button{padding:.4rem;margin:.25rem}label{display:block;margin:.6rem 0}
      textarea{display:block;width:100%}li{overflow-wrap:anywhere;margin:.5rem 0}
      fieldset{min-width:0}#report{min-height:1.6rem}`}</style>
    <h1>Study planner</h1>
    {!session ? <p>Checking session</p> :
      session.error ? <button onClick={load}>Retry session</button> :
      session.name ? <Workspace session={session} reload={load} /> :
        <Login session={session} reload={load} />}
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
