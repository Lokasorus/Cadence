// Preview adapter for the managed Sites daemon
import { createServer } from "node:http";
import { Readable } from "node:stream";
import worker from "../dist/server/index.js";
const args = process.argv.slice(2),
  port = Number(process.env.PORT || args[args.indexOf("--port") + 1] || 5173);
createServer(async (req, res) => {
  try {
    const reply = await worker.fetch(
      new Request("http://localhost" + req.url, {
        method: req.method,
        headers: req.headers,
      }),
    );
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    if (reply.body) Readable.fromWeb(reply.body).pipe(res);
    else res.end();
  } catch {
    res.writeHead(500);
    res.end("Preview failed");
  }
}).listen(port, "127.0.0.1");
