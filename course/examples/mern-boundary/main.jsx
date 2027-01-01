import React from "react";
import {createRoot} from "react-dom/client";
class Boundary extends React.Component {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <section>
      <p id="report" role="alert">Details unavailable</p>
      <button onClick={this.props.retry}>Retry</button>
    </section>;
  }
}
function Details({row}) {
  if (typeof row.title !== "string") throw Error("bad title");
  return <p id="report" role="status">{row.title}</p>;
}
function App() {
  const [phase, setPhase] = React.useState("ready");
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    if (phase !== "loading") return;
    const id = setTimeout(() => setPhase("broken"), 150);
    return () => clearTimeout(id);
  }, [phase]);
  function retry() {
    setPhase("ready");
    setAttempt(n => n + 1);
  }
  return <main>
    <h1>Study workspace</h1>
    <label>Note <input /></label>
    <button disabled={phase !== "ready"}
      onClick={() => setPhase("loading")}>Load broken</button>
    <Boundary key={attempt} retry={retry}>
      {phase === "loading" ? <p id="report">Loading</p> :
        <Details row={{title:phase === "broken" ? null : "Grid"}} />}
    </Boundary>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
