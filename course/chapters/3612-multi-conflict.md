{"id": "multi-conflict", "p": "ai", "g": "Agentic AI", "title": "Conflict resolution", "level": "Advanced", "tags": ["Resolve conflicting claims with scope, units and provenance", "Multi-agent"], "prerequisites": "Provenance, units and versioned records", "related": ["multi-research", "multi-memory"], "sources": {"Cemri et al. · Why do multi-agent LLM systems fail?": "https://arxiv.org/abs/2503.13657", "Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "Huang et al. · Limits of self-correction in reasoning": "https://arxiv.org/abs/2310.01798"}, "date": "2027-01-01", "module": "Multi-agent"}

## Resolve conflicting claims with scope, units and provenance

A retrieval agent reports a service timeout of two seconds. An operations agent reports 2,000 milliseconds. A third worker reports three seconds. A majority vote over the raw strings finds no agreement. Even after converting units, the third worker may be describing a different environment or a more recent configuration.

Resolve disagreements in stages. Identify the exact property, deployment and effective version. Normalize equivalent representations using a domain-aware conversion. Group observations by provenance so two wrappers around one source cannot manufacture an independent majority. Only then apply an authority rule appropriate to the decision.

## Preserve genuine uncertainty

A reviewed configuration snapshot can be authoritative for a configured default. A measurement is more appropriate for observed latency. An authority hierarchy that works for one question may be wrong for the other. Define the question first and make the rule auditable.

When equally authoritative current records disagree, route the case to a reviewer with the competing records and context. An average of two incompatible timeout settings describes a configuration that may never have existed. Keep unresolved values out of automatic action parameters.

```dot
"claims" -> "same deployment and revision"
"same deployment and revision" -> "normalize units"
"normalize units" -> "compare primary records"
"compare primary records" -> "supported value" [label="agree"]
"compare primary records" -> "review" [label="conflict"]
```

## Worked example

The property is the configured request timeout for production at revision 6. Only approved configuration records can decide it. A manual, a staging snapshot and an older production snapshot remain useful for explaining a discrepancy. They cannot determine this particular value.

## Implementation

Save as `multi-conflict.py` and run `python multi-conflict.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass
from decimal import Decimal

@dataclass(frozen=True)
class Claim:
    source: str
    env: str
    version: int
    number: str
    unit: str

def decide(claims, trusted, env, version):
    factors = {"ms": Decimal(1), "s": Decimal(1000)}
    by_source = {}
    for c in claims:
        if (c.env, c.version) != (env, version) or c.source not in trusted:
            continue
        if c.unit not in factors:
            raise ValueError("unit")
        value = Decimal(c.number) * factors[c.unit]
        if not value.is_finite() or value <= 0:
            raise ValueError("duration")
        by_source.setdefault(c.source, set()).add(value)
    values = set().union(*by_source.values())
    if not values:
        return "missing", []
    if len(values) != 1:
        return "review", sorted(by_source)
    return "resolved", min(values)

base = [Claim("A","prod",6,"2","s"), Claim("B","prod",6,"2000","ms"),
        Claim("A","stage",6,"3","s"), Claim("A","prod",5,"3","s"),
        Claim("manual","prod",6,"3","s")]
def check(rows):
    return decide(rows, {"A","B","C"}, "prod", 6)

assert check(base) == ("resolved", Decimal(2000))
dispute = base + [Claim("C","prod",6,"3","s")]
assert check(dispute)[0] == "review"
assert check([])[0] == "missing"
print(check(base), check(dispute))
```

```text
('resolved', Decimal('2000')) ('review', ['A', 'B', 'C'])
```

## Reading the result

The first two sources normalize to 2,000 milliseconds. Adding another current authoritative record with 3,000 changes the outcome to review even though two sources still agree. Duplicating either existing observation cannot change that outcome. Conflicting values from a single approved source also cause review.

This resolver assumes authenticated source metadata and a single known property. For multiple properties include a property ID and verify that each unit belongs to the expected physical dimension. Bound numeric input precision and retain the original values for the reviewer. The comparison costs linear expected time before sorting the conflict report.

## Interview questions

### Why use decimal arithmetic?

Converting finite decimal strings with exact decimal scale factors avoids many binary floating-point comparison surprises. A domain may also require explicit rounding rules.

### When could majority voting make sense?

Independent, similarly reliable noisy observations of the same fact can support a statistical decision. Repeated citations or configuration versions violate those assumptions.

### What happens when no approved source remains?

Return a missing-evidence state and request a current source. Silence is insufficient authorization to use an old value.

## Revision

Align the question, scope and units before comparing evidence. Prefer an explicit unresolved result over a fabricated compromise.
