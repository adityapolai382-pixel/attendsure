# Upasthiti

**Attendance that can't be proxied or quietly edited.** Students check in by scanning a code that changes every ten seconds. Each check-in is signed by a key that lives only on the student's phone, every class is sealed into a hash-chained record when it ends, and a few names are drawn at random for a quick roll call. It works without internet, and it never stores anyone's face.

*Upasthiti* (उपस्थिति) means "presence" in Hindi and Odia. This repository started life as **AttendSure**.

<p>
  <img src="docs/assets/teacher-live.jpg" alt="Teacher's screen during check-in: a rotating QR code on the left, the live list of students who have checked in on the right" width="62%">
  <img src="docs/assets/student-phone.jpg" alt="Student's phone: attendance per class with how many more classes they can miss and stay above 75%" width="30%">
</p>

## Why this exists

Most attendance apps trust one signal: a face, a static QR code, a roll number, a GPS fence. Each has a cheap way around it, and in Indian classrooms people use all of them, because exam eligibility (the 75% rule), mid-day meals and salaries depend on the number. A photo of the QR goes round WhatsApp; a friend types your roll number; a clerk rounds a register up to 40.

Upasthiti doesn't try to make cheating impossible. It makes it a bad bet:

| Layer | What it stops |
|---|---|
| **A code that rotates every 10 s** (HMAC of the time slot) | Photos and links forwarded to someone at home |
| **A signing key per phone** (ECDSA P-256, non-extractable) | A friend checking in for you from *their* phone |
| **Random roll call after class**, drawn by a commit-and-reveal the teacher can't steer | Handing your phone to a friend in class |
| **An append-only, hash-chained register** that the database itself refuses to edit | Anyone, including admins, rewriting the record later |
| **Parents confirm each month by SMS**, disputes go to the district, not the school | A school inflating counts for mid-day meal funds |
| **Statistical tests** on reported counts | Numbers that were typed in, not counted |

## Try it

Requires Node 20 or newer. No database to install: development runs real PostgreSQL compiled to WebAssembly ([PGlite](https://pglite.dev)), seeded with a fictional college and primary school.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose **Try the demo**. Demo mode shows the sign-in code on screen instead of emailing it.

| Account | What to try |
|---|---|
| Dr. Debabrata Jena, teacher | Start CSE-401, put the code on the projector, add simulated classmates, close and seal, run the roll call |
| Rohan Mishra, student | Set up your phone, then scan the teacher's code (use your real phone, or a private window and "paste a check-in link") |
| Minati Behera, primary-school teacher | Take a register: tap absentees, enter the headcount, see the reconciliation |
| Prof. Sasmita Rath, head of department | Decide appeals and phone changes, see who is below 75% |
| Sujata Nayak, district auditor | Parent complaints, statistical warnings, surprise inspections |
| A parent's SMS link | Confirm or dispute a month, in English, Hindi or Odia |

To see a forwarded code fail, use **Copy this code as a link** on the teacher's screen and open it as the student 30 seconds later.

## How it works

```
Teacher's screen                         Student's phone                        Server
──────────────────                       ───────────────                        ──────
gets K_s for this class only
every 10 s shows
  QR = /c/{session}?s={slot}&t={HMAC(K_s, slot)}
                         ── scan ──▶     signs {session, student, device,
                                          slot, token, nonce} with its
                                          non-extractable key
                                                       ── claim ──▶            checks token for that slot,
                                                                               the signature, enrolment, one
                                                                               claim per student and per phone,
                                                                               then appends it to the chain
close check-in                                                                 seal: root = last hash,
                                                                               reveal salt, draw ~10% for roll
                                                                               call, sign the seal
call the drawn names, tap Here / Not here                                      append each result to the chain
```

The full message formats, constants and verification rules are in **[docs/protocol.md](docs/protocol.md)**.

### Why random roll calls are enough

If a fraction *p* of each class is called and you proxy *n* times, you're caught at least once with probability 1 − (1 − *p*)<sup>*n*</sup>. The simulator (`npm run sim`) checks that against the server's real sampling rule:

<img src="docs/assets/catch-rate.svg" alt="Chance a proxy is caught at least once rises with the number of proxied classes: at 10% checked, about 62% after 10 and 86% after 20" width="720">

| Names called per class | 5 proxies | 10 proxies | 20 proxies |
|---|---|---|---|
| 5% (3 of 54) | 25% | 43% | 68% |
| **10% (5 of 54)** | **39%** | **62%** | **86%** |
| 20% (11 of 54) | 68% | 90% | 99% |

Over a 40-class term, a student who skips half their classes and has a friend check in each time is caught in **85%** of simulated terms, on average by the 14th class. The same student is never caught by a static QR code or a roll-number form.

The simulator also surfaced a trade-off: the roll call is capped at 8 names so it stays under a minute, which pulls the effective rate in a 120-seat hall down to 7% (79% caught within 20 proxies). That's a deliberate choice; see [decision 7](docs/decisions.md#7-roll-call-size-10-at-least-1-at-most-8).

### Offline

The teacher's screen derives the code locally, so it keeps rotating with no signal. A student phone that's offline signs the check-in anyway and keeps it in IndexedDB; a service worker serves a tiny static page for check-in links even when nothing else loads. Queued check-ins sync when the phone is back online. An offline check-in can't prove it was fresh, so the protocol compensates: **every offline check-in is automatically added to the roll call.**

### Primary schools

Children don't have phones, so the teacher counts heads (typed, or by tapping heads on a photo that never leaves the device) and taps the few who are absent. If the register and the headcount differ by more than 2, the teacher must recount or explain. The mid-day meal count comes from the same sealed record. Children are counted, never identified.

## Security, briefly

- **Records can't be edited, even by someone with database access.** A trigger rejects `UPDATE`, `DELETE` and `TRUNCATE` on `attendance_events` and refuses rows that don't link to their parent. Every change is a new event with a name and a reason.
- **Anyone can check a record without trusting the server.** Download a sealed class as JSON and open `/verify`; it recomputes every hash, the seal signature and the roll-call draw in the browser.
- **Secrets are never stored in a usable form.** Session cookies, OTPs and guardian links are stored only as hashes. Guardian phone numbers and server keys are encrypted with AES-256-GCM, bound to their row.
- **Each role sees only what it needs.** Teachers act only on their own classes. Appeals are decided by the head of department, not the teacher who took the attendance. Parent complaints go only to the district auditor.
- **Requests are checked at the edge.** A per-request CSP nonce, Origin checks on every state-changing call, `SameSite` + `__Host-` cookies, database-backed rate limits, and a Permissions-Policy that turns geolocation off.

Details: [docs/security.md](docs/security.md) · threats and their limits: [docs/threat-model.md](docs/threat-model.md)

<img src="docs/assets/verify-tamper.jpg" alt="The verifier flags record #23 after one entry was edited to mark an absent student present" width="62%"> <img src="docs/assets/guardian-hi.jpg" alt="A parent's monthly summary in Hindi with Yes and No buttons" width="24%">

## Stack

| | |
|---|---|
| App | Next.js 14 (App Router), React 18, TypeScript strict, Tailwind CSS |
| Data | PostgreSQL via Drizzle ORM; PGlite for development and tests |
| Crypto | Web Crypto API only: HMAC-SHA256, ECDSA P-256, SHA-256, AES-256-GCM, HKDF. The same protocol code runs in the browser and on the server |
| Offline | IndexedDB (Dexie), a hand-written service worker |
| Validation | Zod at every API boundary |
| Tests | Vitest: protocol, statistics, the claim/seal flow against a real database, and a full verification of every seeded class |

The whole client bundle avoids heavy dependencies: no chart library, no animation library, and the QR decoder is loaded only on browsers without a built-in `BarcodeDetector`.

## Project layout

```
src/
  lib/protocol/        tokens, claims, hash chain, sampling, seal + verifier (isomorphic)
  lib/stats/           chi-square and variance tamper tests
  lib/server/          db, auth, rate limits, encryption at rest, keys
    services/          sessions (open/claim/seal/spot-check/register), devices, appeals,
                       guardian audit, anomalies, dashboard queries, demo seed
  lib/client/          device key + offline queue (IndexedDB), API client
  app/                 pages (/, /signin, /app/*, /c/[id], /g/[token], /verify) and /api routes
  components/          UI primitives and the session screens
drizzle/               SQL migrations, including the append-only triggers
public/                service worker and the offline check-in page
sim/                   spot-check simulator
tests/                 Vitest suites
docs/                  protocol, threat model, security, decisions, PRD, original design brief
```

Architecture, data model and request flows: **[ARCHITECTURE.md](ARCHITECTURE.md)**

## Scripts

```bash
npm run dev          # local app with PGlite and demo data
npm test             # 42 tests, ~20 s
npm run typecheck
npm run lint
npm run sim          # regenerate the catch-rate table and chart
npm run db:generate  # new migration after a schema change
npm run db:reset     # delete the local database (re-seeds on next start)
npm run keygen       # a fresh UPASTHITI_MASTER_KEY
```

## Deploying

Set `DATABASE_URL` to any PostgreSQL 14+ database (Neon, Supabase, RDS), `UPASTHITI_MASTER_KEY` (from `npm run keygen`) and `CRON_SECRET`. Migrations run on start; `vercel.json` schedules the nightly job. See [.env.example](.env.example). Sign-in codes and guardian SMS need an email and SMS provider; until one is configured, messages go to the `outbox` table.

## How this project grew

1. **AttendSure.** The first version was a Django app that marked attendance with face recognition. Rebuilding it made the real problem clear: it trusted a single signal, and it needed every student's face stored on a server.
2. **The redesign on paper.** Before writing code again I wrote the threat model: who actually cheats (students, proxy rackets, absentee teachers, data-entry middlemen), and what each would do against each kind of system. I studied an open BLE attendance project and listed ten concrete gaps in it. That brief is kept as it was in [docs/UPASTHITI_ARCHITECTURE.md](docs/UPASTHITI_ARCHITECTURE.md).
3. **A front-end prototype** of every role, with the crypto running in the browser.
4. **This version.** A real backend: event-sourced, append-only storage; device enrolment and approval; server-verified claims; commit-and-reveal roll calls; an offline path that doesn't become a loophole; guardian audits; tamper statistics; a simulator; and tests for each rule. Along the way I found and fixed a bug in the prototype's own verifier, which checked that the links between records were intact but never recomputed a record's hash, so a quietly edited status went unnoticed.

Each significant choice, and what I rejected, is in **[docs/decisions.md](docs/decisions.md)**.

## Known limits

- **Relays.** A group with real-time relay hardware, or a friend in the room forwarding the live code within seconds, can still get a check-in through. The roll call makes that a gamble, not a free pass.
- **Web, not Bluetooth.** Browsers can't broadcast Bluetooth, so proximity here means "saw the screen in the last ~20 seconds". A Capacitor shell with a native BLE beacon is the next step.
- **Device keys are browser-bound, not hardware-bound.** Clearing site data removes the key (the student then requests a phone change). Hardware-backed keys need the native shell.
- **Providers.** Sign-in codes and guardian SMS need an email and SMS provider; until one is configured, messages are only written to the database.
- **No field data yet.** Every number above comes from the simulator. A pilot with consenting volunteers is the next milestone, and the demo's people and institutions are fictional.

## Credits

The BLE reference studied in the redesign is [prettyirrelevant/final-year-project](https://github.com/prettyirrelevant/final-year-project). Its code has no licence, so none was copied; its gaps are listed in the design brief.

## Licence

MIT. See [LICENSE](LICENSE).
