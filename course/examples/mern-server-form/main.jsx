import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [draft, change] = React.useState("");
  const [result, setResult] = React.useState({text:"Ready"});
  const [busy, wait] = React.useState(false);
  const field = React.useRef(null);
  React.useEffect(() => {
    if (!busy && result.field) field.current.focus();
  },[result,busy]);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    try {
      const r = await fetch("/api/tasks",{method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({title:draft})});
      const data = await r.json();
      if (r.status === 201 && typeof data.title === "string") {
        change("");
        setResult({text:"Saved " + data.title});
      } else if (data.field === "title" &&
          (r.status === 409 && data.code === "taken" ||
           r.status === 422 && data.code === "invalid")) {
        setResult({field:true,text:data.code === "taken" ?
          "Title already used" : "Enter 1 to 60 characters"});
      } else throw Error("unexpected response");
    } catch { setResult({text:"Could not confirm creation"}); }
    finally { wait(false); }
  }
  return <main>
    <h1>Create a task</h1>
    <form onSubmit={submit}>
      <label>Title <input ref={field} value={draft} disabled={busy}
        aria-invalid={!!result.field} aria-describedby="report"
        onChange={e => change(e.target.value)} /></label>
      <button disabled={busy}>Create</button>
    </form>
    <p id="report" role="status">{result.text}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
