import http from "node:http";
http.createServer((req,res) => {
  const ok = req.url === "/ready";
  res.writeHead(ok ? 200 : 404);
  res.end(ok ? "ready" : "missing");
}).listen(8080,"0.0.0.0");
