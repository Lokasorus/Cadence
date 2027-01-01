import http from "node:http";
http.createServer(async (req,res) => {
  if (req.url === "/") {
    res.writeHead(200,{"Content-Type":"text/html"});
    return res.end('<!doctype html><title>Planner</title><output>Loading</output>'+
      '<script>fetch("/count").then(r=>r.text()).then(t=>document.querySelector("output").textContent=t)</script>');
  }
  if (req.url !== "/count") return res.writeHead(404).end();
  try {
    const r = await fetch("http://api:8080/count",{signal:AbortSignal.timeout(4000)});
    if (!r.ok) throw new Error("offline");
    res.end("Tasks " + await r.text());
  } catch {
    res.writeHead(503).end("Unavailable");
  }
}).listen(8081);
