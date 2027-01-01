import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [state, update] = React.useState({phase:"loading"});
  async function load(tag) {
    update({phase:"loading"});
    try {
      const r = await fetch("/api/inbox/7",tag ?
        {method:"PUT",headers:{"If-Match":tag}} : {cache:"no-store"});
      if (r.status === 412) return update({phase:"conflict"});
      if (!r.ok) throw Error("request failed");
      const data = await r.json();
      const version = r.headers.get("ETag");
      if (!version || typeof data.claimed !== "boolean") throw Error("shape");
      update({phase:"ready",data,version});
    } catch { update({phase:"unknown"}); }
  }
  React.useEffect(() => { load(); },[]);
  if (state.phase === "loading") return <p>Loading</p>;
  const ready = state.phase === "ready";
  const text = ready ? state.data.title + (state.data.claimed ? " claimed" : " open")
    : state.phase === "conflict" ? "Changed elsewhere" : "Check current state";
  return <main>
    <h1>Workshop inbox</h1>
    <p id="report" role="status">{text}</p>
    {ready && !state.data.claimed &&
      <button onClick={() => load(state.version)}>Claim</button>}
    <button onClick={() => load()}>Refresh</button>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
