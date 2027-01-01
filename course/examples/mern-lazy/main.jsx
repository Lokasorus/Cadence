import React from "react";
import {createRoot} from "react-dom/client";
const Panel = React.lazy(() => import("./Panel.jsx"));

function App() {
  const [open, setOpen] = React.useState(false);
  return <main>
    <h1>Revision</h1>
    <button aria-expanded={open} onClick={() => setOpen(v => !v)}>
      {open ? "Hide chart" : "Show chart"}
    </button>
    {open ? <React.Suspense fallback={<p role="status">Loading chart</p>}>
      <Panel reviews={[true,false,true,true,false]} />
    </React.Suspense> : <p id="report">Chart closed</p>}
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
