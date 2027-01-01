import React from "react";
import {createRoot} from "react-dom/client";
function App() {
  const [draft, setDraft] = React.useState({title:"", minutes:""});
  const [errors, setErrors] = React.useState({});
  const [message, setMessage] = React.useState("Ready");
  const form = React.useRef(null);
  React.useEffect(() => {
    form.current.querySelector('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function submit(event) {
    event.preventDefault();
    const next = {};
    const title = draft.title.trim();
    const n = Number(draft.minutes);
    if (!title) next.title = "Enter a lesson title.";
    if (!/^\d+$/.test(draft.minutes) || n < 1 || n > 120)
      next.minutes = "Use a whole number from 1 to 120.";
    setErrors(next);
    const count = Object.keys(next).length;
    setMessage(count ? count + (count === 1 ? " field needs" : " fields need") +
      " attention" : title + " for " + n + (n === 1 ? " minute" : " minutes"));
  }
  return <main>
    <h1>Schedule study</h1>
    <form ref={form} onSubmit={submit} noValidate>
      {["title","minutes"].map(name => <div key={name}>
        <label htmlFor={name}>{name === "title" ? "Title" : "Minutes"}</label>
        <input id={name} value={draft[name]}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? name + "-error" : undefined}
          onChange={e => setDraft({...draft,[name]:e.target.value})} />
        {errors[name] && <p id={name + "-error"} role="alert">
          {errors[name]}
        </p>}
      </div>)}
      <button>Schedule</button>
    </form>
    <p role="status" id="report">{message}</p>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
