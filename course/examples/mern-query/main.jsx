import React from "react";
import {createRoot} from "react-dom/client";
import {QueryClient, QueryClientProvider, useQuery} from "@tanstack/react-query";

const client = new QueryClient();
const source = {CSS:["Grid"], JS:["Maps","Sets"]};
let loads = 0;
async function read(course) {
  loads++;
  if (!Object.hasOwn(source,course)) throw Error("missing course");
  return [...source[course]];
}
function Courses() {
  const [course, setCourse] = React.useState("CSS");
  const result = useQuery({
    queryKey:["tasks",course],
    queryFn:({queryKey}) => read(queryKey[1]),
    staleTime:Infinity,
    retry:false
  });
  return <main>
    <h1>Tasks</h1>
    {Object.keys(source).map(c =>
      <button key={c} onClick={() => setCourse(c)}>{c}</button>
    )}
    <button disabled={result.isFetching} onClick={() => result.refetch()}>
      Refresh
    </button>
    {result.isPending ? <p>Loading</p> :
      <p id="report" role="status">{result.isError ? "Read failed" :
        course + " " + result.data.length + ", loads " + loads}</p>}
  </main>;
}
function App() {
  return <QueryClientProvider client={client}><Courses /></QueryClientProvider>;
}
createRoot(document.getElementById("root")).render(<App />);
