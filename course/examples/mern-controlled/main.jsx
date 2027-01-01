import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [draft, setDraft] = React.useState("");
  const [tasks, setTasks] = React.useState([]);
  const [status, setStatus] = React.useState("Ready");
  function submit(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return setStatus("Enter a title");
    const key = title.toLowerCase();
    if (tasks.some(t => t.toLowerCase() === key))
      return setStatus("Already listed");
    setTasks(previous => [...previous, title]);
    setStatus("Saved " + title);
    setDraft("");
  }
  return <main>
    <h1>New task</h1>
    <form onSubmit={submit}>
      <label>Task title
        <input value={draft} aria-describedby="report"
          onChange={event => setDraft(event.target.value)} />
      </label>
      <button type="submit">Add</button>
    </form>
    <p id="report" role="status">{status}</p>
    <ul>{tasks.map(t => <li key={t}>{t}</li>)}</ul>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
