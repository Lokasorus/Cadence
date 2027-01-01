import React from "react";
import {createRoot} from "react-dom/client";
function Timer() {
  const [banked, setBanked] = React.useState(0);
  const [start, setStart] = React.useState(null);
  const [sample, setSample] = React.useState(0);

  React.useEffect(() => {
    if (start === null) return;
    const handle = setInterval(() => setSample(performance.now()), 200);
    return () => clearInterval(handle);
  }, [start]);

  function toggle() {
    const now = performance.now();
    if (start === null) {
      setSample(now);
      setStart(now);
    } else {
      setBanked(old => old + (now - start));
      setStart(null);
    }
  }
  function reset() {
    setStart(null);
    setBanked(0);
    setSample(0);
  }
  const ms = banked + (start === null ? 0 : sample - start);
  const seconds = Math.floor(ms / 1000);
  return <section>
    <h2>Current session</h2>
    <p id="report" role="timer">{seconds} {seconds === 1 ? "second" : "seconds"}</p>
    <button onClick={toggle}>{start === null ? "Start" : "Pause"}</button>
    <button onClick={reset}>Reset</button>
  </section>;
}

function App() {
  const [visible, show] = React.useState(true);
  return <main>
    <h1>Study timer</h1>
    <button onClick={() => show(v => !v)}>{visible ? "Hide" : "Show"}</button>
    {visible && <Timer />}
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
