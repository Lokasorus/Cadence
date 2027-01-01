import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [message, show] = React.useState("No export");
  const [busy, setBusy] = React.useState(false);
  const active = React.useRef(null);
  React.useEffect(() => () => active.current?.abort(),[]);
  async function submit() {
    const c = new AbortController();
    active.current = c;
    setBusy(true);
    show("Queued");
    try {
      const r = await fetch("/api/export",{method:"POST",signal:c.signal});
      const path = r.headers.get("Location");
      if (!r.ok || path !== "/api/jobs/demo") throw Error("submission");
      for (let n = 0; n < 30; n++) {
        const result = await fetch(path,{signal:c.signal,cache:"no-store"});
        if (!result.ok) throw Error("status");
        const job = await result.json();
        if (job.state === "ready")
          return show("Ready after " + job.attempts + " attempts");
        if (job.state === "failed") return show("Export failed");
        await new Promise(resolve => setTimeout(resolve,100));
      }
      show("Check again later");
    } catch { if (!c.signal.aborted) show("Unable to check"); }
    finally { if (!c.signal.aborted) setBusy(false); }
  }
  return <main>
    <h1>Weekly export</h1>
    <button onClick={submit} disabled={busy}>Queue export</button>
    <p id="report" role="status">{message}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
