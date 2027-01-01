import React from "react";
import {createRoot} from "react-dom/client";
const tasks = [
  {id:1, title:"CSS", done:false},
  {id:2, title:"JS", done:true},
  {id:3, title:"SQL", done:false}
];
function Controls({query, onQuery, open, onOpen}) {
  return <fieldset>
    <legend>Filters</legend>
    <label>Find
      <input value={query} onChange={e => onQuery(e.target.value)} />
    </label>
    <label>
      <input type="checkbox" checked={open}
        onChange={e => onOpen(e.target.checked)} />
      Open only
    </label>
  </fieldset>;
}

function App() {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const term = query.trim().toLowerCase();
  const visible = tasks.filter(t => (!open || !t.done) &&
    t.title.toLowerCase().includes(term));
  return <main>
    <h1>Tasks</h1>
    <Controls query={query} onQuery={setQuery}
      open={open} onOpen={setOpen} />
    <p role="status" id="report">{visible.length} of {tasks.length}</p>
    {visible.length ? <ul>{visible.map(t =>
      <li key={t.id}>{t.title}</li>
    )}</ul> : <p>Try clearing a filter.</p>}
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
