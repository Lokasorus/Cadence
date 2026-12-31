{"id": "case-spotify", "p": "system", "g": "Case studies", "title": "Spotify", "level": "Intermediate", "tags": ["Synchronize playlist edits when tracks can repeat", "Case studies"], "prerequisites": "Version checks, ordered lists and replay", "related": ["case-docs", "hld-cqrs", "hld-cdn"], "sources": {"Spotify · Playlists": "https://developer.spotify.com/documentation/web-api/concepts/playlists", "IETF · RFC8216": "https://www.rfc-editor.org/rfc/rfc8216.html"}, "date": "2027-01-01"}

## Synchronize playlist edits when tracks can repeat

A listener adds the same track twice to a running playlist, once at the beginning and once after a rest interval. A desktop removes the later copy while an offline phone moves it. Referring only to the track ID makes the intended occurrence ambiguous. Referring to a numeric index is also unsafe because a new item may have shifted the list.

Spotify's public developer material discusses playlist snapshots. This hypothetical interview case centers on collaborative playlist order and version-aware writes. It uses synthetic item IDs and has no audio content. Licensing, recommendation training and media acquisition are separate responsibilities. A playlist stores references and order. Playback eligibility can change independently by region and account.

```dot
"Playlist A B A" -> "Remove track A"
"Remove track A" -> "First occurrence"
"Remove track A" -> "Last occurrence"
"First occurrence" -> "Ambiguous intent"
"Last occurrence" -> "Ambiguous intent"
```

## Give each occurrence an identity

Store `playlist(id,owner,revision)` and `entry(playlist,entryId,trackId,orderKey)`. `GET /playlists/P` returns ordered entry IDs and a snapshot revision. `POST /playlists/P/changes` carries a unique operation ID, expected revision and an action such as moving entry e3 before e1. Check current collaborator permission and the expected revision in the same mutation boundary. Record a matching retry's original outcome.

On a stale base, retrieve the current snapshot. An application can retry an unambiguous move when both source and anchor still exist and the user intent remains valid. A removed entry deserves an explicit conflict. Do not silently change a different occurrence. A per-playlist event stream informs connected devices and a snapshot restores a client that misses earlier changes.

For playback read the chosen entry, resolve current catalog eligibility and obtain authorized delivery metadata from a separate service. Keep position and queue state scoped to the user's active session. A collaborator's playlist change need not abruptly replace the listener's currently playing queue.

```dot
"Client snapshot" -> "Entry-based command"
"Entry-based command" -> "Revision check"
"Revision check" -> "Apply and advance"
"Revision check" -> "Refresh on conflict"
"Apply and advance" -> "Notify other devices"
"Notify other devices" -> "Resolve playable items"
```

## Worked example

At 15,000 playlist page requests/s and 50 entries of 160 bytes each, metadata egress reaches 120 MB/s. One hundred million playlists with 80 entries each at 64 bytes per entry need 512 GB before indexes and history. At 1,000 edits/s peak, a 120-byte change stream produces 120 KB/s before fan-out. Sharding by playlist keeps one list's revision local.

The program models one serialized list and three stable occurrences. It moves only the last A, retries a command whose result was lost and handles an older removal request by asking for a new revision.

## Implementation

Save as `case-spotify.py` and run `python case-spotify.py` with Python 3.11 or newer.

```python
class Playlist:
    def __init__(self):
        self.rows = [("e1", "A"), ("e2", "B"), ("e3", "A")]
        self.rev = 1
        self.results = {}

    def change(self, op, expected, entry, before=None):
        body = expected, entry, before
        if op in self.results:
            prior, result = self.results[op]
            if prior != body:
                raise ValueError("different command")
            return result
        if expected != self.rev:
            raise ValueError("refresh")
        updated = self.rows.copy()
        ids = [key for key, _ in updated]
        if entry not in ids or before == entry:
            raise ValueError("invalid entry")
        row = updated.pop(ids.index(entry))
        if before is not None:
            positions = [key for key, _ in updated]
            if before not in positions:
                raise ValueError("missing anchor")
            updated.insert(positions.index(before), row)
        self.rows = updated
        self.rev += 1
        self.results[op] = body, self.rev
        return self.rev

playlist = Playlist()
assert playlist.change("m", 1, "e3", "e1") == 2
assert playlist.change("m", 1, "e3", "e1") == 2
print(playlist.rows)
try:
    playlist.change("d", 1, "e1")
except ValueError as error:
    print(error)
playlist.change("d2", 2, "e1")
assert playlist.rows == [("e3", "A"), ("e2", "B")]
print(playlist.rev, playlist.rows)
```

```text
[('e3', 'A'), ('e1', 'A'), ('e2', 'B')]
refresh
3 [('e3', 'A'), ('e2', 'B')]
```

## Reading the result

The move places e3 before e1 and advances once. The old removal cannot be applied at revision one. After refresh, removing e1 leaves e3 intact. In this API a missing anchor argument means removal. A supplied but unknown anchor is rejected before publishing any partial list. Copying and searching an n-item list takes linear time and space.

Long playlists can use ordered keys between neighbors with occasional rebalancing. Monitor revision conflicts, change delivery delay and unavailable track references. Recheck collaboration permissions before mutations and private reads. A single-owner playlist can often avoid a complex automatic merge policy.

## Interview questions

### Why keep a duplicate track instead of deduplicating the list?

A repeated track can represent an intentional second occurrence. Each occurrence needs its own identity and order.

### What happens if an anchor disappears between refresh and retry?

Compare the new revision again and reject the missing anchor. Appending automatically would invent a different placement.

### How could a device resume playback after a playlist edit?

Store the chosen queue snapshot, occurrence ID and playback position. Resolve current eligibility before resuming and define a fallback when the occurrence is unavailable.

## Revision

Separate catalog identity, playlist occurrence and playback session. Make edits versioned and idempotent, and preserve the user's intended occurrence.
