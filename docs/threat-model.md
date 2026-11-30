# Threat model

Attendance in India gates exam eligibility (the 75% rule), mid-day meals, scholarships and salaries, so the people who might fake it are not only students. This document lists who cheats, how, what stops them here, and what doesn't. The limits are written down on purpose.

## Who, and why

| Actor | Typical move | Motive |
|---|---|---|
| Student | A friend answers for them, or forwards the code | Stay above 75% without attending |
| Proxy racket | Paid "attendance management" for students who are elsewhere | Exam eligibility for "dummy" enrolments |
| Teacher | Marks friends present; chooses not to call some names | Favours, avoiding conflict |
| Data-entry middleman (headmaster, operator) | Inflates daily counts, adds ghost children | Mid-day meal grain and per-child grants |
| Someone with database access | Edits rows after the fact | Any of the above, after the event |
| Outsider | Phishing the sign-in, CSRF, script injection | Account takeover |

## Attacks and defences

| # | Attack | Defence | What's left |
|---|---|---|---|
| 1 | Type a friend's roll number into an app | There is no roll-number field. The server takes the student from the signed-in account, and the claim must be signed by that student's enrolled phone | — |
| 2 | Photograph the QR and send it to a friend at home | The code changes every 10 s; an online claim more than ~2 slots old is refused | A friend on a call who scans within seconds. Roll calls cover this (see below) |
| 3 | The friend at home claims to be "offline" to dodge the freshness check | Offline (deferred) claims are accepted, but **always** added to the roll call; after the seal they are flagged "synced after close" for the teacher to confirm | The friend must be in the room when names are called |
| 4 | Check in for a friend from your own phone | One claim per phone per session (service check + unique index); the device must belong to the student named in the claim | — |
| 5 | Register a second phone for a friend | One active device per student (unique index). A change needs a head of department's approval, and revokes the old key | Collusion with the approver |
| 6 | Hand your phone to a friend in class | Random roll call: ~10% of names, drawn after close, from a salt the server committed to at open | Not called that day: the odds are in the [README](../README.md#why-random-roll-calls-are-enough) |
| 7 | Teacher closes check-in at a moment when a friend won't be drawn | The draw uses a salt nobody sees until the seal; timing the close gives no information | — |
| 8 | Teacher marks a friend "Here" at roll call | The result is an attributed event in the chain | A colluding teacher. Mitigated by surprise inspections and guardian/student appeals, not solved |
| 9 | Replay yesterday's claim | Claims bind session, slot and nonce; one claim per student per session | — |
| 10 | Clone the "beacon" | Codes are HMACs under a per-session key; without `K_s` a clone can't produce valid tokens | — |
| 11 | Fake GPS | Location is never used, and the Permissions-Policy turns geolocation off | — |
| 12 | Edit a record in the database | Trigger blocks `UPDATE`/`DELETE`/`TRUNCATE`; inserts must link to their parent; anyone can recompute the chain from an export | A superuser can drop the trigger. The edit is then still detectable by recomputing hashes, and the seal signature pins the original root |
| 13 | Rewrite a whole chain consistently | Seals are signed with the server key, and any log already exported by a teacher, head of department or auditor pins the original root; each student also sees their own claim signature as a receipt | Compromise of the seal key plus the database. Mitigation: rotate keys, publish roots |
| 14 | Inflate a school's daily count | The register must agree with a headcount (±2 or a written note); parents confirm monthly by SMS; disputes bypass the school | A school that fakes both the headcount and the register. The tamper tests and inspections are aimed at this |
| 15 | Type in plausible numbers | Terminal-digit heaping (χ², 9 d.f.), too-low variance vs a binomial floor, identical runs, perfect reconciliation | A careful forger who adds noise. Statistics raise the cost; they don't prove guilt |
| 16 | Intercept a parent's complaint | Disputes are stored only for the auditor role; the school's screens never query them | — |
| 17 | Steal a session cookie with XSS | `HttpOnly` cookie, per-request nonce CSP with `strict-dynamic`, no inline scripts | — |
| 18 | CSRF | `SameSite=Lax`, plus the middleware rejects any state-changing `/api` call whose `Origin` isn't ours or whose `Sec-Fetch-Site` is `cross-site` | — |
| 19 | Guess a sign-in code | 6 digits, 10-minute expiry, 5 attempts per code, rate limits per email and per IP, codes stored only as HMACs | — |
| 20 | Discover who is enrolled via sign-in | `request-code` answers the same for unknown addresses (except in demo mode, which shows the code) | — |
| 21 | Leak a parent link through the Referer header | `Referrer-Policy: no-referrer` on `/g/*`; tokens are random 18-byte values stored only as hashes | — |

## Why spot-checks instead of verifying everyone

Verifying every student every class (a face scan, a fingerprint) takes 5–10 minutes for 60 students and builds a biometric database of everyone, including children. Checking a random tenth, with consequences, gives most of the deterrence at a fraction of the cost: a student who proxies 20 times is caught at least once 86% of the time. It's the logic of ticket inspection on Indian Railways.

## Known limits

- **Real-time relays.** A friend in the room streaming the code to someone outside defeats the freshness check. The roll call is the only defence.
- **Browser-bound keys.** Non-extractable WebCrypto keys can't be copied by page scripts, but they aren't in secure hardware and are lost if site data is cleared. A native shell with Android Keystore keys is the upgrade path.
- **Collusion between a teacher and the head of department** can approve a phone swap and mark the friend "Here". Inspections and parents are the external checks.
- **No device attestation.** A rooted phone running modified code can still only sign as its own student; it can't produce other students' signatures.
