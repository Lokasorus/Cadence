import React from "react";
import {createRoot} from "react-dom/client";
function useQuota(limit) {
  if (!Number.isSafeInteger(limit) || limit < 0)
    throw Error("invalid limit");
  const [count, setCount] = React.useState(0);
  return {
    count,
    full:count >= limit,
    add:() => setCount(n => Math.min(n + 1, limit)),
    clear:() => setCount(0)
  };
}

function Controls({name, quota}) {
  return <fieldset>
    <legend>{name}</legend>
    <button disabled={quota.full} onClick={quota.add}>Add {name}</button>
    <button onClick={quota.clear}>Clear {name}</button>
  </fieldset>;
}

function App() {
  const css = useQuota(2);
  const js = useQuota(1);
  return <main>
    <h1>Plan reviews</h1>
    <Controls name="CSS" quota={css} />
    <Controls name="JS" quota={js} />
    <p role="status" id="report">CSS {css.count}, JS {js.count}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
