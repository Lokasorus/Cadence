import React from "react";
import {createRoot} from "react-dom/client";
import {BrowserRouter, useSearchParams} from "react-router";

function Editor({initial, commit}) {
  const [draft, setDraft] = React.useState(initial);
  return <form onSubmit={e => {
    e.preventDefault();
    commit(draft.trim());
  }}>
    <label>Find
      <input value={draft} onChange={e => setDraft(e.target.value)} />
    </label>
    <button>Search</button>
  </form>;
}
function Search() {
  const [params, navigate] = useSearchParams();
  const q = params.get("q") ?? "";
  function commit(term) {
    const next = new URLSearchParams(params);
    if (term) next.set("q", term);
    else next.delete("q");
    next.delete("page");
    if (next.toString() !== params.toString()) navigate(next);
  }
  return <main>
    <h1>Find lessons</h1>
    <Editor key={q} initial={q} commit={commit} />
    <p id="report" role="status">{q || "All lessons"}</p>
  </main>;
}
function App() {
  return <BrowserRouter><Search /></BrowserRouter>;
}
createRoot(document.getElementById("root")).render(<App />);
