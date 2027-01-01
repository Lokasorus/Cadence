const r = await fetch(process.env.DEST,{signal:AbortSignal.timeout(3000)});
const body = await r.text();
if (!r.ok || body !== "ready") throw new Error("unexpected response");
console.log(body);
