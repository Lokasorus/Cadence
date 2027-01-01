{"id": "mern-idb", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Storage lifecycle and IndexedDB", "level": "Intermediate", "tags": ["Commit a pair of offline edits together", "Browser programming"], "prerequisites": "Promises and origin boundaries", "related": ["mern-origins", "mern-promises"], "sources": {"Using IndexedDB - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB", "Storage quotas and eviction criteria - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria"}, "date": "2027-01-01"}

## Commit a pair of offline edits together

A planner imports two tasks. The first insertion succeeds and the second collides with an existing ID. If the UI counted the first success immediately, the learner might see a task that vanishes on reload. The unit that promises an all-or-nothing result is the transaction.

IndexedDB is an asynchronous database scoped to a browser storage context. An object store holds records under keys. Here the key path is the id field of each record. Opening version one of a new database fires an upgrade event. Create the store there. Ordinary writes later use readwrite transactions scoped to the store. Reads can use readonly transactions.

## Distinguish a request from a transaction

Add requests require unused keys. Put can replace an existing record. Use add when a collision signals an invalid import. Enqueue related requests together while the transaction is active. An unhandled request error normally aborts the transaction, rolling its writes back. Wait for complete before announcing success. Waiting for a network call midway through a transaction risks finding that the browser has already closed it.

```dot
"Existing A" -> "Add B" [label="begin import"]
"Add B" -> "Add A" [label="B provisional"]
"Add A" -> "Abort" [label="duplicate key"]
"Abort" -> "Only A" [label="undo B"]
"Only A" -> "A and B" [label="retry B alone"]
```

## Worked example

Reset only this lab's store and seed A. The import next queues B and then another A. B can receive its request success event while the second request is pending. The collision aborts the group. Open a new read transaction and expect just A. Retry B alone and read back both keys. The final keys follow primary key order. Reloading repeats the fixture reset.

## Implementation

Save as `index.html` in a new directory. There run `python -m http.server 8000 --bind 127.0.0.1` with Python 3.12. Open `http://127.0.0.1:8000/index.html` in a fresh Chrome profile. Stop each server with Ctrl+C and clear site data after the lab.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Storage lifecycle and IndexedDB</title>
<pre id="report"></pre>
<script type="module">
const db = await new Promise((resolve, reject) => {
  const open = indexedDB.open("cadence-import-lab", 1);
  open.onupgradeneeded = () =>
    open.result.createObjectStore("tasks", {keyPath:"id"});
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});
function transaction(mode, enqueue) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("tasks", mode);
    tx.onabort = () => reject(tx.error || Error("aborted"));
    let request;
    tx.oncomplete = () => resolve(request?.result);
    const store = tx.objectStore("tasks");
    try { request = enqueue(store); }
    catch (e) { tx.abort(); reject(e); }
  });
}
const keys = () => transaction("readonly", s => s.getAllKeys());
try {
  await transaction("readwrite", s => {
    s.clear();
    s.add({id:"A"});
  });
  const lines = [];
  try {
    await transaction("readwrite", s => {
      s.add({id:"B"});
      s.add({id:"A"});
    });
  } catch (error) {
    if (error.name !== "ConstraintError") throw error;
    lines.push(error.name);
  }
  const after = await keys();
  if (after.join() !== "A") throw Error("partial import");
  lines.push(after.join());
  await transaction("readwrite", s => s.add({id:"B"}));
  lines.push((await keys()).join());
  document.querySelector("#report").textContent = lines.join("\n");
} finally {
  db.close();
}
</script>
</html>
```

```text
ConstraintError
A
A,B
```

## Reading the result

The middle line is the important evidence. Counting only final records could hide a partial commit followed by an accidental overwrite. The test checks immediately after abort. Replace add with put on the second A and the transaction will succeed, violating the intended rejection policy.

Browser storage can disappear through user clearing, private-session shutdown or eviction under pressure. Writes can fail for lack of space. Keep an export or synchronization path for irreplaceable notes. Bulk reads allocate all returned keys at once. Use bounded key ranges or cursors for large stores.

## Interview questions

### Can resetting the page change the database version?

Reloading reopens the requested version. Schema changes require a higher version and a migration. Other open tabs can block that upgrade until they close their connections.

### Why did a later write throw TransactionInactiveError?

The handler awaited unrelated work and the transaction had no pending requests. Prepare data first and open a short write transaction afterward. Recheck any state that might have changed meanwhile.

### Is transaction completion proof of remote backup?

It confirms a local commit. An offline sync design can atomically record an outgoing operation with the task. Mark it synchronized only after an acknowledged server write.

## Revision

Create stores during upgrade. Group dependent writes, check completion and test rollback before retry. Distinguish local persistence from a durable external copy.
