{"id": "mern-registration", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Registration with established password libraries", "level": "Intermediate", "tags": ["Register a learner without retaining the password", "Identity and production backend"], "prerequisites": "HTTP validation, async errors and unique records", "related": ["mern-schemas", "mern-atomic"], "sources": {"Password Storage - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html", "GitHub - ranisalt/node-argon2: Node.js bindings for Argon2 hashing algorithm ·": "https://github.com/ranisalt/node-argon2", "Authentication - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"}, "date": "2027-01-01", "project": true}

## Register a learner without retaining the password

A planner needs to recognize a returning learner. Storing the original password would let anyone who could read that field recover the password directly. The service needs a verifier that supports checking a future submission. A maintained password-hashing library supplies the encoding, per-record salt and verification routine.

A salt is a distinct random value used when constructing a password verifier. It can be stored alongside the result. A password hashing function such as Argon2id deliberately consumes memory and computation. The library's encoded string includes information needed to verify a later submission. Pass that string to the library's verify function. Generating a fresh salted hash and comparing the two strings would ordinarily reject even the same input.

## Store only what each caller needs

This local registration endpoint uses a simple ASCII username policy and an illustrative length rule for generated test inputs. It normalizes the username but leaves the password unchanged. The hash operation is asynchronous. Two requests can both be pending during hashing, so recheck uniqueness at the point of insertion. The example uses an uninterrupted check and set on a process-local map. A shared database requires a unique index.

```dot
"POST registration" -> "Validate" [label="name and length"]
"Validate" -> "Argon2id" [label="unchanged password"]
"Argon2id" -> "Private record" [label="encoded verifier"]
"Private record" -> "Public response" [label="name only"]
"Validate" -> "Reject" [label="invalid fields"]
```

## Worked example

Create a fresh random fixture and register the name Mira. The stored key becomes mira. The public representation contains only that name. Verification against the stored encoding succeeds. Hashing the same fixture again produces a distinct salted encoding. Registering the same normalized name again leaves one record and returns a generic accepted response in both cases. A malformed registration fails before expensive work.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-registration`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
records 1 verified true
stored fields name,verifier
```

## Reading the result

The output names fields without printing their contents. The demonstration uses 19456 KiB of memory per hash, two passes and parallelism one. These are explicit lab parameters. Measure latency, memory headroom and concurrent demand for a deployment and follow current password-storage guidance. Limit queued work before a burst exhausts the process.

Returning 202 here acknowledges receipt of the same registration intent. A real onboarding service should document the next step, such as activation, and avoid claiming a usable account before that step completes. The lab omits activation, persistence and TLS. Never log request bodies containing passwords or use real passwords in the examples.

## Interview questions

### Why can a salt be stored with the verifier?

Verification needs the same salt and parameters. Its role is per-record variation. The password remains private and is never returned by the verifier.

### Why use a maintained library instead of a general-purpose digest?

Purpose-built password hashing accounts for configurable work and memory and includes a verification format. A general file checksum solves a different problem. Revisit settings as hardware changes.

### What happens when two servers register the same name?

Separate process maps cannot coordinate. Put the normalized name under a database uniqueness constraint, handle a collision consistently and never replace the existing verifier just because another registration arrived.

## Revision

Normalize identifiers deliberately, leave passwords intact, store only library-produced verifiers and protect the write with authoritative uniqueness. Test the returned shape separately.
