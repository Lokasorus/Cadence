import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState({kind:"loading"});
  React.useEffect(() => {
    const c = new AbortController();
    async function run() {
      try {
        const r = await fetch("/api/tasks",{signal:c.signal});
        if (!r.ok) throw Error("unavailable");
        const rows = await r.json();
        if (!Array.isArray(rows) || !rows.every(t => typeof t === "string"))
          throw Error("invalid body");
        if (!c.signal.aborted) setState({kind:"ready",rows});
      } catch {
        if (!c.signal.aborted) setState({kind:"failed"});
      }
    }
    run();
    return () => c.abort();
  },[attempt]);
  function retry() {
    setState({kind:"loading"});
    setAttempt(n => n + 1);
  }
  if (state.kind === "loading") return <p role="status">Loading</p>;
  const failed = state.kind === "failed";
  const label = failed ? "Service unavailable" :
    state.rows.length ? state.rows.join(", ") : "No lessons";
  return <main>
    <h1>Assignments</h1>
    <p id="report" role="status">{label}</p>
    <button onClick={retry}>{failed ? "Retry" : "Reload"}</button>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
