import React from "react";
import {createRoot} from "react-dom/client";
async function read(speed) {
  const r = await fetch("/api/tasks" + (speed ? "?slow=1" : ""));
  if (!r.ok) throw Error("read");
  const data = await r.json();
  const id = r.headers.get("x-request-id");
  if (!id || id !== data.id || data.count !== 2) throw Error("mismatch");
  return data;
}
function App() {
  const [text, setText] = React.useState("Ready");
  async function load() {
    setText("Checking");
    try {
      const [a,b] = await Promise.all([read(true),read(false)]);
      if (a.id === b.id) throw Error("duplicate trace");
      setText(a.count + " tasks, correlation verified");
    } catch { setText("Correlation failed"); }
  }
  return <main>
    <h1>Request trace</h1>
    <button onClick={load} disabled={text === "Checking"}>Load tasks</button>
    <p id="report" role="status">{text}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
