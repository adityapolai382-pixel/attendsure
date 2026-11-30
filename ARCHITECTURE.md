# Architecture

This document describes how Upasthiti is built: the components, where trust lives, the data model and the main request flows. The wire formats and verification rules are specified separately in [docs/protocol.md](docs/protocol.md); the reasons behind the choices are in [docs/decisions.md](docs/decisions.md).

## 1. Shape of the system

```mermaid
flowchart LR
  subgraph Room["Classroom (may have no internet)"]
    T["Teacher's screen<br/>derives rotating code from K_s"]
    S["Student phone<br/>non-extractable P-256 key<br/>IndexedDB queue + service worker"]
    T -- "QR: /c/{session}?s={slot}&t={token}" --> S
  end

  subgraph Server["Next.js server (route handlers + server components)"]
    API["/api/* (Zod-validated)"]
    SVC["Services<br/>sessions · devices · appeals · guardian · anomalies"]
    KEYS["Keys<br/>teacher roots (encrypted) · seal key (encrypted)"]
    API --> SVC --> KEYS
  end

  DB[("PostgreSQL<br/>attendance_events: append-only, hash-chained<br/>attendance_marks: read model")]
  SVC --> DB

  S -- "signed claim (now, or queued and sent later)" --> API
  T -- "open / close / roll-call results" --> API
  HOD["Head of department"] -- "appeals, phone changes" --> API
  P["Parent (SMS link)"] -- "confirm / dispute" --> API
  A["District auditor"] -- "disputes, warnings, inspections" --> API
  V["Anyone with an exported log"] -. "verifies in browser, no server trust" .-> X["/verify"]
  CRON["Nightly cron"] -- "tamper tests, monthly SMS" --> API
```

One Next.js application serves the pages and the JSON API. There is no separate backend service: route handlers in `src/app/api` validate input with Zod, check the caller's role, and call plain functions in `src/lib/server/services`. Those functions take the database as an argument, so the same code is driven by HTTP, by the seed script and by the integration tests.

### Where trust sits

| Component | Trusted for | Not trusted for |
|---|---|---|
| Student's phone | Holding its own private key | Its clock, its claim of being offline, anything about other students |
| Teacher's screen | Displaying the code for one session (it holds K_s for that session only) | Choosing who is spot-checked, editing records |
| Server | Verifying claims, ordering events, signing seals | Being honest after the fact: exported logs can be checked without it |
| Database | Durability | Integrity: rows are hash-linked and a trigger blocks edits, so tampering is detectable rather than prevented by trust |
| School (teacher + head) | Running classes, deciding student appeals | Seeing or resolving parent disputes, which go to the district auditor |

## 2. Code map

```
src/lib/protocol/   Pure, isomorphic. Runs unchanged in browsers, Node and tests.
  encoding.ts       hex/base64url, canonical JSON, constant-time compare, random ids
  tokens.ts         slot maths, session-key derivation, rotating token, check-in URL
  claims.ts         claim message, device key generation, ECDSA sign/verify, JWK checks
  chain.ts          event body, hash function, full-chain verification
  sampling.ts       commitment to the salt, roll-call size, unbiased draw
  seal.ts           seal message, exported log format, end-to-end verifier

src/lib/stats/      Chi-square CDF (regularised incomplete gamma), heaping, variance,
                    identical-run and reconciliation tests

src/lib/server/     Server only (imports 'server-only').
  db/schema.ts      Drizzle schema, the single source for migrations
  db/index.ts       PostgreSQL (postgres.js) or PGlite, migrations, demo seeding
  crypto.ts         HKDF-derived keys, AES-256-GCM field encryption, keyed hashes
  keys.ts           teacher root keys and the seal-signing key
  auth.ts           session cookie, current user, role guards
  rate-limit.ts     fixed-window counter in Postgres
  access.ts         who may read or act on a session
  http.ts           route wrapper: JSON errors, Zod errors, body size limit
  services/         the domain (see below)

src/lib/client/     Browser only: API client, device key + offline queue (Dexie)
src/app/            Pages and API routes
src/components/     UI primitives (ui/) and session screens (session/)
public/             sw.js and the static offline check-in page
```

### Services

| Service | Responsibilities |
|---|---|
| `sessions.ts` | `openSession`, `submitClaim`, `closeSession` (seal + draw), `recordSpotCheck`, `submitRegister` (school mode), `appendCorrection`, `exportSession`, `liveView`. The only module that writes to `attendance_events`. |
| `devices.ts` | First-phone enrolment, change requests, approval (revokes the old key and activates the new one atomically) |
| `appeals.ts` | Students appeal absent/flagged records; heads of department decide; accepted appeals become `correction` events |
| `guardian.ts` | Monthly summaries per child, hashed link tokens, SMS through the notifier, confirm/dispute |
| `anomalies.ts` | Nightly tamper tests over `daily_counts`; surprise-inspection draw |
| `auth.ts` | OTP request/verify, session creation, lookup with sliding expiry |
| `queries.ts`, `session-view.ts` | Read models for each dashboard, including the 75% eligibility maths |
| `demo.ts`, `seed.ts` | Simulated classmates (keys derived, never stored) and fictional history generated through the real services |

## 3. Data model

```mermaid
erDiagram
  INSTITUTIONS ||--o{ USERS : employs
  INSTITUTIONS ||--o{ STUDENTS : enrols
  INSTITUTIONS ||--o{ CLASSES : runs
  USERS ||--o| STUDENTS : "is (college)"
  USERS ||--o| TEACHER_KEYS : "root key"
  CLASSES ||--o{ ENROLLMENTS : has
  STUDENTS ||--o{ ENROLLMENTS : in
  STUDENTS ||--o{ DEVICES : "one active"
  STUDENTS ||--o{ DEVICE_REQUESTS : asks
  CLASSES ||--o{ SESSIONS : holds
  SESSIONS ||--o{ ATTENDANCE_EVENTS : "hash chain"
  SESSIONS ||--o{ ATTENDANCE_MARKS : "read model"
  SESSIONS ||--o{ APPEALS : about
  SESSIONS ||--o{ INSPECTIONS : drawn
  STUDENTS ||--o{ GUARDIAN_SUMMARIES : monthly
  GUARDIAN_SUMMARIES ||--o| DISPUTES : raises
  INSTITUTIONS ||--o{ DAILY_COUNTS : reports
  INSTITUTIONS ||--o{ ANOMALIES : flagged

  ATTENDANCE_EVENTS {
    text session_id PK
    int seq PK
    text type "open | claim | register | seal | spot_check | correction"
    text subject_id "student, if any"
    text device_id
    text actor_id
    text at "ISO string, hashed verbatim"
    jsonb payload
    text prev_hash
    text hash
  }
  ATTENDANCE_MARKS {
    text session_id PK
    text student_id PK
    text status "present | absent | flagged"
    int confidence
    bool deferred
    bool late
    bool sampled
    text check_result
    bool corrected
  }
  SESSIONS {
    text id PK "10-char code in the QR"
    text status "open | sealed"
    bigint opened_slot
    bigint closed_slot
    text salt_hex "secret until sealed"
    text sample_commit
    int head_seq
    text head_hash
    text sealed_root
    timestamptz sync_deadline
  }
```

**Source of truth vs read model.** `attendance_events` is the record. `attendance_marks` is derived from it, so a dashboard can show "present, checked at roll call, corrected on appeal" without replaying chains. If the two ever disagreed, the events win, and the marks can be rebuilt.

**Constraints that encode rules** (so a bug can't bypass them):

| Rule | Enforced by |
|---|---|
| One claim per student per session | partial unique index `events_claim_student_uq` |
| One claim per phone per session | partial unique index `events_claim_device_uq` |
| One roll-call result per student per session | partial unique index `events_spot_check_uq` |
| One active phone per student | partial unique index `devices_one_active_uq` |
| One pending phone change per student | partial unique index `device_requests_one_pending_uq` |
| One open session per class | partial unique index `sessions_one_open_per_class_uq` |
| Events are never changed or removed | `BEFORE UPDATE OR DELETE` and `BEFORE TRUNCATE` triggers |
| Each event links to its parent | `BEFORE INSERT` trigger comparing `prev_hash` with the parent's `hash` |
| Hashes look like hashes | `CHECK (hash ~ '^[0-9a-f]{64}$' …)` |

**Personal data stays out of the chain.** Event bodies carry opaque ids. Names live in `students`/`users`; guardian phone numbers are encrypted. Erasing a person means blanking those rows, and every hash still verifies.

## 4. Request flows

### Check-in

```mermaid
sequenceDiagram
  participant T as Teacher's screen
  participant P as Student phone
  participant API as /api/sessions/:id/claims
  participant DB as Postgres

  T->>API: GET /key (owner only)
  API-->>T: K_s = HMAC(K_teacher, id), slotSeconds, serverTime
  loop every 10 s
    T->>T: token = HMAC(K_s, slot)[0..8], draw QR
  end
  P->>P: scan → /c/:id?s&t, sign claim with device key
  P->>API: { deviceId, slot, token, nonce, deviceTime, signature, deferred }
  API->>API: rate limit, Zod, timing window, enrolment, active device,<br/>token = HMAC(K_s, slot)?, ECDSA verify
  API->>DB: BEGIN; SELECT session FOR UPDATE; duplicate check;<br/>INSERT event (seq+1, prev=head); UPDATE head; UPSERT mark; COMMIT
  API-->>P: { seq, hash, at }
  T->>API: GET /live?since=seq (every 2 s)
```

The cheap, stateless checks happen before the transaction; anything that depends on session state (open or sealed, closed slot) is checked again under the row lock, so a claim racing the seal can't slip in on the wrong side of it.

### Seal and roll call

```mermaid
sequenceDiagram
  participant T as Teacher
  participant API as Server
  participant DB as Postgres
  Note over API,DB: at open: salt random, commit = H(salt) in the first event
  T->>API: POST /close
  API->>DB: lock session; read claims
  API->>API: root = head hash<br/>sample = draw(root, salt, on-time claimants, ~10%)<br/>deferred = all offline claimants<br/>sig = ECDSA(seal key, seal message)
  API->>DB: append seal event {root, count, salt, sample, deferred, sig};<br/>absent marks for the rest; status = sealed
  API-->>T: names to call
  T->>API: POST /spot-checks {studentId, present|absent}
  API->>DB: append spot_check event; mark present (checked) or flagged
```

### School register

Open session, then `POST /register {headcount, absentIds, meals, note?}`. In one transaction the server checks the absentees are on the roll, that the register is within ±2 of the headcount (or a note explains why), that meals ≤ present, then appends a `register` event, seals, writes marks for every child, and upserts that day's row in `daily_counts` for the tamper tests.

### Guardian audit

The nightly cron, on the last day of a month, creates one summary per child: days present, school days, meals. Each summary gets an 18-byte random link token; only its SHA-256 is stored. The SMS goes out through the notifier. `/g/{token}` shows the summary in the parent's language; a dispute creates a row visible only to the auditor role.

## 5. Front end

- **Server components by default.** Dashboards query the database directly in server components, so data doesn't make a round trip through a client-side fetch; client components are limited to things that need the browser (the rotating code, the scanner, device keys, forms).
- **Design.** A small set of primitives (`components/ui`): Button, Card, Badge, Notice, Meter, Stat, form fields. One accent colour, neutral surfaces, system light/dark via CSS variables, Geist served locally. Technical details (hashes, signatures) sit behind a "Technical details" disclosure instead of on the main screen.
- **Accessibility.** Skip link, visible focus rings, labelled controls, `aria-live` for the check-in count and verifier results, `aria-pressed` on the register toggles, `role="meter"` for progress, reduced-motion respected, contrast at WCAG AA.
- **Weight.** No chart, animation or state-management libraries. jsQR loads only where `BarcodeDetector` is missing.

## 6. Offline design

| Piece | Behaviour without a connection |
|---|---|
| Teacher's screen | Keeps rotating: K_s is cached in `sessionStorage` and the server clock offset is applied locally |
| Student opening a check-in link | `sw.js` serves `/offline-checkin.html`, a static page whose script reads the device key from IndexedDB, signs, and queues |
| Student already in the app | `CheckInFlow` signs and, on a network error, queues |
| Sync | `QueueFlusher` sends queued claims with `deferred: true` on load and on the `online` event |
| Server | Accepts deferred claims while the session is open, and after the seal until `sync_deadline` (72 h) if their slot is before the close. Deferred claims are always in the roll call; late ones show up for the teacher to confirm |

## 7. Deployment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `postgres://…` for production. Unset uses PGlite at `.data/pglite`; `memory://` is for tests |
| `UPASTHITI_MASTER_KEY` | 32 random bytes, base64. Required in production. Derives every encryption and keyed-hash key |
| `CRON_SECRET` | Bearer token for `/api/cron/nightly` |
| `DEMO_MODE` | `true` to seed fictional data and show sign-in codes on screen |
| `PUBLIC_ORIGIN` | Origin used in SMS links |
| `AUTO_MIGRATE` | `false` to skip migrations at start-up (run them in CI instead) |

`vercel.json` schedules the nightly job. PGlite is for a single long-running process (local development, a small self-hosted pilot); serverless deployments should use hosted PostgreSQL.
