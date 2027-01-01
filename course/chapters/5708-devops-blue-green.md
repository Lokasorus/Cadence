{"id": "devops-blue-green", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Blue green deployments", "level": "Intermediate", "tags": ["Switch a planner endpoint while keeping the previous version available", "Continuous delivery and infrastructure"], "prerequisites": "HTTP routing and version compatibility", "related": ["devops-proxy", "devops-compatible-data"], "sources": {"Blue Green Deployment": "https://martinfowler.com/bliki/BlueGreenDeployment.html", "Ensuring rollback safety during deployments | AWS Builder Center": "https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/", "http.client — HTTP protocol client — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.client.html", "http.server — HTTP servers — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.server.html"}, "date": "2027-01-01"}

## Switch a planner endpoint while keeping the previous version available

The new planner release changes how tasks are displayed. The team wants to verify it through a private preview before moving normal traffic, and keep the previous version available for a fast reversal. Replacing the running version in place would leave no warm fallback. A blue-green deployment runs two separately identifiable environments and changes a routing decision.

Call the serving environment blue and the candidate green. Check green directly while blue still answers ordinary requests. Once green is eligible, update the routing target and observe actual user operations. Reverting the decision sends subsequent requests back to blue. It cannot undo writes, recall a completed response or migrate every existing connection instantly.

## Define the switch precisely

The lab runs two real HTTP responders and one loopback gateway. The gateway captures the active target once at the start of each request. A synchronized update changes which server the next handler selects. The current request can finish on its previous target. This is a deliberately narrow model of a load balancer configuration change.

The diagram separates the direct test from the user route. The candidate's readiness always succeeds. Its task path has a controlled failure so the exercise can demonstrate why a passing health check alone is insufficient.

```dot
"Preview" -> "Green" [label="direct check"]
"User" -> "Gateway"
"Gateway" -> "Blue" [label="initial or rollback"]
"Gateway" -> "Green" [label="promoted"]
"Green" -> "Task error" [label="controlled"]
"Task error" -> "Restore route"
```

## Worked example

Start with a request through the gateway and expect Blue Grid. Fetch the green readiness endpoint directly, then verify Green Grid before routing traffic to it. Switch once and repeat the user request. Introduce a failure on green's task path. Readiness still returns 200 while the task operation returns 503. Restore the blue target and verify a new request receives Blue Grid again.

All servers bind OS-assigned loopback ports. The synthetic row Grid is identical in both programs. This isolates routing behavior. The example does not test a database migration or retain state across client sessions.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from http.client import HTTPConnection
from contextlib import ExitStack
from threading import Thread, Event, Lock

failed, lock = Event(), Lock()
def fetch(server,path):
    c = HTTPConnection(*server.server_address,timeout=3)
    try:
        c.request("GET",path)
        r = c.getresponse()
        return r.status,r.read().decode()
    finally:
        c.close()

class Base(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def reply(self,status,body):
        self.send_response(status)
        self.end_headers()
        self.wfile.write(body.encode())

class Backend(Base):
    def do_GET(self):
        if self.path == "/ready":
            return self.reply(200,"ready")
        if self.path != "/tasks":
            return self.reply(404,"missing")
        if self.server.color == "Green" and failed.is_set():
            return self.reply(503,"failed")
        self.reply(200,self.server.color+" Grid")

class Gateway(Base):
    def do_GET(self):
        with lock:
            target = active
        self.reply(*fetch(target,self.path))

def switch(server):
    global active
    with lock:
        active = server

with ExitStack() as stack:
    def start(handler,color):
        server = stack.enter_context(ThreadingHTTPServer(("127.0.0.1",0),handler))
        server.color = color
        t = Thread(target=server.serve_forever,args=(0.05,))
        t.start()
        stack.callback(t.join)
        stack.callback(server.shutdown)
        return server
    blue = start(Backend,"Blue")
    green = start(Backend,"Green")
    switch(blue)
    gateway = start(Gateway,"edge")
    def expect(status,text):
        actual = fetch(gateway,"/tasks")
        assert actual == (status,text)
        print(*actual)
    expect(200,"Blue Grid")
    assert fetch(green,"/tasks") == (200,"Green Grid")
    switch(green)
    expect(200,"Green Grid")
    failed.set()
    assert fetch(green,"/ready")[0] == 200
    expect(503,"failed")
    switch(blue)
    expect(200,"Blue Grid")
```

```text
200 Blue Grid
200 Green Grid
503 failed
200 Blue Grid
```

## Reading the result

The gateway takes a snapshot under a short lock and performs network I/O after releasing it. Holding that lock during a slow upstream request would delay unrelated switches. ExitStack unwinds callbacks in reverse order, stopping the gateway before its backends and joining each serving thread.

Keeping both environments warm costs extra capacity. Shared data must remain compatible with both applications, and background workers must avoid duplicate side effects. Check cached frontend assets and session compatibility during reversal. After the observation window drain old traffic before retiring its environment.

## Interview questions

### Why test the task path when readiness passed?

Readiness checks a limited dependency contract. The customer operation may still fail. Add a representative synthetic read and monitor real outcomes.

### Can an existing request finish on green after rollback?

Yes. Its routing decision may already have been made. Account for in-flight work and connection draining when interpreting logs.

### When would switching back be unsafe?

If green wrote data that blue cannot understand, routing may reintroduce errors. Plan compatible schema changes and test recovery of both data and traffic before cutover.

## Revision

Run two versions, verify the inactive one and switch a defined route. Measure an actual operation. Keep compatible fallback capacity through the observation window.
