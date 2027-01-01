import React from "react";
import {createRoot} from "react-dom/client";
import {Draft,Created} from "./schema.js";
function App() {
  const [title, setTitle] = React.useState("");
  const [result, report] = React.useState("Ready");
  const [busy, setBusy] = React.useState(false);
  async function save(e) {
    e.preventDefault();
    const draft = Draft.safeParse({title});
    if (!draft.success) return report("Invalid title");
    setBusy(true);
    try {
      const response = await fetch("/api/tasks",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(draft.data)
      });
      if (response.status !== 201) throw Error("not created");
      const task = Created.parse(await response.json());
      report("Saved " + task.title);
      setTitle("");
    } catch { report("Could not confirm save"); }
    finally { setBusy(false); }
  }
  return <main>
    <h1>Shared contract</h1>
    <form onSubmit={save}>
      <label>Title <input value={title} disabled={busy}
        onChange={e => setTitle(e.target.value)} /></label>
      <button disabled={busy}>Add</button>
    </form>
    <p role="status" id="report">{result}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
