import React from "react";
import {createRoot} from "react-dom/client";
import {QueryClient, QueryClientProvider, useQuery,
  useMutation} from "@tanstack/react-query";
const client = new QueryClient();
const key = ["task",7];
let stored = {id:7, done:false};

function Task() {
  const [reply, setReply] = React.useState(null);
  const {data} = useQuery({
    queryKey:key, queryFn:async () => stored,
    initialData:stored, staleTime:Infinity
  });
  const write = useMutation({
    mutationFn:() => new Promise((resolve,reject) => {
      setReply({
        confirm() { stored = {...stored,done:true}; resolve(stored); },
        reject() { reject(Error("edit refused")); }
      });
    }),
    async onMutate() {
      await client.cancelQueries({queryKey:key});
      const previous = client.getQueryData(key);
      client.setQueryData(key, {...previous,done:true});
      return {previous};
    },
    onError(error, variables, snapshot) {
      if (snapshot) client.setQueryData(key, snapshot.previous);
    },
    onSuccess(task) { client.setQueryData(key, task); },
    onSettled() { setReply(null); }
  });
  const status = write.isPending ? (data.done ? "Saving done" : "Preparing")
    : data.done ? "Done" : write.isError ? "Open, retry" : "Open";
  return <main>
    <h1>Grid</h1>
    <button disabled={write.isPending || data.done}
      onClick={() => write.mutate()}>Complete</button>
    {reply && <section aria-label="Simulated response">
      <button onClick={reply.confirm}>Confirm</button>
      <button onClick={reply.reject}>Reject</button>
    </section>}
    <p role="status" id="report">{status}</p>
  </main>;
}
function App() {
  return <QueryClientProvider client={client}><Task /></QueryClientProvider>;
}
createRoot(document.getElementById("root")).render(<App />);
