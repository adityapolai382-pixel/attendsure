# Upasthiti: A Proof-of-Presence Attendance Architecture for India

> *"Proof of presence, not proof of face."*  
> For: **Aditya Polai** · written 28 Nov 2026 · working name **Upasthiti** (उपस्थिति, "attendance/presence"); rename it as you like.  
> Any language, any signal. This file gives the architecture, a reference repo, that repo's flaws, and the better technique that fixes them.

---

## 0. The core idea in one paragraph

Almost every attendance project on GitHub picks **one** signal (a face, a QR code, a Bluetooth beacon or GPS) and trusts it completely. So each one has a single cheap way to cheat: a photo, a WhatsApp-forwarded QR, a friend typing your roll number, a fake-GPS app.

**Upasthiti uses layered defences instead**:
- a cheap, fast, **cryptographic proximity proof** for everyone (a rotating Bluetooth token from the teacher's phone, with claims signed by a key locked inside each student's phone);
- **random spot-checks** on a few students per class, like a train ticket checker (TTE), instead of verifying everyone;
- **tamper-evident, offline-verifiable records** (signed and hash-chained, so they can be checked later even if they travelled through untrusted phones);
- **counting instead of identifying** wherever identity isn't needed (children, mid-day meals).

No extra hardware and no central face database, and it works offline.

The goal isn't "impossible to cheat" (nothing is). It's **making cheating cost more than attending**, and proving it with numbers.

---

## 1. Why India needs a different design

| Indian reality | What it breaks | Upasthiti's answer |
|---|---|---|
| Classes of 60–120 students | A face scan per student takes 5–10 minutes | Everyone checks in through Bluetooth in parallel in < 60 s; only ~10% get spot-checked |
| Patchy or no internet (rural schools, basements, exam halls) | Cloud-only apps fail | Fully offline: the teacher's phone is the local hub; signed records sync later |
| Cheap Android phones; iPhones are a small minority | Heavy ML, special hardware | Light on-device models; Android-first; **no ESP32 or biometric machine needed** |
| Proxy culture ("mark me present") | Roll-number apps, QR codes, shared OTPs | Device-bound signatures + a 10-second rotating token + random spot-checks |
| Fake-GPS apps are common | GPS geofences are easy to spoof | GPS isn't trusted; Bluetooth proximity to the teacher's phone is the main signal |
| Welfare tied to attendance (mid-day meals, scholarships, the 75% rule) | Inflated counts by students *or* institutions | Headcount reconciliation + hash-chained logs + anomaly detection |
| Children have no phones; their biometric data is sensitive (DPDP Act 2023 requires verifiable parental consent) | Face databases of minors are a privacy risk | **School mode counts heads, it doesn't identify them**; identification is optional and consent-based |
| Teachers vary in digital comfort | Complex UIs get abandoned | One button to start a session; the app does the rest. SMS fallback for feature phones |

**Be honest about prior work.** Government systems already exist: Aadhaar-based biometric attendance for central government staff, and face-based teacher-attendance apps in several states, some of them controversial. Don't claim "nobody has solved attendance." Claim this: **an open, privacy-first, offline-verifiable reference design that makes proxying expensive without biometric surveillance of everyone.** That is new, and defensible.

---

## 1b. Middlemen & proxies: who actually cheats in India

In India, attendance fraud isn't only a student saying "present" for a friend. Exam eligibility, salaries, grain, wages and scholarships all depend on attendance, so the **people in between** (the ones who record, forward or approve attendance) have reasons to fake it too. The patterns below are the kind reported in Indian media and audit reports over the years. **Check and cite a source before you quote any specific case or number in your README.**

| Actor | How they cheat | Why | What the system must do |
|---|---|---|---|
| **Student proxy** | A friend answers roll call, or shares the QR/OTP | The 75% attendance rule for exam eligibility | Device-bound signed claims + random spot-checks |
| **Proxy rackets / agents** | Paid "attendance management" for students who attend coaching or work instead ("dummy schools") | Exam eligibility without attending | Device binding (one phone per student) + guardian confirmation + spot-checks the agent can't predict |
| **Absentee teacher → "proxy teacher"** | A salaried teacher pays someone cheaper to teach in their place | Salary without work | Staff mode: random-day selfie liveness check matched 1:1 on the teacher's own device + presence at the school hub + students/parents confirming who taught |
| **Data-entry middleman** (headmaster, operator, block-level official) | Inflates daily counts, adds **ghost students** | Mid-day-meal funds and grain, per-student grants, scholarships | Evidence signed at the source (they can't author or edit it) + ghost detection + statistical tamper tests |
| **Contractor / site "mate"** (worksite muster rolls) | Ghost workers; photo-of-a-photo uploads | Wage diversion | Liveness + unpredictable verification + beneficiary-side confirmation |
| **Institution-level fraud** | Fake beneficiaries or even fake institutions claiming scheme money | Scholarship and grant money | Cross-institution dedup + public aggregate transparency + random third-party audits |
| **Teacher–student collusion** | The teacher approves fake claims for favoured students | Favours, pressure, avoiding complaints | The teacher can't choose who gets spot-checked; the server draws its own independent sample after sync |

### The design principle
> **Evidence is signed where it's created. Middlemen can view it, but they can never author or edit it.**

### Defences added for middlemen (on top of the proxy defences in §2)
1. **Signed at source, append-only.** Records are signed by the teacher hub and the student devices. A correction is a *new* signed record with a reason and the editor's identity, visible in the audit trail. No role has an "edit the count" button.
2. **Separation of duties.** The person who records ≠ the person who approves ≠ the person whose budget depends on the number. The dashboard enforces this through roles.
3. **Beneficiary confirmation (a citizen audit that bypasses the middleman).** Every month, parents (or adult students) get a short SMS/IVR/WhatsApp summary:
   > "Your child was present 18 days and received 18 meals. Reply 1 if correct, 2 if not."

   Disputes go to an independent auditor's queue, not back to the school. It's the logic of social audits: the people meant to benefit check the record.
4. **Ghost detection.** Flag:
   - the same child enrolled in two schools (hashed ID + fuzzy match on name, date of birth and guardian);
   - students who are never absent, never spot-checked and never confirmed by a guardian;
   - enrolment jumps just before fund-allocation dates.
5. **Statistical tamper tests on reported counts.** Numbers made up by people leave fingerprints:
   - heaping on round numbers (40, 45, 50);
   - "too perfect" stability (far less day-to-day variation than real classrooms show);
   - identical counts across days or classes;
   - photo headcounts that always match exactly.

   *(Benford's law is a poor fit for small, bounded counts, so use heaping and variance tests instead. Saying so in your README shows statistical maturity.)*
6. **Unpredictable third-party verification.** The server randomly picks sessions for a surprise check by an inspector or volunteer (e.g. NSS or Jaago volunteers), chosen **after** the session, so it can't be prepared for. It's the spot-check maths applied to institutions instead of students.
7. **Spot-check selection the teacher can't control.** In-class spot-checks are derived from the *sealed session root*, so nobody can pick them before all claims are in. The server then draws a second, independent sample after sync for guardian confirmation and inspector checks.
8. **Public transparency.** A public page shows aggregate attendance and meals served per school per day, with no personal data. Inflation is harder when the numbers are visible.

---

## 2. The architecture

### Three modes, one platform
| Mode | Who | Devices | Main signal |
|---|---|---|---|
| **College mode** | Students with smartphones | Teacher's phone + students' phones | Rotating BLE token + signed claims + spot-checks |
| **School mode** | Children without phones | Teacher's phone only | Class-photo **headcount** (counting, not identification) + fast tap-to-mark-absent + reconciliation |
| **Staff mode** (extension) | Teachers, field workers (ASHA, Anganwadi) | Their own phone | Signed check-ins near a registered beacon or the school's Wi-Fi + selfie liveness on random days |

### System diagram

```
            ┌──────────────────────────── Classroom (works with ZERO internet) ────────────────────────────┐
            │                                                                                              │
            │   Teacher's phone ("hub")                         Student phones (×60)                        │
            │   ┌───────────────────────────┐   BLE advert     ┌──────────────────────────────┐            │
            │   │ 1. Start session           │ ───────────────▶ │ 2. Scan rotating token        │            │
            │   │    token = HMAC(K_s, slot)  │  (every 10 s)    │    + RSSI                     │            │
            │   │                            │                  │ 3. Sign claim with the        │            │
            │   │ 4. Receive signed claims   │ ◀─────────────── │    hardware-backed key        │            │
            │   │    (BLE GATT, in-room)     │   claim          │    (Android Keystore)         │            │
            │   │ 5. Pick k% at random       │ ───────────────▶ │ 6. Spot-check: on-device face │            │
            │   │    → teacher calls names   │   challenge      │    match + liveness → signed  │            │
            │   │    / face challenge        │ ◀─────────────── │    "verified" response        │            │
            │   │ 7. Hash-chain all records  │                  └──────────────────────────────┘            │
            │   │    → session log + root    │                                                              │
            │   └─────────────┬──────────────┘                                                              │
            └─────────────────┼────────────────────────────────────────────────────────────────────────────┘
                              │ sync when online (idempotent upload of the signed, hash-chained log)
            ┌─────────────────▼───────────────────────────── Server ─────────────────────────────────────────┐
            │ Verify: signatures · token validity per time slot · hash chain · one claim per device          │
            │ Score: presence confidence per record (signals → calibrated score) → low score = review queue  │
            │ Detect: anomalies (same device pairs always together, identical timings, counts > headcount)   │
            │ Store: PostgreSQL (records, devices, sessions) · Redis (rate limits) · job queue (nightly runs) │
            └─────────────────┬──────────────────────────────────────────────────────────────────────────────┘
            ┌─────────────────▼───────────────┐   ┌──────────────────────────────────────────┐
            │ Dashboard (web): teachers, HODs,│   │ Student app: my attendance %, the 75%    │
            │ principals; review queue;       │   │ alert, "you were spot-checked" history,  │
            │ welfare & mid-day-meal reports  │   │ appeal a record                          │
            └─────────────────────────────────┘   └──────────────────────────────────────────┘
```

### The protocol, step by step (college mode)

1. **Enrolment (once, online).** The student logs in (institution email + OTP) on their phone. The app creates a key pair inside the **Android Keystore** (hardware-backed where available) and sends only the **public key** to the server. **One active device per student;** changing phones requires the teacher's or admin's approval.
   - Optional: the student enrols their face **on their own phone only**. The template never leaves the device; it's used only for 1:1 spot-checks.
2. **Teacher starts a session.** The teacher's phone derives a session key `K_s = HMAC(K_teacher, session_id)`. `K_teacher` was provisioned earlier, so this works offline, and the server can recompute it later to verify.
3. **Rotating token.** Every 10 seconds the teacher's phone advertises `token = first 8 bytes of HMAC-SHA256(K_s, floor(time / 10 s))` in a BLE advertisement (it fits easily in the 31-byte legacy payload). A QR code on the projector shows the same rotating token, as a fallback for phones with Bluetooth trouble.
4. **Claim.** The student's app scans, reads the token + signal strength (RSSI), and signs `claim = {student_id, session_id, slot, token, rssi, device_time, nonce}` with its private key. It sends the claim to the **teacher's phone over a short-range BLE connection** (GATT), or straight to the server when online.
5. **Spot-check (the TTE model).** When check-in closes, the teacher's phone randomly picks **k% of claimants** (e.g. 10%, seeded unpredictably). It offers two options:
   - **Human check (default, 30 seconds):** the teacher reads out 5–6 names and those students raise their hands. The teacher taps ✓ or ✗.
   - **Device check:** the selected phones get a challenge nonce **over BLE**. The student does a quick on-device face match + liveness (blink/turn) and returns the signed result over BLE.
6. **Seal.** Each record goes into a **hash chain** (`h_i = SHA256(h_{i−1} ‖ record_i)`). The final hash (the session root) is shown to the teacher and stored. Changing any record later breaks the chain.
7. **Sync & verify.** Uploading is idempotent (by session ID + record ID). The server checks:
   - every signature against the enrolled public key;
   - every token against `K_s` for the claimed slot (±1 slot of clock drift);
   - the hash chain;
   - one claim per device and per student;
   - the spot-check outcomes.

   Each record gets a **presence-confidence score**. Low scores go to a review queue, never silently to "absent".

### Why random spot-checks work (the maths)
If a fraction **p** of claims is checked per session, a student who proxies **n** times is caught at least once with probability **1 − (1 − p)ⁿ**:

| p (checked per class) | 5 proxies | 10 proxies | 20 proxies |
|---|---|---|---|
| 5% | 23% | 40% | 64% |
| **10%** | **41%** | **65%** | **88%** |
| 20% | 67% | 89% | 99% |

Add a meaningful penalty when caught, and proxying stops paying off, while 90% of students never see a face check. It's the same reason ticket checkers work on Indian Railways. Simulate it in your repo (§6) and show the curve in the README.

### School mode (children without phones)
1. The teacher takes **one class photo**. On-device face **detection** counts heads; there's no recognition and no identity stored.
2. The roll list opens with the students **most likely absent sorted to the top** (from their history). The teacher taps the absentees, which takes about 20 seconds for a class of 50.
3. **Reconciliation:** marked-present count vs the photo headcount. A mismatch beyond ±2 asks the teacher to recheck.
4. **The mid-day-meal count** comes from the reconciled, hash-chained record, so the welfare report is backed by evidence.
5. **No smartphone at all?** An SMS fallback: the teacher texts `<class code> <present count>` to a number. Lower trust, but the records still flow.

### Threat model: attack → defence (put this table in your README)
| Attack | Defence |
|---|---|
| Friend types my roll number into their app | Claims must be signed by **my** device's hardware key |
| Forward the QR/token on WhatsApp to someone at home | Token rotates every 10 s; claims go over BLE to the teacher's phone; random human spot-check |
| Give my phone to a friend in class | Random spot-check: the name is called, or the face check fails on the friend's face |
| Fake beacon with a cloned UUID | Tokens are HMACs under the session key; a clone can't produce valid ones |
| Replay yesterday's claim | Session ID + time slot + nonce inside the signature |
| Fake GPS | GPS isn't trusted at all |
| Rooted phone / modified app | Play Integrity check (flag rather than block); spot-checks still apply |
| Teacher or institution inflates counts | Headcount photo + hash chain + anomaly detection + audit export for inspectors |
| Editing records after the fact | Hash chain + server-signed session roots |

**Known limits (write them down; it builds trust):** a determined group with real-time BLE relay hardware can still cheat; spot-checks make it a gamble, not impossible. Phones with broken Bluetooth fall back to the QR code. iOS restricts background BLE advertising, so **teacher hubs are Android** (students can be on either platform).

---

## 3. Platform: TypeScript + Next.js, web first

You chose **TypeScript with Next.js for both frontend and backend**. A browser can't do everything a native app can, and one gap matters here: **a web page can't advertise Bluetooth** (Web Bluetooth can only connect to existing devices, and only in some browsers). So the web-first version maps each signal from §2 to something a browser *can* do:

| Signal in the native design | Web / Next.js version |
|---|---|
| Rotating BLE token from the teacher's phone | **Rotating signed QR code** (new every 5 s) on the teacher's phone or projector. *Experimental:* a **near-ultrasound token** (~18–19 kHz through the Web Audio API) that the phone mic picks up. Sound barely passes through walls, so it's room-bounded. Cheap speakers and mics vary, so keep it optional |
| Android Keystore key per student | **Passkeys (WebAuthn, platform authenticator).** Each student's device key signs a challenge built from the rotating token. The authenticator is on the device, so signing works offline and the server verifies later. *Caveat:* synced passkeys live in the student's account, not one phone, so also register "one device per student" and rely on spot-checks |
| BLE GATT submission inside the room | HTTPS when online; **offline: signed at capture time, queued in IndexedDB**, synced later |
| On-device face spot-check | **MediaPipe Tasks for Web** (face landmarks → blink/turn liveness), all in the browser, nothing uploaded |
| Native BLE (later) | Wrap the same Next.js app with **Capacitor** + a small Kotlin plugin when you want the true BLE layer |

### Stack
| Part | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript (strict)**: one codebase for frontend and backend (route handlers / server actions) | One language end to end; you already know Next.js from Jaago and Karigari |
| UI | Tailwind CSS, GSAP (ScrollTrigger), a light WebGL background, Recharts, next-intl (English/Hindi/Odia) | The design language you used in SOA Jaago |
| Offline | Service worker (Serwist) + IndexedDB (Dexie) | Works in classrooms with no signal |
| Auth | Institution-email OTP + passkeys (SimpleWebAuthn) | Device-bound signing in the browser |
| Database (after the frontend phase) | PostgreSQL + Drizzle ORM | Typed schema, migrations |
| Jobs | Scheduled route handlers (cron) or a small worker | Nightly anomaly and tamper tests, guardian-summary messages |
| Crypto | Web Crypto API: HMAC-SHA256 tokens, SHA-256 hash chain, ECDSA via passkeys | Built into every browser and Node; no extra libraries needed |
| Simulator | A TypeScript script (60 students + attackers + middlemen) | Produces the numbers for your README |

### Repository layout (Next.js)
```
upasthiti/
├── src/
│   ├── app/
│   │   ├── (marketing)/        # landing, how it works, threat model, India section
│   │   ├── demo/               # role-based demo: teacher, student, school, admin, auditor, parent
│   │   └── api/                # route handlers (mock now, real later)
│   ├── components/             # ui/, marketing/, demo/
│   ├── lib/
│   │   ├── types/              # API contracts shared by frontend and backend
│   │   ├── crypto/             # token, hash-chain and verification helpers (Web Crypto)
│   │   └── mock/               # fictional data + simulated students
│   └── messages/               # en.json, hi.json, or.json
├── sim/                        # attack simulator
├── docs/
│   ├── UPASTHITI_ARCHITECTURE.md   # this file (the source design)
│   ├── protocol.md · threat-model.md · privacy.md
├── ARCHITECTURE.md · PRD.md · README.md
```
A written **protocol spec + threat model** is what separates a "great innovation" repo from another attendance app. Reviewers and interviewers read the docs first.

---

## 4. The reference repo, and its drawbacks

**[prettyirrelevant/final-year-project](https://github.com/prettyirrelevant/final-year-project)**: "Students' Attendance System using Bluetooth Low Energy". I read its code on 28 Nov 2026.

**Why it's the right reference:** it's the most complete *full-stack* BLE attendance repo I found:
- **`esp32/`:** an ESP32 microcontroller acting as the classroom BLE server (C++, NimBLE).
- **`mobile-app/`:** a React Native app with student and lecturer screens.
- **`auth-server/`:** a TypeScript backend (Hono on Cloudflare Workers, Drizzle ORM, SQLite/D1, Vitest tests, OTP login with institutional email).

It's clean and modern, and small enough to read in an evening.

**Licence warning:** the repo has **no licence**, which legally means all rights reserved. **Read it to learn; write your own code;** credit it as inspiration in your README. Don't copy files from it.

**Popular alternatives I checked:**
- *santhoshraje/i-attendance*: Flutter + Firebase BLE, ~28 stars, also no licence file.
- The 300–800-star face-recognition repos (tkinter/Django + dlib): single-signal, server-side camera designs. They're exactly the "everyone builds this" pattern you want to rise above.

### Drawbacks in the reference (found in its code) → Upasthiti's fix

| # | Drawback | Why it matters | Upasthiti's technique |
|---|---|---|---|
| 1 | The ESP32 accepts any JSON `{sessionId, name, matricNumber, timestamp}` written to it; **no signature or identity check** | Any student can mark 20 friends by writing their matric numbers: proxy attendance in one loop | **Device-bound signed claims** (Keystore key per student, public key enrolled on the server) |
| 2 | **The client's own timestamp is trusted** to decide whether a claim is within the session | A modified app can send any time it likes | **Rotating HMAC token per 10-second slot**: freshness comes from crypto, not the client's clock |
| 3 | Session expiry is compared against the ESP32's `millis()` (uptime), while the expiry value comes from the phone. These look like **different clock bases** | Sessions may never expire, or may expire immediately (worth testing) | Time slots derived from a single source (the hub's slot counter), with ±1-slot tolerance verified on the server |
| 4 | **No duplicate check:** records are `push_back`-ed into a vector | The same student can be marked many times; counts get inflated | One claim per (session, student) **and** per (session, device), enforced on the hub and by server-side unique constraints |
| 5 | Attendance lives **only in the ESP32's RAM** (`std::map`), with at most 5 sessions | A power cut or reset loses the class's attendance | Persistent, **hash-chained** log on the teacher's phone, synced idempotently |
| 6 | **The backend stores only users** (id, email, last login); attendance never reaches it | No reports, no history, no audit, no analytics | A server that verifies, scores and stores every record; anomaly jobs; dashboards |
| 7 | **Extra hardware per classroom** (ESP32 + power) | Cost and maintenance across thousands of rooms; who charges it? | **The teacher's phone is the beacon**; zero hardware |
| 8 | **A static device name / service UUID** identifies the beacon | Any BLE app on any phone can impersonate it | Tokens unforgeable without the session key; the static UUID only helps discovery |
| 9 | Presence = "was in BLE range once" | Phone-sharing, or passing a phone around the room | Random spot-checks (human or on-device face + liveness) with the deterrence maths above |
| 10 | No privacy design or welfare outputs | Can't be used in schools; misses India's real need | School mode counts heads instead of identifying children; mid-day-meal reports; a DPDP consent and deletion flow |

Each row is an interview story: *"I found X in the reference design, here's the attack, here's my fix, here's the number that proves it."*

---

## 5. Build plan (slow and steady: ~14–18 weeks)

Each milestone ends with something you can demo and a commit history that tells the story.

| # | Milestone | What "done" means |
|---|---|---|
| 0 | **Study + spec (2 wk)** | Run or read the reference; write `docs/threat-model.md` with the 10 drawbacks; write `docs/protocol.md` v0.1 (message formats, crypto, time slots) **before writing app code** |
| 1 | **Simulator first (1 wk)** | `sim/` models 60 honest students + proxy attackers; plots the catch rate vs p (the maths table). You'll have numbers before you have an app |
| 2 | **Server core (2–3 wk)** | Enrolment (public keys), sessions, a claim-verification endpoint, the hash-chain verifier, unique constraints, tests for every rule in the protocol |
| 3 | **Student check-in, PWA (3 wk)** | Passkey enrolment, scanning the rotating QR, signed claims, an offline IndexedDB queue; works with no internet |
| 4 | **Teacher hub, PWA (2–3 wk)** | Rotating signed QR (+ optional ultrasound token), claim collection, spot-check selection from the sealed root, the hash-chained log, idempotent sync. Native BLE via Capacitor comes later |
| 5 | **Spot-checks & liveness (2 wk)** | The human name-call flow; the on-device face match + blink/turn challenge over BLE; measure false rejects |
| 6 | **Dashboard + anomaly jobs (2 wk)** | Next.js reports, the review queue, attendance % and 75% alerts, the anomaly job (co-located device pairs, count > headcount) |
| 7 | **School mode (1–2 wk)** | Photo headcount (detection only), the likely-absent-first roll list, reconciliation, mid-day-meal export, SMS fallback stub |
| 8 | **Field test + README (1–2 wk)** | Run it in a real class or a Jaago event with consenting volunteers; red-team it with friends; publish the results |

**Measure and publish these in the README:**
- Time to mark 60 students (target < 60 s).
- Proxy success rate in your red-team test, before (reference design) vs after (Upasthiti).
- The spot-check catch-rate curve, simulated vs observed.
- Battery used per session on the teacher's phone.
- Sync success after N days offline.
- False rejections from the face check.

---

## 6. How to present it on GitHub (so it reads as innovation)

- **README opening line:** *"Attendance systems trust one signal. Upasthiti trusts none fully: layered proximity crypto, random human-or-face spot-checks, and tamper-evident offline records. Proxying becomes a losing bet, without a central face database."*
- **Show, don't claim:** a demo GIF (60 simulated phones checking in), the catch-rate plot, the attack → defence table, the protocol spec.
- **Credit and humility:** link the reference repo as inspiration, acknowledge the existing government systems, and list the known limits.
- **Pin it** on your profile with a one-line description and topics: `ble`, `android`, `offline-first`, `cryptography`, `privacy`, `edtech`, `india`.

### Resume bullets once it's done (fill in your real numbers)
```
Upasthiti: proof-of-presence attendance for Indian classrooms     Next.js · TypeScript · WebAuthn · Web Crypto · PostgreSQL
- Designed an offline-first attendance protocol: rotating HMAC tokens (QR, BLE-ready) + passkey-signed claims + hash-chained
  session logs; checks in [60] students in [x] s with no internet and no extra hardware; guardian confirmations and tamper tests flag middleman inflation.
- Cut proxy success in a red-team test from [a]% (single-signal baseline) to [b]% using random human/face spot-checks
  (catch probability 1−(1−p)^n, validated with a simulator).
- Built a school mode that counts heads instead of identifying children, producing verified mid-day-meal reports under a
  DPDP-aligned consent and deletion design.
```

---

*Supersedes [ATTENDSURE_UPGRADE.md](ATTENDSURE_UPGRADE.md), which was Django- and face-specific. Delete that file if you don't need it.*
