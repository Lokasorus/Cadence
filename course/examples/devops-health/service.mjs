import http from "node:http";
let ready = false;
const warm = setTimeout(() => { ready = true; },2000);
const server = http.createServer((req,res) => {
  if (req.url !== "/ready") res.writeHead(404);
  else res.writeHead(ready ? 200 : 503);
  res.end();
});
server.listen(8080);
process.once("SIGTERM",() => {
  clearTimeout(warm);
  ready = false;
  console.log("draining");
  const deadline = setTimeout(() => {
    server.closeAllConnections();
    process.exitCode = 1;
  },5000);
  server.close(() => {
    clearTimeout(deadline);
    console.log("closed");
  });
});
