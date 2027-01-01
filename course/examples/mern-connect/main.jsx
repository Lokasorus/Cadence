import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [id, choose] = React.useState(1);
  const [answer, setAnswer] = React.useState(null);
  React.useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch("/api/lessons/" + id,
          {signal:controller.signal});
        if (response.status === 404) return "No lesson";
        if (!response.ok) throw Error("request failed");
        const row = await response.json();
        if (row.id !== id || typeof row.title !== "string")
          throw Error("contract changed");
        return row.id + " " + row.title;
      } catch { return "Unable to load"; }
    }
    read().then(text => {
      if (!controller.signal.aborted) setAnswer({id,text});
    });
    return () => controller.abort();
  },[id]);
  return <main>
    <h1>Study sequence</h1>
    {answer?.id === id ? <p id="report" role="status">{answer.text}</p>
      : <p role="status">Loading</p>}
    <button onClick={() => choose(n => n + 1)}>Next</button>
    <button onClick={() => choose(1)}>Restart</button>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
