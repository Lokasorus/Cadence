{"id": "devops-gateway", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Ingress and Gateway concepts", "level": "Intermediate", "tags": ["Route one hostname through Ingress or Gateway API", "Kubernetes essentials"], "prerequisites": "Service names and HTTP routing", "related": ["devops-service-dns", "devops-proxy"], "sources": {"Ingress | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/ingress/", "Gateway API | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/gateway/", "HTTP routing | Gateway API": "https://gateway-api.sigs.k8s.io/guides/http-routing/", "Service | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/service/"}, "date": "2027-01-01", "project": true}

## Route one hostname through Ingress or Gateway API

The planner is available inside a cluster, but the development browser has no route to its Service IP. A team wants one entry point for planner.test, with only requests under /study reaching this backend. A port-forward can demonstrate the application. It cannot verify the hostname and path rules of the shared entry point.

Ingress describes HTTP routing to Services. An IngressClass identifies an implementation responsible for interpreting the rules. A controller and an actual reachable listener must exist. Gateway API separates infrastructure ownership further. A GatewayClass represents an implementation, a Gateway declares listeners and an HTTPRoute requests attachment and defines matching and forwarding rules. The listener must allow the route. Creating objects alone does not install a proxy.

## Keep the comparison fair

Both examples assume a ready Service called planner on port 80 in the current namespace. The upstream accepts the original path, so no rewriting is requested. The Ingress uses a practice class named lab. The alternative HTTPRoute uses an existing compatible Gateway called lab-gateway with an HTTP listener named http in the same namespace. These are explicit infrastructure prerequisites. Pick the configuration your isolated environment supports and avoid exposing any real data.

The diagram shows two alternative front doors to the same backend. Both use path segment matching. A prefix of /study matches /study and /study/grid. It should exclude /studyguide, which a naive string prefix check would accept.

```dot
"Host planner.test" -> "Ingress rule" [label="option A"]
"Host planner.test" -> "HTTPRoute" [label="option B"]
"Ingress rule" -> "planner port 80" [label="/study"]
"HTTPRoute" -> "planner port 80" [label="/study"]
"planner port 80" -> "Pod web port"
```

## Worked example

Start in a disposable local cluster with the indicated controller installed. Use `kubectl apply -f lab.yaml` for the backend and traditional Ingress. For the Gateway alternative apply `kubectl apply -f route.yaml` after removing the Ingress with `kubectl delete ingress planner-entry`. Confirm the referenced listener exists. Inspect `kubectl describe httproute planner-entry` for the parent and its Accepted and ResolvedRefs conditions.

With the selected local proxy already forwarded to loopback port 18080, run `curl -H "Host: planner.test" http://127.0.0.1:18080/study/grid`. Compare /studyguide with the same header. Only the first request should reach the planner. Default handling of unmatched traffic depends on the controller. Clean up the exercise using `kubectl delete -f route.yaml --ignore-not-found` if installed and `kubectl delete -f lab.yaml --ignore-not-found`.

## Implementation

Use a fresh copy of `course/examples/devops-gateway` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. The local HTTPRoute comparison checks fields directly without requiring installed extension APIs. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
/study True
/study/grid True
/studyguide False
```

## Reading the result

Kubeconform validates the built-in resources. The HTTPRoute is parsed separately and compared with the Ingress for this restricted set of hosts and paths. This is neither a full extension schema check nor a packet test. An installation may lack the necessary resource definitions or a compatible controller.

When routing fails, inspect class selection or listener attachment first. Then check hostname and path, backend references and ready endpoints. Certificate and TLS configuration introduce another boundary. This exercise intentionally uses a local plaintext listener with synthetic data.

## Interview questions

### Why does an Ingress sometimes have no address?

It needs a working implementation and matching class. Check the controller and events. A local controller might be reachable through a separate forwarded port.

### Which backend port belongs in the route?

Specify the Service port, 80 here. A named target inside the Service maps it to the container's listener. A different Service mapping changes that choice.

### When would you prefer Gateway API?

Separate infrastructure and application teams benefit from explicit listener ownership and route attachment policy. Confirm controller support and required features before migrating existing rules.

## Revision

Choose a controller and listener. Match the host and path segments. Verify the Service port and live endpoints. Check actual route acceptance.
