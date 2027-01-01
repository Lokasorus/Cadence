import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [text, show] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const pending = React.useRef(null);
  async function run(order) {
    setBusy(true);
    try {
      if (order) {
        pending.current ??= crypto.randomUUID();
        const r = await fetch("/api/orders",{method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({id:pending.current})});
        if (r.status === 409) {
          pending.current = null;
          return show("Insufficient stock");
        }
        if (!r.ok) throw Error("uncertain");
        pending.current = null;
      }
      const r = await fetch("/api/summary",{cache:"no-store"});
      if (!r.ok) throw Error("summary");
      const data = await r.json();
      show(data.left + " left, " + data.count +
        (data.count === 1 ? " order" : " orders"));
    } catch { show(pending.current ? "Retry same order" : "Refresh summary"); }
    finally { setBusy(false); }
  }
  React.useEffect(() => { run(false); },[]);
  return <main>
    <h1>Revision guides</h1>
    <p role="status" id="report">{text}</p>
    <button disabled={busy} onClick={() => run(true)}>
      {pending.current ? "Retry order" : "Order two"}
    </button>
    <button disabled={busy} onClick={() => run(false)}>Refresh</button>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
