{"id": "hld-rabbit", "p": "system", "g": "Messaging", "title": "RabbitMQ", "level": "Intermediate", "tags": ["Route one publication to every matching queue", "Messaging"], "prerequisites": "Queues, routing keys and acknowledgements", "related": ["hld-queues", "hld-kafka"], "sources": {"RabbitMQ · Consumer acknowledgements and publisher confirms": "https://www.rabbitmq.com/docs/confirms", "RabbitMQ · Routing tutorial": "https://www.rabbitmq.com/tutorials/tutorial-four-python", "Kombu · In-memory transport": "https://docs.celeryq.dev/projects/kombu/en/stable/reference/kombu.transport.memory.html", "Kombu · Connections and transports": "https://docs.celeryq.dev/projects/kombu/en/stable/userguide/connections.html"}, "date": "2027-01-01"}

## Route one publication to every matching queue

A campus print room handles routine worksheets and urgent exam packets. Routine work can wait. An urgent job needs both a dedicated printer and an audit record. Hardcoding queue names in every uploader makes it difficult to move printers or add a consumer during exams. RabbitMQ separates the address a publisher uses from the queues that hold deliveries.

An exchange is a routing component. A binding connects an exchange to a queue with a rule. A direct exchange uses exact routing-key equality. Several queues can bind the same key. Each matching queue receives its own copy for delivery. Consumers attached to the same queue compete for work. This distinction decides whether adding another worker increases capacity or creates another obligation.

```dot
"Upload API" -> "Print queue"
"Print queue" -> "Printer"
"Print queue" -> "Audit worker"
```

## Decide what each acknowledgement proves

`POST /prints` validates ownership, records `job(id,owner,blobRef,priority,state)` and arranges publication through a durable relay. Publish a compact reference to the `printing` exchange. Only the authorized service may assign the urgent key. A printer fetches the protected document, records its spool receipt and acknowledges its delivery on the original channel. `GET /prints/{id}` reads the job state. The audit queue advances independently.

Publisher confirms tell the relay about the broker's handling of a publish. A positive confirm alone can accompany an unroutable message. Use mandatory publishing and handle returns when at least one route must exist. When two specific routes are essential, independently validate the bindings and reconcile audit receipts. Consumer acknowledgements cover work after delivery. Neither signal proves a physical sheet emerged.

```dot
"Direct exchange" -> "Routine queue" [label="routine"]
"Direct exchange" -> "Exam queue" [label="urgent"]
"Direct exchange" -> "Audit queue" [label="urgent"]
"Exam queue" -> "Printer pool"
"Audit queue" -> "Audit store"
```

## Worked example

Suppose 500 jobs/s arrive at peak, 10% urgent. Routine receives 450/s, exams 50/s and audit 50/s. At 400 bytes per envelope the broker accepts 200 KB/s and delivers about 220 KB/s before protocol overhead. Ten minutes without audit workers retains 30,000 audit entries, about 12 MB logical payload. References keep multi-megabyte documents out of this multiplication.

Kombu's memory transport lets us exercise direct bindings, delivery and explicit acknowledgement in one process. The missing route is deliberate. This transport cannot validate RabbitMQ persistence, network returns, quorum recovery or physical printing.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install kombu==5.5.4`.

Save as `hld-rabbit.py` and run `python hld-rabbit.py` with Python 3.11 or newer.

```python
# dependency kombu==5.5.4
from kombu import Connection, Exchange, Producer, Queue

with Connection("memory://") as connection:
    channel = connection.channel()
    exchange = Exchange("printing", type="direct")
    bindings = {"routine": "routine", "exam": "urgent", "audit": "urgent"}
    queues = {}
    for name, key in bindings.items():
        queue = Queue(name, exchange=exchange, routing_key=key)(channel)
        queue.declare()
        queues[name] = queue
    sender = Producer(channel, exchange=exchange, serializer="json")
    for job, key in [(7, "routine"), (8, "urgent"), (9, "unknown")]:
        sender.publish({"id": job}, routing_key=key)
    received = {}
    for name, queue in queues.items():
        msg = queue.get(no_ack=False)
        assert msg is not None
        received[name] = msg.payload["id"]
        msg.ack()
        assert queue.get(no_ack=False) is None
    assert received == {"routine": 7, "exam": 8, "audit": 8}
    print(received)
    print("missing", sorted({7, 8, 9} - set(received.values())))
```

```text
{'routine': 7, 'exam': 8, 'audit': 8}
missing [9]
```

## Reading the result

Job 8 appears twice because two queues matched. Job 9 has no binding. Checking only that the publisher call returned would miss this gap. Fan-out to k matching queues creates k delivery obligations. Bound prefetch per worker to limit unacknowledged jobs. A crash after spooling but before acknowledging can cause redelivery. Use a stable spool identifier and verify its status before resubmitting ambiguous prints.

For a durable deployment, choose durable topology, persistent messages, appropriate replicated queues and publisher confirms. Track publisher returns, confirm latency, ready count, unacknowledged count and redeliveries by queue. Avoid requeueing permanently malformed work in a tight loop. A topic exchange helps when several routing dimensions need wildcards. A retained log helps when new consumers must replay yesterday's traffic.

## Interview questions

### Why did the printer miss a job that the auditor processed?

If both consumers share a queue the auditor can take the only delivery. Give the auditor a separate binding when it must observe every exam job.

### What should the publisher do after losing its connection before a confirm?

The broker may have accepted the publish. Retry with the original job ID and let each logical consumer deduplicate its own effects.

### How can extra prefetch harm urgent work?

A slow consumer can hold many outstanding deliveries while faster peers become idle. Tune prefetch against service time and memory, and isolate urgent capacity when deadlines differ.

## Revision

Draw bindings before counting workers. Distinguish returns, confirms and consumer acknowledgements, then specify how ambiguous effects are reconciled.
