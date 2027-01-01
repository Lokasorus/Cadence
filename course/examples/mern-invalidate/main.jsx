import React from "react";
import {createRoot} from "react-dom/client";
import {QueryClient,QueryClientProvider,useQuery,useMutation} from "@tanstack/react-query";
const cache = new QueryClient();
const prefix = ["tasks","A"];
async function read() {
  const r = await fetch("/api/tasks");
  if (!r.ok) throw Error("read");
  return r.json();
}
function Tasks() {
  const list = useQuery({queryKey:[...prefix,"all"],queryFn:read,
    staleTime:Infinity,retry:false});
  const add = useMutation({
    mutationFn:async () => {
      const r = await fetch("/api/tasks",{method:"POST"});
      if (r.status !== 201) throw Error("create");
    },
    onSuccess:() => cache.invalidateQueries({queryKey:prefix})
  });
  if (list.isPending) return <p>Loading</p>;
  if (list.isError) return <button onClick={() => list.refetch()}>Refresh list</button>;
  return <main>
    <h1>Assignments</h1>
    <p id="report" role="status">{list.data.join(", ")}</p>
    <button disabled={add.isPending || list.data.includes("JS")}
      onClick={() => add.mutate()}>Add JS</button>
    {add.isError && <p role="alert">Check whether the task exists.</p>}
  </main>;
}
function App() {
  return <QueryClientProvider client={cache}><Tasks /></QueryClientProvider>;
}
createRoot(document.getElementById("root")).render(<App />);
