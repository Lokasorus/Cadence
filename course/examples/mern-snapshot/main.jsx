import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [count, setCount] = React.useState(0);
  const [recorded, setRecorded] = React.useState(null);

  function record() {
    setCount(count + 1);
    setRecorded(count);
  }
  return <main>
    <h1>Completed reviews</h1>
    <button onClick={record}>Record</button>
    <p role="status" id="report">
      Count {count}, recorded {recorded ?? "none"}
    </p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
