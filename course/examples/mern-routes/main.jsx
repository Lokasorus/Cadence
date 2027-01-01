import React from "react";
import {createRoot} from "react-dom/client";
import {HashRouter, Routes, Route, Link, Outlet, useParams} from "react-router";

const tasks = new Map([["7","Grid"]]);
function Shell() {
  return <main>
    <h1>Planner</h1>
    <label>Scratch <input /></label>
    <nav>
      <Link to="/">Home</Link>{" "}
      <Link to="/tasks/7">Task 7</Link>{" "}
      <Link to="/tasks/99">Missing task</Link>
    </nav>
    <Outlet />
  </main>;
}
function Status({text}) {
  return <p role="status" id="report">{text}</p>;
}
function Detail() {
  const {id} = useParams();
  return <Status text={tasks.get(id) ?? "No such task"} />;
}
function App() {
  return <HashRouter>
    <Routes>
      <Route path="/" element={<Shell />}>
        <Route index element={<Status text="Select a task" />} />
        <Route path="tasks/:id" element={<Detail />} />
        <Route path="*" element={<Status text="Unknown page" />} />
      </Route>
    </Routes>
  </HashRouter>;
}
createRoot(document.getElementById("root")).render(<App />);
