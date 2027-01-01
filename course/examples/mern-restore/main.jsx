import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [state, show] = React.useState({phase:"checking"});
  async function load() {
    try {
      const r = await fetch("/api/session",{cache:"no-store"});
      if (!r.ok) throw Error("profile");
      const {user,proof} = await r.json();
      if (typeof proof !== "string" || !(user === null || user === "A"))
        throw Error("profile shape");
      show({phase:"ready",user,proof});
    } catch { show({phase:"unknown"}); }
  }
  React.useEffect(() => { load(); },[]);
  async function change() {
    show({phase:"checking"});
    try {
      const r = await fetch(state.user ? "/api/logout" : "/api/demo",
        {method:"POST",headers:{"x-csrf-token":state.proof}});
      if (!r.ok) throw Error("transition");
      await load();
    } catch { show({phase:"unknown"}); }
  }
  if (state.phase === "checking") return <p>Checking session</p>;
  if (state.phase === "unknown") return <button onClick={load}>Check again</button>;
  return <main>
    <h1>Workspace</h1>
    <p id="report" role="status">{state.user ? "Signed in as " + state.user : "Signed out"}</p>
    <button onClick={change}>{state.user ? "Sign out" : "Start demo"}</button>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
