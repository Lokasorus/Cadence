import React from "react";
import {createRoot} from "react-dom/client";
function Lesson({title, onChoose}) {
  const name = title.trim();
  const display = name || "Untitled";
  return <article>
    <h2>{display}</h2>
    <button disabled={!name} onClick={() => onChoose(name)}>
      Open {display}
    </button>
  </article>;
}

function App() {
  const [chosen, setChosen] = React.useState("");
  return <main>
    <h1>Study planner</h1>
    <Lesson title=" Grid " onChoose={setChosen} />
    <Lesson title="  " onChoose={setChosen} />
    <p role="status" id="report">
      {chosen ? "Selected " + chosen : "Choose a lesson"}
    </p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
