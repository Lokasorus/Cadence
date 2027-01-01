import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [rows, setRows] = React.useState(null);
  const [error, fail] = React.useState(false);
  const [q, setQ] = React.useState("");
  const field = React.useRef(null);
  React.useEffect(() => {
    const c = new AbortController();
    fetch("/api/lessons",{signal:c.signal}).then(r => {
      if (!r.ok) throw Error("load");
      return r.json();
    }).then(setRows).catch(() => { if (!c.signal.aborted) fail(true); });
    return () => c.abort();
  },[]);
  if (error) return <p id="report">Load failed</p>;
  if (!rows) return <p>Loading</p>;
  const hits = rows.filter(t => t.toLowerCase().includes(q.toLowerCase().trim()));
  return <main>
    <h1>Catalogue</h1>
    <label>Find <input ref={field} value={q} onChange={e => setQ(e.target.value)} /></label>
    <button onClick={() => {setQ(""); field.current.focus();}}>Clear</button>
    <p role="status" id="report">{hits.length ?
      hits.length + (hits.length === 1 ? " lesson" : " lessons") : "No matches"}</p>
    <ul>{hits.map(t => <li key={t}>{t}</li>)}</ul>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
