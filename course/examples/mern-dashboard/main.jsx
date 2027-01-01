import React from "react";
import {createRoot} from "react-dom/client";
const lessons = [{id:7,title:"CSS"}, {id:9,title:"JS"}];

function progress(state, action) {
  const done = new Set(state.done);
  if (action.type === "undo") {
    if (state.last === null) return state;
    done.delete(state.last);
    return {done,last:null};
  }
  if (action.type !== "review" || !lessons.some(l => l.id === action.id))
    throw Error("invalid review");
  if (done.has(action.id)) return state;
  done.add(action.id);
  return {done,last:action.id};
}

function App() {
  const [state, dispatch] = React.useReducer(progress,
    {done:new Set(), last:null});
  const [query, setQuery] = React.useState("");
  const [due, setDue] = React.useState(false);
  const term = query.trim().toLowerCase();
  const visible = lessons.filter(l =>
    (!due || !state.done.has(l.id)) && l.title.toLowerCase().includes(term));
  const previous = lessons.find(l => l.id === state.last);
  return <main>
    <h1>Review today</h1>
    <label>Search <input value={query}
      onChange={e => setQuery(e.target.value)} /></label>
    <label><input type="checkbox" checked={due}
      onChange={e => setDue(e.target.checked)} />Due only</label>
    <button onClick={() => {setQuery(""); setDue(false);}}>
      Clear filters
    </button>
    <p id="report" role="status">
      {state.done.size} done, {visible.length} visible
    </p>
    {previous && <button onClick={() => dispatch({type:"undo"})}>
      Undo {previous.title}
    </button>}
    {!visible.length && <p>No matching lessons. Try clearing filters.</p>}
    <ul>{visible.map(l => <li key={l.id}>
      {state.done.has(l.id) ? l.title + " reviewed" :
        <button onClick={() => dispatch({type:"review", id:l.id})}>
          Review {l.title}
        </button>}
    </li>)}</ul>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
