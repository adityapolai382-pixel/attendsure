# Protocol, version 1

This is the contract between the teacher's screen, the student's phone, the server and anyone verifying a log. The reference implementation is `src/lib/protocol/`, which runs unchanged in browsers and on the server. Everything uses the Web Crypto API.

Notation: `‖` is string concatenation, `|` is a literal pipe character used as a field separator, `b64u` is unpadded base64url, `H` is SHA-256 rendered as 64 lowercase hex characters.

## 1. Constants

| Name | Value | Why |
|---|---|---|
| `SLOT_SECONDS` | 10 | Long enough for a phone's camera app to hand the link to the browser on a budget phone; short enough that a forwarded photo is usually stale on arrival |
| `MAX_ONLINE_LAG_SLOTS` | 2 | The code on screen plus one grace slot: an online claim must arrive within ~20–30 s of the code it carries |
| `SYNC_WINDOW` | 72 h | How long after the seal an offline-queued claim can still arrive |
| Sample fraction / min / max | 10% / 1 / 8 | About half a minute of roll call in any class size |
| Token length | 8 bytes (11 b64u chars) | Fits a BLE advertisement in a future native beacon; 64 bits is far beyond online guessing within a 10 s window |

## 2. Keys

| Key | Where it lives | Derivation |
|---|---|---|
| `K_teacher` | Server only, AES-GCM encrypted at rest | 32 random bytes per teacher |
| `K_s` | Server; given to the teacher's screen for one open session | `HMAC-SHA256(K_teacher, "upasthiti/session/v1|" ‖ sessionId)` |
| Device key | Student's browser, IndexedDB, `extractable: false` | ECDSA P-256, generated on the phone; the public JWK is enrolled |
| Seal key | Server, private half AES-GCM encrypted | ECDSA P-256; public JWK published at `/api/keys` and in every export |

A leaked `K_s` lets someone produce codes for one class. A leaked device key lets someone check in as one student. Neither reveals anything else.

## 3. The rotating code

```
slot   = floor(unixMillis / (SLOT_SECONDS × 1000))
token  = b64u( HMAC-SHA256(K_s, uint64_be(slot))[0..8] )
QR     = {origin}/c/{sessionId}?s={slot}&t={token}
```

The QR is a plain HTTPS link so that any phone camera app can open it, not only ours. `sessionId` is 10 characters from an alphabet without look-alike characters (`2-9a-hjkmnp-z`).

## 4. Claim

The phone builds and signs:

```
message = "upasthiti/claim/v1" | sessionId | studentId | deviceId | slot | token | nonce | deviceTime
signature = b64u( ECDSA-P256-SHA256(deviceKey, UTF-8(message)) )     -- 64-byte IEEE P1363 form, 86 chars
```

`nonce` is 12 random bytes (b64u). `deviceTime` is informational only: freshness comes from the token, never from the phone's clock.

`POST /api/sessions/{sessionId}/claims` with `{deviceId, slot, token, nonce, deviceTime, signature, deferred}`. The server derives `studentId` from the authenticated account; a phone can't claim for someone else even by editing the request.

### Server checks, in order

1. Authenticated as a student; rate limit 30 claims per minute per account.
2. Body shape (Zod): token is 11 b64u chars, signature 86, nonce 16–43.
3. Session exists and is in college mode.
4. **Timing** (`current = slot(now)`):
   - `slot ≥ openedSlot` and `slot ≤ current + 1`;
   - if the session is open and `deferred` is false: `current − slot ≤ MAX_ONLINE_LAG_SLOTS`, else `410 code_expired`;
   - if the session is sealed: only `deferred` claims with `slot ≤ closedSlot` and `now ≤ syncDeadline`, else `409 session_closed`.
5. The student is enrolled in the class.
6. `deviceId` is this student's **active** device.
7. `token` equals `HMAC(K_s, slot)[0..8]` (constant-time compare).
8. The signature verifies against the device's enrolled public key.
9. Under a row lock on the session: no earlier claim by this student **or** this device (then the unique indexes as a backstop); re-run step 4 against the locked row; append the event.

### What the claim event records

`payload = {slot, token, nonce, deviceTime, signature, lagSlots, deferred, late}`. Keeping the signature in the chain means an auditor can re-verify every claim against the enrolled public keys, not just trust that the server did.

## 5. The chain

Every session is one chain. Event types: `open`, `claim`, `register`, `seal`, `spot_check`, `correction`.

```
body_i = { seq, type, sessionId, subjectId, deviceId, actorId, at, payload }
h_0    = "0" × 64
h_i    = H( h_{i-1} ‖ "\n" ‖ canonicalJson(body_i) )
```

`canonicalJson` sorts object keys recursively, emits no whitespace, drops `undefined` and rejects non-finite numbers. `at` is stored as text exactly as hashed, so a database round trip can never change the bytes.

**Verification recomputes every hash from the body.** Checking only that `prev_hash` matches the previous `hash` is not enough: an edited body with its old hash left in place would pass. (The first prototype of this project had exactly that bug.)

## 6. Roll-call draw (commit and reveal)

At **open** the server picks `salt` (16 random bytes, hex) and puts `sampleCommit = H("upasthiti/commit/v1|" ‖ salt)` in the `open` event. The salt itself is not revealed to anyone, the teacher included.

At **seal**:

```
root     = hash of the last event before the seal
count    = number of events before the seal
onTime   = sorted, de-duplicated studentIds of non-deferred claims
k        = clamp(round(0.1 × |onTime|), 1, 8), at most |onTime|
stream_j = H("upasthiti/sample/v1|" ‖ root ‖ "|" ‖ salt ‖ "|" ‖ j)   → 8 × uint32 big-endian each
sample   = first k of a partial Fisher–Yates shuffle of onTime,
           using rejection sampling on the uint32 stream (no modulo bias), then sorted
deferred = sorted studentIds of deferred claims (always checked)
```

Why both inputs matter:

- `root` depends on every claim, so the draw can't be computed before check-in closes.
- `salt` is secret until the seal, so even someone watching the chain grow (or choosing *when* to close) can't predict the draw.
- The commitment in the first event stops the server from trying salts until it gets a sample it likes.

## 7. Seal

```
message   = "upasthiti/seal/v1" | sessionId | count | root | salt | sample(,) | deferred(,) | presentCount | enrolled | closedSlot
signature = b64u( ECDSA-P256-SHA256(sealKey, message) )
payload   = { root, count, saltHex, sample, deferred, presentCount, enrolled, closedSlot, keyId, signature }
```

After the seal, `spot_check` and `correction` events continue the same chain.

## 8. School register

`register` payload: `{headcount, presentCount, absent: [sorted ids], meals, reconciled, note}`. The server refuses a register whose present count differs from the headcount by more than 2 unless a note is given, and refuses `meals > presentCount`. It is followed immediately by a seal with an empty sample.

## 9. Exported log and verification

`GET /api/sessions/{id}/export` (teacher, head of department of that institution, or auditor):

```json
{
  "format": "upasthiti-session-log/v1",
  "session": { "id", "classCode", "classTitle", "institution", "mode", "slotSeconds", "status" },
  "events": [ { "seq", "type", "sessionId", "subjectId", "deviceId", "actorId", "at", "payload", "prevHash", "hash" } ],
  "serverKey": { "keyId", "publicJwk" },
  "roster": { "<studentId>": { "name", "rollNo" } }
}
```

`roster` is outside the chain so personal data can be removed without breaking verification. The verifier (`verifyExport`, used by `/verify` in the browser and `POST /api/verify`) checks:

1. every event's `seq` is consecutive, its `prevHash` is the previous hash, and its `hash` recomputes from its body;
2. the first event is `open`;
3. the seal's `root` is the hash of the event before it and `count` matches;
4. `H("upasthiti/commit/v1|" ‖ saltHex)` equals the commitment in the `open` event;
5. for college sessions (mode read from the hashed `open` event, not the unhashed header), the sample and deferred lists are exactly what §6 produces;
6. the seal signature verifies under `serverKey`.

## 10. Versioning

Every signed or hashed string starts with a domain tag (`upasthiti/claim/v1`, `…/session/v1`, `…/commit/v1`, `…/sample/v1`, `…/seal/v1`). A future v2 changes the tag, so a v1 signature can never be replayed as a v2 message, and old logs stay verifiable.
