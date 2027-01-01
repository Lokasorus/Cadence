import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [score, setScore] = React.useState(0);
  function replace() {
    setScore(score + 1);
    setScore(score + 1);
  }
  function increment() {
    setScore(n => n + 1);
    setScore(n => n + 1);
  }
  function resetAndAdd() {
    setScore(0);
    setScore(n => n + 1);
  }
  return <main>
    <h1>Review bonus</h1>
    <button onClick={replace}>Replace twice</button>
    <button onClick={increment}>Increment twice</button>
    <button onClick={resetAndAdd}>Reset then add</button>
    <p id="report" role="status">
      {score} {score === 1 ? "point" : "points"}
    </p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
