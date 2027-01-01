import React from "react";
import {createRoot} from "react-dom/client";
const Progress = React.createContext(null);
function reduce(done, {type, id}) {
  if (!["CSS","JS"].includes(id)) throw Error("unknown lesson");
  if (type !== "complete" && type !== "undo") throw Error("unknown action");
  if (done.has(id) === (type === "complete")) return done;
  const next = new Set(done);
  if (type === "complete") next.add(id);
  else next.delete(id);
  return next;
}
function Card({id}) {
  const {dispatch} = React.useContext(Progress);
  return <section>
    <h2>{id}</h2>
    <button onClick={() => dispatch({type:"complete",id})}>Complete {id}</button>
    <button onClick={() => dispatch({type:"undo",id})}>Undo {id}</button>
  </section>;
}
function Summary() {
  const {done} = React.useContext(Progress);
  return <p id="report" role="status">{done.size} complete</p>;
}
function App() {
  const [done, dispatch] = React.useReducer(reduce, new Set());
  return <Progress.Provider value={{done,dispatch}}>
    <main><h1>Progress</h1><Summary />
      <Card id="CSS" /><Card id="JS" />
    </main>
  </Progress.Provider>;
}
createRoot(document.getElementById("root")).render(<App />);
