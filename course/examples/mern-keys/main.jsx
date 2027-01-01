import React from "react";
import {createRoot} from "react-dom/client";
function Row({lesson}) {
  return <li>
    <label>Note for {lesson.title}
      <input defaultValue="" />
    </label>
  </li>;
}

function App() {
  const [lessons, setLessons] = React.useState([
    {id:7, title:"CSS"}, {id:9, title:"JS"}
  ]);
  return <main>
    <h1>Revision notes</h1>
    <button onClick={() => setLessons(old => [...old].reverse())}>
      Reverse
    </button>
    <ol>{lessons.map(lesson =>
      <Row key={lesson.id} lesson={lesson} />
    )}</ol>
    <p id="report" role="status">
      {lessons.map(row => row.title).join(" then ")}
    </p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
