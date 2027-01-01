import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [title, setTitle] = React.useState("Grid");
  const [draft, setDraft] = React.useState("");
  const [editing, setEditing] = React.useState(false);
  const [error, setError] = React.useState("");
  const target = React.useRef(null);
  const requested = React.useRef(false);

  React.useEffect(() => {
    if (requested.current) target.current?.focus();
    requested.current = false;
  }, [editing]);

  function edit() {
    setDraft(title);
    requested.current = true;
    setEditing(true);
  }
  function save(event) {
    event.preventDefault();
    if (!draft.trim()) {
      setError("Title required");
      target.current?.focus();
      return;
    }
    setTitle(draft.trim());
    setError("");
    requested.current = true;
    setEditing(false);
  }
  return <main>
    <h1>Rename a lesson</h1>
    {editing ? <form onSubmit={save}>
      <label>Title
        <input ref={target} value={draft} aria-describedby="report"
          aria-invalid={!!error} onChange={e => setDraft(e.target.value)} />
      </label>
      <button>Save</button>
    </form> : <button ref={target} onClick={edit}>Edit</button>}
    <p role="status" id="report">{error || title}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
