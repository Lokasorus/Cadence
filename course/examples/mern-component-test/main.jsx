import React from "react";
import {createRoot} from "react-dom/client";
function Review({title}) {
  const [done, mark] = React.useState(false);
  return <section>
    <h2>{title}</h2>
    <button onClick={() => mark(v => !v)}>
      {done ? "Undo " : "Complete "}{title}
    </button>
    <p role="status" id="report">{done ? 1 : 0} of 1 complete</p>
  </section>;
}
function App() {
  return <main><h1>Review</h1><Review title="Grid" /></main>;
}
createRoot(document.getElementById("root")).render(<App />);
