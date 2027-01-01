{"id": "ai-fastapi", "p": "ai", "g": "Generative AI", "title": "FastAPI", "level": "Intermediate", "tags": ["Test a typed inference endpoint with an injected model", "Production"], "prerequisites": "HTTP APIs, typed records and test fixtures", "related": ["ai-api", "ai-records", "ai-deploy"], "sources": {"FastAPI · Testing": "https://fastapi.tiangolo.com/tutorial/testing/", "FastAPI · Request body": "https://fastapi.tiangolo.com/tutorial/body/", "Pydantic · Model validation": "https://docs.pydantic.dev/latest/concepts/models/"}, "date": "2027-01-01", "module": "Production"}

## Test a typed inference endpoint with an injected model

A web endpoint for a study classifier must handle three different outcomes. A malformed request should fail before inference. An ambiguous message should produce a review label. A temporarily unavailable model should report a service failure. Returning the same empty string for all three would prevent clients from recovering appropriately.

FastAPI uses type annotations and Pydantic models to describe request and response contracts. Define explicit bounds and exclude unexpected fields. A response model limits the fields exposed to the caller. It cannot decide whether a proposed action is authorized. A classification endpoint can remain read-only and return a suggestion even when the planner supports separate write operations.

## Inject a model boundary

Construct the app around an inference function. During tests use a deterministic local implementation and a controlled failure. In a deployed application load expensive model state through a lifecycle hook or another managed serving process. Creating a large model on every request wastes memory and time. Starting multiple worker processes can also duplicate model memory.

A normal synchronous endpoint suits the small local function here. Declaring a blocking computation async does not make it run concurrently. For a network provider use a suitable asynchronous client with timeouts, and for heavy local inference use bounded capacity, batching or a separate inference service.

```dot
"JSON POST" -> "Request validation"
"Request validation" -> "422 invalid request"
"Request validation" -> "Injected classifier"
"Injected classifier" -> "Typed response"
"Injected classifier" -> "503 unavailable"
```

## Worked example

Build a route that accepts one trimmed text string of up to 120 characters and returns a label plus the model revision. The classifier compares two word counts. A tie requests review. Send requests with an empty string and an extra field. A separate failing adapter simulates a timeout. Use the test client so the checks run without opening an external port.

## Implementation

Install the required packages in a virtual environment with `python -m pip install fastapi==0.170.9 httpx==0.28.1`.

Save as `ai-fastapi.py` and run `python ai-fastapi.py` with Python 3.11 or newer.

```python
# dependency fastapi==0.170.9 httpx==0.28.1
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, ConfigDict, Field

class Request(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    text: str = Field(min_length=1, max_length=120)

class Answer(BaseModel):
    label: Literal["study", "plan", "review"]
    revision: str

def create_app(predict):
    app = FastAPI()

    @app.post("/classify", response_model=Answer)
    def classify(row: Request):
        try:
            return {"label": predict(row.text), "revision": "rules-1"}
        except TimeoutError:
            raise HTTPException(status_code=503, detail="model unavailable")
    return app

def predict(text):
    tokens = text.casefold().split()
    gap = tokens.count("explain") - tokens.count("schedule")
    return "study" if gap > 0 else "plan" if gap < 0 else "review"

def unavailable(text):
    raise TimeoutError()

app = create_app(predict)
if __name__ == "__main__":
    with TestClient(app) as client:
        for text in ["explain graphs", "schedule graphs", "explain schedule"]:
            response = client.post("/classify", json={"text": text})
            print(response.status_code, response.json()["label"])
        for bad in [{"text": " "}, {"text": "x", "save": True}, {"text": "x"*121}]:
            assert client.post("/classify", json=bad).status_code == 422

    with TestClient(create_app(unavailable)) as client:
        failed = client.post("/classify", json={"text": "explain graphs"})
        print(failed.status_code, failed.json()["detail"])
        assert failed.status_code == 503
```

```text
200 study
200 plan
200 review
503 model unavailable
```

## Reading the result

The classifier produces three application outcomes over HTTP 200. Validation rejects all three malformed inputs with 422. The injected timeout becomes a controlled 503 response. A real deployment should also sanitize error details that may contain request text, including framework-generated validation messages. Use a separate server configuration for binding addresses, request size limits and worker counts.

To serve the example locally, install Uvicorn, save the code as `service.py` and run `python -m uvicorn service:app --host 127.0.0.1 --port 8000`. The in-process test client verifies routing and serialization. It does not benchmark network behavior.

## Production acceptance tests

Measure how the service behaves under concurrent slow calls. Verify that excess requests are bounded and that cancellation releases resources. Check a real response against the documented schema after provider upgrades. Record the model revision that actually produced each reply and compare it with loaded state during readiness checks.

## Interview questions

### Why inject the classifier?

It makes timeouts and edge cases reproducible without a remote dependency. The same route can be tested against different implementations of the model contract.

### How does a review label differ from a 503?

Review is a valid classification for an ambiguous input. A 503 means the service could not produce a classification. The client should decide whether a later request is useful.

### Can response validation enforce answer quality?

It can constrain fields and allowed labels. A perfectly valid label can still be semantically wrong. Evaluate labeled examples separately from protocol tests.

## Revision

Keep HTTP validation, model execution and application outcomes distinct. Exercise success, ambiguous inputs, malformed records and controlled dependency failures.
