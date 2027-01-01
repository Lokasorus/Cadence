import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [seat, setSeat] = React.useState(null);
  const [busy, wait] = React.useState(false);
  const [error, fail] = React.useState(false);
  async function check(reserve) {
    wait(true);
    try {
      const r = await fetch("/api/seat",reserve ?
        {method:"POST",headers:{"x-csrf-token":seat.proof}} : {cache:"no-store"});
      if (![200,201,409].includes(r.status)) throw Error("check again");
      setSeat(await r.json());
      fail(false);
    } catch { fail(true); }
    finally { wait(false); }
  }
  React.useEffect(() => { check(false); },[]);
  if (!seat && !error) return <p>Loading workshop</p>;
  const message = error ? "Check booking status" : seat.mine ? "Confirmed" :
    seat.remaining ? "1 seat available" : "No seat left";
  return <main>
    <h1>Databases workshop</h1>
    <p id="report" role="status">{message}</p>
    {!error && !seat.mine && seat.remaining > 0 &&
      <button disabled={busy} onClick={() => check(true)}>Reserve</button>}
    <button disabled={busy} onClick={() => check(false)}>Refresh</button>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
