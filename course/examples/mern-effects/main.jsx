import React from "react";
import {createRoot} from "react-dom/client";
const feed = new EventTarget();
function App() {
  const [channel, choose] = React.useState("CSS");
  const [counts, setCounts] = React.useState({CSS:0, JS:0});

  React.useEffect(() => {
    function receive() {
      setCounts(old => ({...old, [channel]:old[channel] + 1}));
    }
    feed.addEventListener(channel, receive);
    return () => feed.removeEventListener(channel, receive);
  }, [channel]);

  return <main>
    <h1>Course notices</h1>
    <button onClick={() => choose(channel === "CSS" ? "JS" : "CSS")}>
      Switch
    </button>
    {["CSS","JS"].map(name =>
      <button key={name} onClick={() => feed.dispatchEvent(new Event(name))}>
        Send {name}
      </button>
    )}
    <p id="report" role="status">{channel} {counts[channel]}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
