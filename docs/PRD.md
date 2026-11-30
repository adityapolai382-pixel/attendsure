# Upasthiti (उपस्थिति) — Product Requirements Document (PRD)

> **Document Version:** 2.0 · **Updated:** 30 November 2026 (v1.0: 28 November 2026)  
> **Product Architect:** Aditya Polai  
> **Target Audience:** Indian Higher Education, State Education Departments, Mid-Day Meal (PM POSHAN) Directorates

---

## 1. Problem Statement & Context

In India, classroom attendance is tied directly to high-stakes academic and financial incentives:
1. **Higher Education:** Strict UGC/AICTE mandates require $\ge 75\%$ attendance for semester examination eligibility. This triggers widespread student proxying, WhatsApp QR code forwarding, and paid coaching rackets ("dummy schools").
2. **Primary & Secondary Education:** School funding, grain disbursements (rice and lentils under PM POSHAN), and teacher salaries depend on reported attendance figures. Corrupt data-entry middlemen and absentee teachers inflate roll counts with "ghost students" to siphon public rations and salaries.
3. **Technological Failure of Prior Art:** Facial biometric kiosks are slow (5–10 min per class), fail in low-light rural rooms, and create severe privacy violations under the **Digital Personal Data Protection (DPDP) Act 2023** when capturing minors. Static QR codes and Bluetooth beacons are trivial to forward or clone.

---

## 2. Goals & Non-Goals

### Goals
- **High-Throughput Parallel Check-In:** Complete attendance for 60–120 students in **less than 60 seconds**.
- **Cryptographic Freshness & Device Binding:** Ensure claims cannot be generated outside the classroom or transferred to unauthorized phones.
- **Zero Central Biometric Databases:** Eliminate central storage of facial embeddings.
- **Middleman-Proof Welfare Sealing:** Bind mid-day meal allocations to cryptographically sealed, immutable session logs.
- **Direct Citizen Audit:** Allow parents to confirm monthly records directly, bypassing local institutional operators.
- **100% Offline Resilience:** Function seamlessly without cellular signal in rural basements or remote tribal schools.

### Non-Goals
- Building an invasive 24/7 student tracking or GPS monitoring application.
- Constructing or training a proprietary facial recognition AI server model.
- Requiring institutions to purchase specialized microcontrollers, biometric scanners, or proprietary hardware beacons.

---

## 3. Personas & Stakeholder Profiles

| Persona | Role & Context | Primary Need |
|---|---|---|
| **1. The Student (Rohan, 20)** | Engineering undergraduate at an Indian state university. | Needs a fast, 5-second check-in, real-time visibility into the 75% rule buffer, and the ability to appeal legitimate medical absences. |
| **2. The College Professor (Dr. Debabrata, 48)** | Teaches large lecture halls of 80–120 students. | Needs a single-button session launch, zero manual roll calling, and an automated spot-check that catches proxies without awkward confrontation. |
| **3. The Primary School Teacher (Smt. Minati, 42)** | Teaches Class V in a rural government school where children have no phones. | Needs to record mid-day meal counts in under 30 seconds using a simple class photo and quick absentee taps. |
| **4. The Principal / Headmaster (Sri B. K. Jena, 54)** | Administers institutional compliance and welfare reporting. | Needs real-time visibility into school-wide turnout, automated anomaly detection, and exportable CSV reports for district portals. |
| **5. The Parent / Guardian (Sri Bhavesh Patel, 46)** | Parent of a government school child; receives monthly SMS updates. | Needs transparent monthly summaries of days attended and meals served, with a 1-tap option to dispute inflated claims. |
| **6. The Block Education Officer / Auditor (Smt. S. Nayak, 38)** | Inspects schools and audits mid-day meal welfare integrity across 40 institutions. | Needs browser-based cryptographic verification of session logs, statistical tamper alerts, and an unannounced surprise inspection sampler. |

---

## 4. User Stories & Acceptance Criteria

### Persona 1: College Student
- **US-1.1:** *As a student, I want to scan a rotating classroom QR beacon and authorize it with my phone's passkey (fingerprint/Face Unlock), so that my presence is recorded without handing over my credentials.*
  - **AC:** Scan and signature must complete in $< 4$ seconds.
  - **AC:** Claim must fail if the QR token is older than 10 seconds.
- **US-1.2:** *As a student, I want to view my exact 75% examination eligibility standing and know how many classes I can still afford to miss.*
  - **AC:** Visual ring meter displays current attendance % and remaining "safe miss" budget.

### Persona 2: College Instructor
- **US-2.1:** *As a professor, I want to display a full-screen rotating beacon on the classroom projector while observing a real-time check-in stream.*
  - **AC:** Token rotates every 5 seconds using native Web Crypto HMAC-SHA256.
- **US-2.2:** *As a professor, I want the system to randomly select 10% of claimed attendees for an unpredictable spot-check derived from the sealed root hash.*
  - **AC:** The teacher cannot manipulate or cherry-pick the selected student names.

### Persona 3: Primary School Teacher (Minors)
- **US-3.1:** *As a school teacher, I want to take one anonymous class photo to detect headcounts without identifying minors, followed by tapping absentees on a "likely absent first" sorted roll.*
  - **AC:** Photo processing happens in local RAM; zero biometric face data is stored.
  - **AC:** Reconciles marked count with detected photo headcount within $\pm 2$ margin.

### Persona 4: District Auditor & Inspector
- **US-4.1:** *As an auditor, I want to verify the cryptographic hash chain of any submitted session directly inside the browser.*
  - **AC:** Verifier recomputes all SHA-256 blocks; pinpoints the exact corrupted block if any record has been modified.
- **US-4.2:** *As an auditor, I want to view parent dispute tickets that bypass the school administration.*
  - **AC:** Parent disputes route directly to the auditor dashboard with timestamps.

---

## 5. Success Metrics & Key Performance Indicators (KPIs)

| Metric | Target | Rationale |
|---|---|---|
| **Classroom Check-In Throughput** | $< 60\text{ seconds}$ for 60 students | Replaces 5–10 minute manual roll-calls or serial fingerprint queues. |
| **Proxy Deterrence Catch Rate** | $> 88\%$ across 20 classes | At $p = 10\%$ spot-checks, repeat proxying becomes economically unviable. |
| **Citizen Audit Engagement** | $\ge 65\%$ monthly parent response | Validates welfare integrity via social audit. |
| **Battery Consumption on Teacher Hub** | $< 2.0\%$ per 50-minute session | Ensures usability on low-cost Android phones (Realme, Redmi, Samsung M). |
| **Cryptographic Verification Latency** | $< 5\text{ ms}$ for 100 blocks | Instant client-side verification in browser Web Crypto. |

---

## 6. Ethics, Privacy & DPDP Act 2023 Compliance

1. **Non-Identification of Minors (Section 9):** In School Mode, facial landmarks are used solely for anonymous headcounts (clustering bounding boxes). No face templates, embeddings, or identifying biometrics of minors are ever created or uploaded.
2. **Device-Bound Consent:** All college student cryptographic keys reside exclusively inside hardware-isolated secure enclaves (Android Keystore / Secure Element) or FIDO2 platform authenticators.
3. **Data Minimisation:** Records contain only `(StudentID, SessionID, TimeSlot, Signature, Nonce)`. GPS coordinates, Wi-Fi SSIDs, and background device telemetry are never harvested.

---

## 7. Release Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Web client prototype, multi-role demo, Web Crypto engine, protocol and threat model written | Done |
| 2 | Backend: PostgreSQL + Drizzle, append-only hash-chained events, device enrolment and approval, server-verified claims, commit-and-reveal roll call, appeals, school register, guardian audit, tamper statistics, simulator, test suite | Done (this release) |
| 3 | Email provider for sign-in codes; SMS / IVR provider for guardian summaries | Needs provider accounts |
| 4 | Capacitor shell: native BLE beacon on the teacher's phone, Android Keystore keys on student phones | Planned |
| 5 | Pilot with consenting volunteers in one college class and one primary school; publish measured check-in time, false rejections, battery use and sync success | Planned |

### Changes from v1 of this document
- US-1.1: claims are signed by a non-extractable device key instead of a passkey prompt (see [decisions §5](decisions.md#5-non-extractable-webcrypto-keys-not-passkeys-for-signing-claims)). The 4-second target stands.
- US-1.1: codes rotate every 10 seconds, not 5 ([decisions §4](decisions.md#4-10-second-slots-up-to-two-slots-of-lag)).
- US-2.2: spot-checks are drawn with a commit-and-reveal salt, not from the root hash alone, so the teacher can't influence them by choosing when to close.
- US-3.1: the headcount is typed or tap-counted on a photo; automatic detection is deferred ([decisions §16](decisions.md#16-counting-heads-without-a-model)).
- New: offline check-ins are always included in the roll call.
