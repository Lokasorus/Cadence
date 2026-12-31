{"id": "hld-encryption", "p": "system", "g": "Production", "title": "Encryption fundamentals", "level": "Intermediate", "tags": ["Protect a stored document and its context", "Production"], "prerequisites": "Bytes, storage records and access control", "related": ["hld-auth", "hld-secure-api"], "sources": {"OWASP · Cryptographic Storage": "https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html", "Cryptography · Authenticated encryption": "https://cryptography.io/en/latest/hazmat/primitives/aead/", "OWASP · Secrets Management": "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Protect a stored document and its context

A journal stores private reflections alongside searchable dates and folder names. Database backups need to remain useful for recovery without disclosing the reflections to everyone who can copy the backup. Encrypting a network connection protects data while it travels. The storage design must also specify which process can recover the plaintext afterward, which metadata remains visible and how authorized recovery works.

Encryption transforms plaintext into ciphertext under a key. Symmetric encryption uses a shared secret for encryption and decryption. Asymmetric mechanisms use distinct public and private key roles and are often used for identity or protecting small pieces of key material. Authenticated encryption also checks integrity. A library should return either verified plaintext or a failure. Associated data is authenticated together with the message while remaining visible to the application.

```dot
"Journal app" -> "Protected transport"
"Protected transport" -> "Database plaintext"
"Database plaintext" -> "Backup contains text"
```

## Make the record and the key lifecycle explicit

For `PUT /entries/{id}` authorize the owner, select a managed key version and construct canonical context from the tenant, entry ID and schema version. Store `entry(id,keyVersion,nonce,ciphertextWithTag)`. For `GET /entries/{id}` authorize first, resolve the permitted key version and reconstruct the expected context from trusted application state. Treat a failed integrity check as a hard failure. Never return partial plaintext or silently switch to an unprotected representation.

A nonce is a value used once under a given key for the chosen authenticated encryption mode. It can be stored with the ciphertext. Use the library's specified size and a documented uniqueness strategy across restarts, retries and concurrent writers. In envelope encryption a managed key protects data keys, and data keys encrypt records. Store the protected data key and its wrapping-key reference with the record. Key-service permissions and recovery procedures become part of availability.

```dot
"Authorized writer" -> "AEAD library"
"Key service" -> "AEAD library"
"Entry context" -> "AEAD library"
"AEAD library" -> "Nonce and sealed body"
"Nonce and sealed body" -> "Protected backups"
```

## Worked example

For 4,096-byte entries, a 12-byte nonce and 16-byte authentication tag add 28 bytes before key identifiers or encoding. At 20 million entries that is 560 MB of extra binary storage. At a peak of 1,200 writes/s, sealed bodies and nonces account for 4,948,800 bytes/s. Calling a remote key service per entry also introduces 1,200 operations/s at peak. Evaluate managed envelope-encryption support and quotas before designing a key cache.

The example uses an established AES-GCM library with a fresh in-memory key and one encryption. It checks a normal round trip and enforces that an entry cannot be read under a different context. It stores no persistent keys and performs no network requests.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install cryptography==51.0.1`.

Save as `hld-encryption.py` and run `python hld-encryption.py` with Python 3.11 or newer.

```python
# dependency cryptography==51.0.1
import json
import os
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def context(tenant, entry):
    return json.dumps([tenant, entry, 1], separators=(",", ":")).encode()

key = AESGCM.generate_key(bit_length=256)
cipher = AESGCM(key)
message = b"private journal fixture"
nonce = os.urandom(12)
sealed = cipher.encrypt(nonce, message, context("A", 7))
stored = (1, nonce, sealed)

def read(record, tenant, entry):
    version, iv, body = record
    if version != 1:
        raise ValueError("unsupported key version")
    return cipher.decrypt(iv, body, context(tenant, entry))

assert read(stored, "A", 7) == message
print("round trip verified")
print("overhead", len(nonce) + len(sealed) - len(message))
try:
    read(stored, "A", 8)
except InvalidTag:
    print("context rejected")
else:
    raise AssertionError("context must match")
```

```text
round trip verified
overhead 28
context rejected
```

## Reading the result

The encoded tuple gives a stable representation of the expected context. Only the original entry passes verification. The example reports length overhead without printing sensitive values. Processing is linear in plaintext and associated data length. This one-shot API holds the document in memory. For large files use an established streaming construction that also authenticates chunk order and completeness.

Limit decryption rights, audit key use and monitor key-service latency and failed validation counts without recording documents. Retain recovery access to older key versions for authorized backup restoration. Test restoration before retiring a version. Disk encryption can simplify protection against lost media, while application-level encryption changes who can read exported rows and limits ordinary search.

## Interview questions

### Is associated data secret?

It is authenticated but visible. Use stable identifiers suitable for disclosure at that boundary and put private content in the encrypted body.

### Why is a separate authorization check still required?

A service with decryption permission could otherwise return any valid document to any caller. The library validates the record, while policy determines who may request it.

### What happens if a backup outlives the required keys?

Restored ciphertext may become permanently unreadable. Align key retention, emergency access and tested restoration with the actual recovery policy.

## Revision

Define the protected boundary, use a maintained authenticated-encryption API, manage nonce uniqueness and test authorized recovery across key versions.
