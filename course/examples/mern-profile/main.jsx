import React from "react";
import {createRoot} from "react-dom/client";
const rows = Array.from({length:10000}, (_,id) =>
  ({id, title:"Item " + id, normalized:"item " + id}));

function App() {
  const [text, setText] = React.useState("");
  const [dark, setDark] = React.useState(false);
  const [limit, setLimit] = React.useState(25);
  const term = text.trim().toLowerCase();
  const hits = React.useMemo(
    () => rows.filter(row => row.normalized.includes(term)), [term]);
  const visible = hits.slice(0,limit);
  return <main style={{background:dark ? "#222" : "#fff",
                       color:dark ? "#fff" : "#222"}}>
    <h1>Revision catalogue</h1>
    <button aria-pressed={dark} onClick={() => setDark(v => !v)}>
      Toggle contrast
    </button>
    <label>Find <input value={text} onChange={e => {
      setText(e.target.value);
      setLimit(25);
    }} /></label>
    <p id="report" role="status">
      {hits.length} matches, showing {visible.length}
    </p>
    <ol>{visible.map(row => <li key={row.id}>{row.title}</li>)}</ol>
    {visible.length < hits.length &&
      <button onClick={() => setLimit(n => n + 25)}>Show more</button>}
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
