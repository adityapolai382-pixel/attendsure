# Upasthiti (उपस्थिति) — Proof-of-Presence Platform for India

> *"Attendance systems trust one signal. Upasthiti trusts none fully: layered proximity crypto, random human-or-face spot-checks, and tamper-evident offline records. Proxying becomes a losing bet, without a central face database."*

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-Neo--Brutalist-38B2AC?logo=tailwind-css)](https://tailwindcss.com)
[![Web Crypto](https://img.shields.io/badge/Web_Crypto-HMAC--SHA256-green)](#cryptographic-architecture)
[![DPDP Act 2023](https://img.shields.io/badge/DPDP_Act_2023-Aligned-orange)](#privacy--ethics)
[![Licence](https://img.shields.io/badge/Licence-MIT-yellow.svg)](LICENSE)

---

## 📌 Executive Summary

Almost every attendance product on GitHub relies on **a single signal** (a facial snapshot, a static QR code, a Bluetooth beacon, or GPS geofencing). In the Indian institutional context, every single signal has a cheap, well-known way to cheat: a forwarded WhatsApp screenshot, a friend calling roll, a mock-location fake-GPS app, or a corrupt clerk inflating Excel sheets for welfare funds.

**Upasthiti introduces a multi-layer defence-in-depth architecture**:
1. **Rotating Cryptographic Proximity Token:** Derived every 5–10 seconds using `HMAC-SHA256(sessionKey, slot)`. Broadcast over BLE and projected as a rotating QR code.
2. **Hardware Device Binding:** Claims signed by a private key locked inside the student's device enclave (Android Keystore / WebAuthn passkey).
3. **Random Unpredictable Spot-Checks:** Derived mathematically from the sealed session root (the Indian Railways TTE model: checking 10% catches repeat proxies with $> 88\%$ probability).
4. **Tamper-Evident Hash-Chained Logs:** $h_i = \text{SHA256}(h_{i-1} \parallel \text{record}_i)$ sealed on the teacher's phone in local RAM and IndexedDB.
5. **Counting, Not Identifying Minors:** School Mode uses wide-angle class photos to count heads anonymously without storing facial biometrics, complying with the **DPDP Act 2023**.
6. **Direct Beneficiary Citizen Audit:** Monthly summaries sent directly to parents, bypassing school middlemen. Disputes route to district auditors.

---

## ⚡ Mathematical Deterrence: The TTE Model

If a fraction $p$ of attendance claims is spot-checked at random, the probability of catching a student who attempts to proxy $n$ times is:

$$P(\text{detection}) = 1 - (1 - p)^n$$

| Spot-Check Rate ($p$) | 5 Proxy Attempts | 10 Proxy Attempts | 20 Proxy Attempts |
|---|---|---|---|
| **5%** | 23% | 40% | 64% |
| **10% (Default)** | **41%** | **65%** | **88%** |
| **20%** | 67% | 89% | 99% |

A 10% check rate requires only 30 seconds of teacher time in a class of 60, yet renders semester-long proxying a mathematically losing proposition.

---

## 📱 Three Operational Modes

```
┌────────────────────────────────────────────────────────────────────────┐
│                        UPASTHITI UNIFIED CORE                          │
├────────────────────┬────────────────────┬──────────────────────────────┤
│    COLLEGE MODE    │    SCHOOL MODE     │          STAFF MODE          │
├────────────────────┼────────────────────┼──────────────────────────────┤
│ Higher Education   │ Primary & Minors   │ Teachers, ASHA, Anganwadi    │
│ Both have phones   │ Teacher phone only │ Personal smartphone          │
│ Rotating QR + BLE  │ Photo Headcount    │ Proximity to Hub + Liveness  │
│ Hardware Passkeys  │ Zero Face Database │ Student/Parent Feedback      │
│ 75% Rule Buffer    │ Mid-Day Meal Sync  │ Prevents "Proxy Teachers"    │
└────────────────────┴────────────────────┴──────────────────────────────┘
```

---

## 🛠️ Tech Stack & Architecture

- **Framework:** Next.js 14 (App Router), React 18, TypeScript (Strict Mode).
- **Styling:** Tailwind CSS with custom **Neo-Brutalist** tactile tokens (2.5px solid borders, offset box-shadows, physical stamps, and Odishan Pattachitra geometric motifs).
- **Cryptography:** Native browser **Web Crypto API** (`crypto.subtle` for HMAC-SHA256, SHA-256 hash chains, and ECDSA validation). Zero external crypto bloat.
- **Offline Persistence:** **Dexie (IndexedDB)** for local offline queues and tamper-proof storage in classrooms with zero cellular connectivity.
- **Visuals & Charts:** Lightweight hardware canvas constellation (60 student nodes), **Recharts** for deterrence and anomaly curves, **QRCode** for real-time 5s token projection.
- **Multilingual Support:** English (EN), Hindi (हिंदी), and Odia (ଓଡ଼ିଆ).

---

## 🚀 Getting Started

### Prerequisites
- **Node.js LTS** (version 20, 22, or 24 recommended). Check via:
  ```powershell
  node -v
  npm -v
  ```

### Installation & Development
1. Clone the repository and enter directory:
   ```powershell
   git clone https://github.com/adityapolaimusic/attendsure.git
   cd attendsure
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the local development server:
   ```powershell
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Type Verification
```powershell
npm run lint
npm run build
npm start
```

---

## 📂 Project Structure

```
upasthiti/
├── docs/
│   └── UPASTHITI_ARCHITECTURE.md   # Baseline source design & protocol spec
├── src/
│   ├── app/
│   │   ├── page.tsx                # Marketing & educational landing site
│   │   ├── layout.tsx              # Root HTML shell & font providers
│   │   ├── globals.css             # Neo-brutalist styling & Pattachitra motifs
│   │   ├── demo/
│   │   │   ├── layout.tsx          # Multi-role demo shell with offline banner
│   │   │   ├── teacher/page.tsx    # Teacher hub (rotating QR, live check-in, seal)
│   │   │   ├── student/page.tsx    # Student portal (75% ring, passkey mock, spot-check)
│   │   │   ├── school/page.tsx     # School mode (headcount detection, meal sync)
│   │   │   ├── admin/page.tsx      # Principal dashboard & statistical forensics
│   │   │   ├── auditor/page.tsx    # Auditor verifier & interactive tamper demo
│   │   │   └── parent/page.tsx     # Parent citizen audit (EN / HI / OD)
│   │   └── api/                    # Typed mock route handlers (API contracts)
│   ├── components/
│   │   ├── shared/                 # Header, Footer, OfflineBanner
│   │   ├── marketing/              # Constellation, Middlemen, Steps, Calculator, ThreatModel
│   │   └── demo/                   # RotatingQRCode, LiveCounter, HeadcountBox
│   └── lib/
│       ├── types/                  # Universal TypeScript contracts
│       ├── crypto/                 # Web Crypto HMAC-SHA256, Hash Chain, Verifier
│       ├── store/                  # Zustand interactive state store
│       ├── mock/                   # Diverse fictional Indian student cohort
│       └── i18n/                   # English, Hindi, and Odia translations
├── ARCHITECTURE.md                 # Complete system architecture specification
├── PRD.md                          # Product requirements document
└── README.md                       # Repository overview & deployment manual
```

---

## 🛡️ Threat Model: Attacks & Defences

| Attack | Upasthiti Defence | Remaining Practical Limit |
|---|---|---|
| **Typing friend's roll number** | Claims must be signed by registered hardware device key. | Transferring physical phone requires admin reset. |
| **WhatsApp screenshot of QR** | Token rotates every 5s; 10% random spot-checks. | Remote proxy caught in spot-check ($88\%$ across 20 classes). |
| **Fake GPS spoofer app** | GPS is untrusted; Bluetooth proximity is the primary signal. | GPS spoofers have zero impact. |
| **Power cut on classroom hub** | Logs persist in IndexedDB with cryptographic hash chains. | Zero data loss upon restart. |
| **Data-entry middleman inflation** | Signed at capture; no "edit count" button; parent citizen audit. | Dispute routes directly to independent auditor. |
| **Altering database record** | Hash chain verification fails at that exact corrupted block. | Instantly flagged in browser verifier. |

---

## 🗺️ Roadmap

- [x] **Milestone 1:** Web-first Next.js App Router client with Neo-Brutalist design language.
- [x] **Milestone 2:** Native browser Web Crypto engine (HMAC-SHA256, SHA-256 hash chains, verifier).
- [x] **Milestone 3:** Interactive multi-role demo (Teacher, Student, School, Principal, Auditor, Parent).
- [x] **Milestone 4:** Full architectural documentation (`ARCHITECTURE.md`, `PRD.md`, `README.md`).
- [ ] **Milestone 5:** PostgreSQL + Drizzle ORM backend and SimpleWebAuthn FIDO2 server registration.
- [ ] **Milestone 6:** Twilio / Gupshup SMS and WhatsApp API integration for rural parent citizen audits.
- [ ] **Milestone 7:** Capacitor native Android shell with background BLE advertising plugin.
- [ ] **Milestone 8:** Field pilot deployment in rural schools and state universities in Odisha.

---

## ⚖️ Honest Limitations

1. **Hardware Relays:** A sophisticated group with custom real-time Bluetooth relay hardware can technically tunnel BLE packets. Random spot-checks make this an expensive gamble.
2. **iOS Background Restrictions:** Apple iOS severely restricts background Bluetooth peripheral advertising. Therefore, **classroom teacher hubs are Android-first** (students can be on either Android or iOS).
3. **Fictional Benchmark Data:** All names, institutions, roll numbers, and audit cases in this repository are completely fictional. Statistical claims without direct primary citations are explicitly tagged `[source needed]`.

---

## 🎖️ Attribution & Credits

- **Reference Architecture Inspiration:** Studied [prettyirrelevant/final-year-project](https://github.com/prettyirrelevant/final-year-project) ("Students' Attendance System using Bluetooth Low Energy") to identify baseline BLE challenges. Upasthiti fixes its unsigned roll claims, trusted timestamps, volatile RAM-only logs, and lack of privacy controls. No code was copied.
- **Design Inspiration:** Visual aesthetic, color harmony, and impact storytelling inspired by **SOA Jaago** (Aditya Polai's flagship project).

---

## 📄 Licence

Distributed under the **MIT Licence**. See `LICENSE` for more information.
