import assert from "node:assert/strict";
import {randomBytes,createHash} from "node:crypto";
import nodemailer from "nodemailer";

const mail = nodemailer.createTransport({streamTransport:true,buffer:true});
const recipient = "learner@example.invalid";
const jobs = [], receipts = [];
const digest = value => createHash("sha256").update(value).digest("hex");
let now = 0, pending = null;

function enqueue(address) {
  jobs.push(address);
  return "If eligible, a message will follow";
}
function confirm(value) {
  if (!pending || now >= pending.end || digest(value) !== pending.digest)
    return false;
  pending = null;
  return true;
}
async function drain() {
  while (jobs.length) {
    const address = jobs.shift();
    if (address !== recipient) continue;
    const value = randomBytes(32).toString("base64url");
    const url = new URL("https://planner.example.invalid/recovery");
    url.searchParams.set("code",value);
    const info = await mail.sendMail({
      from:"study@example.invalid",to:address,
      subject:"Continue account recovery",
      text:"Use the latest message within ten minutes.\n" + url.href
    });
    assert.ok(Buffer.isBuffer(info.message) && info.message.length > 0);
    pending = {digest:digest(value),end:now + 600000};
    receipts.push({confirm:() => confirm(value)});
  }
}

assert.equal(enqueue("absent@example.invalid"),enqueue(recipient));
await drain();
assert.equal(receipts.length,1);
enqueue(recipient);
await drain();
assert.equal(receipts[0].confirm(),false);
assert.equal(receipts[1].confirm(),true);
assert.equal(receipts[1].confirm(),false);
enqueue(recipient);
await drain();
now += 600000;
assert.equal(receipts[2].confirm(),false);
console.log("rendered locally",receipts.length,"external deliveries",0);
console.log("replacement, one use and expiry passed");
