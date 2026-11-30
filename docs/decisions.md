# Design decisions

Short records of the choices that shaped Upasthiti: what was decided, what else was considered, and what it costs. Newer decisions are at the bottom.

---

## 1. Several weak signals instead of one strong one

**Context.** AttendSure v1 recognised faces. Every single-signal design has one cheap bypass: a photo for faces, a screenshot for static QR, a mock-location app for GPS, a cloned UUID for a Bluetooth beacon.

**Decision.** Combine a short-lived proximity code, a per-phone signing key and random human checks, and keep evidence that can't be edited afterwards. Accept that cheating is possible; make it expensive and likely to be caught.

**Rejected.** Better face recognition with liveness: slow for 60+ students, needs a biometric database of everyone (children included), and still fails in poor light.

**Cost.** A teacher spends about 30 seconds per class calling names.

## 2. Web first, with a rotating QR code standing in for Bluetooth

**Context.** The ideal proximity signal is a BLE beacon from the teacher's phone. Browsers can scan for Bluetooth devices but cannot advertise.

**Decision.** Ship as a web app with a rotating QR code. Keep the token at 8 bytes so it fits a BLE advertisement unchanged, and put a native beacon (Capacitor + Android) on the roadmap.

**Rejected.** Native-only: an app store install is a big ask for a whole class, and iOS restricts background advertising anyway. Near-ultrasound audio tokens: interesting, but cheap speakers and microphones vary too much.

**Cost.** Proximity means "could see the screen recently", which is weaker than BLE signal strength.

## 3. The QR code is a plain HTTPS link

**Decision.** Encode `https://…/c/{session}?s={slot}&t={token}` rather than a custom payload, so the phone's own camera app opens the check-in directly. The in-app scanner is optional.

**Why.** One fewer step for students, and it works on phones where the in-app camera is blocked.

**Cost.** The token is visible in the URL. It expires in seconds, so that's acceptable, and the offline page knows how to read it.

## 4. 10-second slots, up to two slots of lag

**Context.** The prototype used 5 s. On a budget phone, the camera-app-to-browser hand-off plus page load can approach that on its own.

**Decision.** 10 s slots; online claims accepted for the current slot and the two before it (~20–30 s).

**Trade-off.** A longer window gives a friend on a call more time to forward a code. That attack is covered by the roll call either way, while failed honest check-ins would push teachers back to paper.

## 5. Non-extractable WebCrypto keys, not passkeys, for signing claims

**Context.** The original brief suggested WebAuthn passkeys.

**Decision.** Each phone generates an ECDSA P-256 key with `extractable: false` and stores the `CryptoKey` in IndexedDB. Page scripts can sign with it but nothing can read it out.

**Why not passkeys.** Synced passkeys follow the account across a student's devices (and a friend could be added to the account), which undermines "one phone per student". Passkey assertions are also tied to a WebAuthn challenge ceremony, not an arbitrary message we can sign offline and verify later.

**Cost.** The key isn't in secure hardware and disappears if site data is cleared; the student then requests a phone change. Passkeys remain a good fit for *sign-in*, which is separate.

## 6. The teacher's screen gets a per-session key, never the teacher's root key

**Decision.** `K_s = HMAC(K_teacher, sessionId)`, computed on the server and handed to the teacher's screen for one open session. The screen derives codes locally, so it keeps working offline.

**Why.** A teacher's laptop left open, or a leaked browser tab, exposes one class, not every class that teacher will ever run.

## 7. Roll-call size: 10%, at least 1, at most 8

**Decision.** `clamp(round(0.1 × present), 1, 8)`.

**Why.** Calling ~5 names in a class of 50 takes about 30 seconds. The simulator shows the cap's cost: in a 120-seat hall the effective rate drops to 7%, and a 20-time proxy is caught 79% of the time instead of 86%. Teachers in large halls can run two roll calls; the cap keeps the default honest about teacher time.

## 8. Commit and reveal for the draw

**Context.** The prototype seeded a linear congruential generator from the first 8 hex characters of the root hash. That has only 32 bits of seed, a weak generator, and anyone watching the chain can compute the draw as claims arrive and choose when to close.

**Decision.** A secret salt is committed (`H(salt)`) in the first event and revealed in the seal. The draw is a partial Fisher–Yates shuffle over a SHA-256 stream of `root | salt | counter`, with rejection sampling.

**Result.** Nobody can predict the draw before the seal, the server can't re-roll it afterwards, and any auditor can reproduce it from the export.

## 9. Offline claims are allowed, and always checked

**Context.** Classrooms in basements and villages lose signal. But an offline claim can't prove freshness: a forwarded code plus "I was offline" would bypass the timing rule.

**Decision.** Accept deferred claims (inside the session's slots, within 72 h), mark them, and put every one of them in that class's roll call. Late ones appear for the teacher to confirm at the next class.

**Why.** Availability for honest students without turning "offline" into a loophole. Claiming to be offline only guarantees you'll be checked.

## 10. Event sourcing with a database-enforced append-only log

**Decision.** One table of hash-chained events per session is the source of truth; `attendance_marks` is a read model. Triggers make the events table append-only and require each row to link to its parent.

**Rejected.** A mutable `attendance` table with an audit-log table beside it: the audit log is only as trustworthy as whoever can write to both.

**Cost.** Corrections need their own event type and UI (appeals). That cost is also the point.

## 11. Personal data never enters the chain

**Decision.** Events carry opaque ids. Names, roll numbers and guardian phones live in ordinary tables; exports carry names in a separate `roster` outside the hash.

**Why.** India's DPDP Act gives people the right to erasure, and tamper-evident logs are usually at odds with it. Here, erasing a person blanks two rows and every hash still verifies.

## 12. Separation of duties for corrections

**Decision.** Students appeal to the head of department, not the teacher who took the attendance. Parents' disputes go to the district auditor, not the school.

**Why.** The person who records a number, the person who approves changes to it, and the person whose budget depends on it should not be the same person.

## 13. PostgreSQL through Drizzle, with PGlite in development

**Decision.** One schema in TypeScript; SQL migrations generated from it; production on any PostgreSQL; development and tests on PGlite (PostgreSQL compiled to WebAssembly).

**Rejected.** SQLite for development: different SQL dialect, no `FOR UPDATE`, different trigger language, so tests would prove less. Docker Postgres: one more thing to install before `npm run dev`.

**Result.** The triggers, partial unique indexes and row locks the tests exercise are the ones production runs.

## 14. Email one-time codes for sign-in

**Decision.** No passwords. Institutional email plus a 6-digit code, then a 14-day session.

**Why.** Students share and reuse passwords, and password resets would be the support burden. Attendance itself is protected by the device key, so the account login doesn't have to carry that weight alone.

## 15. Heaping and variance tests, not Benford's law

**Decision.** Pearson χ² on terminal digits, a lower-tail χ² variance test against a binomial floor, runs of identical counts, and perfect register/headcount agreement.

**Why not Benford.** It needs values spanning orders of magnitude. Class counts sit between 30 and 60, so their leading digits are fixed by class size and Benford would flag honest schools.

**Why a binomial floor.** Real classes vary *more* than independent attendance predicts (illness and rain are shared), so "far below binomial variance" is a conservative definition of "too stable".

## 16. Counting heads without a model

**Decision.** The headcount is typed, or counted by tapping heads on a photo that never leaves the phone. No face detection.

**Rejected for now.** On-device face detection (MediaPipe): several megabytes to download on rural connections, poor accuracy on wide class photos, and it would still be biometric processing of children.

## 17. An app, not a brochure

**Context.** The prototype's front end was a long marketing page with a neo-brutalist look: thick borders, offset shadows, stamps, a WebGL constellation, eleven sections. It read like a product pitch, not a tool people use every day.

**Decision.** A one-screen landing page, then straight into the app. Neutral surfaces, one accent colour, system light and dark themes, plain-language labels ("Close check-in", not "Seal session log"), and cryptographic details behind a "Technical details" disclosure. GSAP, OGL, Recharts, confetti and Zustand were removed.

**Why.** Teachers use this for 30 seconds at the start of a lecture; parents may be reading their first web page in Odia. Calm and obvious beats impressive.

## 18. Fix: the verifier must recompute hashes

**Found.** The prototype's `verifyHashChain` only compared each block's `previousHash` with the block before it. Editing a record's status while leaving its stored hash alone passed verification.

**Fix.** Recompute every hash from the record's canonical body (`verifyChain`), and test exactly this case (`tests/protocol.test.ts`: "catches an edited record even when its stored hash is left alone").
