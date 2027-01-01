import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [revision, setRevision] = React.useState(null);
  const [notice, setNotice] = React.useState("");
  React.useEffect(() => {
    const events = new EventSource("/api/events");
    events.onmessage = message => {
      try {
        const {revision:n} = JSON.parse(message.data);
        if (!Number.isSafeInteger(n) || n < 0) throw Error("revision");
        setRevision(old => Math.max(old ?? 0,n));
        setNotice("");
      } catch { setNotice("Unexpected event"); }
    };
    events.onerror = () => setNotice("Reconnecting");
    return () => events.close();
  },[]);
  async function publish() {
    try {
      const r = await fetch("/api/publish",{method:"POST"});
      if (!r.ok) throw Error("publish");
    } catch { setNotice("Check publication"); }
  }
  return <main>
    <h1>Live revisions</h1>
    {revision === null ? <p>Connecting</p> :
      <p id="report" role="status">Revision {revision}</p>}
    <button onClick={publish}>Publish</button>
    <p>{notice}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
