# Upasthiti (उपस्थिति) — System Architecture Specification

> **"Proof of presence, not proof of face."**  
> An open, privacy-first, offline-verifiable proof-of-presence attendance and welfare integrity platform for India.  
> **Repository:** [Aditya Polai / Upasthiti](https://github.com/adityapolaimusic/attendsure)  
> **Author:** Aditya Polai · Architected: 28 Nov 2026

---

## 1. System Context & Threat Actors

Institutional attendance systems in India manage high-stakes gateways: semester examination eligibility (the mandatory 75% rule), government teacher salaries, daily wage muster rolls, and welfare food rations (PM POSHAN / Mid-Day Meal grain allocation).

Single-signal architectures (such as face-recognition tablets, static wall QR codes, GPS geofences, or Bluetooth beacons) collapse because each offers a single point of cheap compromise:
- **Face:** Easily spoofed via 2D mobile photos, or creates an unconstitutional, privacy-invasive minor biometric registry under the **Digital Personal Data Protection (DPDP) Act 2023**.
- **Static QR:** Forwarded instantly across WhatsApp to absent students at home.
- **GPS:** Bypassed using mock-location fake GPS Android applications.
- **Static Beacon:** Cloned using any secondary Bluetooth transmitter.

```mermaid
graph TD
    subgraph Indian Classroom / School Hub
        T[Teacher Smartphone Hub] -->|5s HMAC-SHA256 Token| QR[Rotating QR / BLE Advert]
        S1[Student 1 Android] -->|Signs with Keystore/Passkey| T
        S2[Student 2 Android] -->|Signs with Keystore/Passkey| T
        Sn[Student 60 Android] -->|Signs with Keystore/Passkey| T
    end

    subgraph Offline Cryptographic Sealing
        T -->|Hash Chain Append| HC["h_i = SHA-256(h_{i-1} || Record)"]
        HC -->|Sealed Root Hash| ROOT[Immutable Session Root]
        ROOT -->|Pseudo-Random Seed| SC[10% Spot-Check Selection]
    end

    subgraph Server & Middleman-Bypass Citizen Audit
        ROOT -->|Idempotent Reconnect Sync| SRV[Next.js Backend / PostgreSQL]
        SRV -->|Statistical Anomaly Forensics| DET[Heaping & Variance Tests]
        SRV -->|Monthly SMS / App Audit| P[Parent / Beneficiary]
        P -->|Dispute Flag| AUD[Independent District Auditor Queue]
    end
```

### The Adversarial Actors (§1b)
| Threat Actor | Exploitation Vector | Upasthiti Layered Defence |
|---|---|---|
| **Student Proxy** | A friend types credentials or forwards a static QR screenshot | Ephemeral 5s rotating HMAC tokens; hardware device key binding; 10% random spot-checks. |
| **Proxy Rackets / Dummy Schools** | Paid attendance syndicates bulk-marking coaching students | 1:1 hardware device binding; monthly direct parent confirmations; unpredictable server spot-checks. |
| **Absentee "Proxy Teacher"** | Salaried teacher pays an unqualified local substitute | Staff Mode: presence near registered school hub + random-day on-device selfie liveness + student/parent confirmation. |
| **Data-Entry Middleman** | Headmaster/clerk inflates daily counts for mid-day meal grants | Evidence is signed at capture; zero "edit count" button; automated statistical heaping tests. |
| **Contractor Muster Rolls** | Ghost laborers and recycled worker photos on work sites | Liveness validation + direct SMS/IVR confirmation to registered laborer phone numbers. |
| **Teacher–Student Collusion** | Teacher manually overrides absent students for favors | Teacher cannot choose spot-check candidates (derived from sealed root); corrections require signed audit trails. |

---

## 2. Platform Architecture: Web-First Mapping

Upasthiti is architected as a Next.js (App Router, TypeScript Strict) web-first platform designed to run on low-cost Android smartphones in Indian classrooms with zero hardware prerequisites.

### Native vs. Web-First Signal Mapping
| Signal in Native Target Design | Upasthiti Next.js Web-First Implementation |
|---|---|
| Rotating BLE token from teacher phone | **Rotating Signed QR Code** (regenerated every 5 seconds via Web Crypto HMAC-SHA256). *Audio extension:* 18–19 kHz near-ultrasound room-bounded token. |
| Android Keystore hardware key per student | **WebAuthn / Passkeys (FIDO2)**: Hardware-backed platform authenticator signing challenges built from the live time slot and token. |
| Local BLE GATT claim submission | Client-side **Dexie (IndexedDB)** offline queue when offline; idempotent HTTPS sync upon reconnection. |
| On-device facial spot-check | Client-side **MediaPipe Face Landmarker** (blink & head turn liveness), processed entirely inside local RAM. |
| Full Bluetooth Low Energy (Future) | **Capacitor Mobile Shell** with custom Android Kotlin BLE Peripheral/Central plugins. |

---

## 3. The Cryptographic Protocol

```mermaid
sequenceDiagram
    autonumber
    participant T as Teacher Phone (Hub)
    participant S as Student Phone
    participant SRV as Upasthiti Server

    Note over T: Derives Session Key K_s = HMAC(K_teacher, SessionID)
    loop Every 5 Seconds
        T->>S: Broadcasts Token = HMAC-SHA256(K_s, Slot)[0..8] via QR / BLE
    end

    Note over S: Scans rotating token & reads RSSI signal
    S->>T: Sends Claim = ECDSA_Sign(PrivKey_student, {studentId, sessionId, slot, token, nonce})
    Note over T: Validates slot drift (±1 slot) & appends to Hash Chain: h_i = SHA256(h_{i-1} || Record_i)
    
    Note over T: Closes Check-in & Computes Sealed Root Hash
    T->>T: Samples 10% Spot-Check Candidates using Seed(SessionRoot)
    T->>S: Conducts Rapid 30s Spot-Check (Name Call or Liveness)
    
    Note over T,SRV: When Internet Connects (Days Later)
    T->>SRV: Idempotent Upload of Signed Session Log + Root Hash
    SRV->>SRV: Verifies Signatures, Hash Continuity & Runs Statistical Forensics
    SRV->>Parent: Sends Monthly Summary (Days Present, Meals Served)
```

### Cryptographic Primitives
1. **Rotating Token Derivation**:
   $$\text{Token}_{\text{slot}} = \text{truncate}_{8\text{ bytes}}\left( \text{HMAC-SHA256}\left( K_s, \lfloor \text{timestamp} / 5\text{s} \rfloor \right) \right)$$
2. **Device Claim Signature**:
   $$\sigma_{\text{claim}} = \text{ECDSA-Sign}\left( \text{PrivKey}_{\text{device}}, \text{StudentID} \parallel \text{SessionID} \parallel \text{Slot} \parallel \text{Token} \parallel \text{Nonce} \right)$$
3. **Tamper-Evident Hash Chain**:
   $$h_0 = 0^{64}, \quad h_i = \text{SHA-256}\left( h_{i-1} \parallel \text{Record}_i \right)$$
   $$\text{SessionRoot} = h_N$$
4. **Spot-Check Mathematical Deterrence**:
   If fraction $p$ is checked per class, the probability of detecting a proxy who cheats $n$ times is:
   $$P(\text{caught}) = 1 - (1 - p)^n$$
   At $p = 10\%$, a student attempting 10 proxies has a **65% chance** of detection; attempting 20 proxies has an **88% chance** of detection.

---

## 4. Entity-Relationship Data Model

```mermaid
erDiagram
    INSTITUTION ||--o{ SESSION : hosts
    INSTITUTION ||--o{ USER : enrolls
    USER ||--o{ DEVICE : registers
    SESSION ||--o{ ATTENDANCE_RECORD : contains
    ATTENDANCE_RECORD ||--|| HASH_BLOCK : chained_in
    SESSION ||--o{ SPOT_CHECK : draws
    SESSION ||--o{ ANOMALY_ALERT : flags
    USER ||--o{ PARENT_SUMMARY : receives

    INSTITUTION {
        string id PK
        string name
        string district
        string block
    }
    SESSION {
        string id PK
        string class_code
        string course_name
        string teacher_id FK
        string session_key_hex
        string sealed_root_hash
        string status
        timestamp started_at
        timestamp ended_at
    }
    ATTENDANCE_RECORD {
        string id PK
        string session_id FK
        string student_id FK
        string device_id FK
        int slot
        string token
        string signature
        string status
        int confidence_score
    }
    HASH_BLOCK {
        int index PK
        string record_id FK
        string previous_hash
        string current_hash
        timestamp created_at
    }
```

---

## 5. API Contracts (`src/lib/types`)

Every Next.js route handler (`src/app/api/*`) adheres strictly to universal TypeScript interfaces:

### `POST /api/sessions`
- **Request Body:** `CreateSessionRequest`
  ```typescript
  {
    classCode: string;
    courseName: string;
    teacherId: string;
    teacherName: string;
    mode: 'college' | 'school' | 'staff';
    totalEnrolled: number;
  }
  ```
- **Response:** `{ success: boolean; session: AttendanceSession }`

### `POST /api/claims`
- **Request Body:** `SubmitClaimRequest`
  ```typescript
  {
    sessionId: string;
    studentId: string;
    studentName: string;
    rollNumber: string;
    slot: number;
    token: string;
    rssi: number;
    deviceTimestamp: string;
    nonce: string;
    signature: string;
  }
  ```
- **Response:** `{ success: boolean; claimId: string; confidenceScore: number }`

### `POST /api/verify`
- **Request Body:** `{ blocks: HashChainBlock[]; claimedRoot: string }`
- **Response:** `VerifySessionResponse`
  ```typescript
  {
    sessionId: string;
    isValid: boolean;
    totalRecords: number;
    recomputedRootHash: string;
    claimedRootHash: string;
    brokenBlockIndex?: number;
    verificationDurationMs: number;
  }
  ```

---

## 6. Middleman Tamper Tests & Forensic Methods

### 1. Terminal-Digit Round-Number Heaping
Corrupt operators entering fictitious data cluster attendance at multiples of 5 and 10 (e.g. 40, 45, 50). The system computes Chi-Square goodness-of-fit against discrete uniform terminal digit distributions:
$$\chi^2 = \sum_{k=0}^9 \frac{(O_k - E_k)^2}{E_k}$$
Flagged when $p < 0.01$.

### 2. Variance Floor Thresholding ($\sigma^2$)
Real classrooms display natural daily attendance variances due to illness, weather, and harvest cycles ($\sigma^2 \in [6.5, 14.5]$). When a school reports identical numbers across consecutive weeks ($\sigma^2 \to 0$), an automated surprise audit is triggered.

### 3. Why Benford's Law is NOT Used
Benford's Law assumes values spanning several orders of magnitude. Classroom attendance is tightly bounded between 30 and 120 students; first digits are artificially constrained to 3, 4, 5, or 6 by demographic limits, causing Benford's law to generate false positives.

---

## 7. Changes from Source Design & Enhancements

1. **Lightweight WebGL via OGL / Hardware Canvas**: Instead of bundling heavy 500 KB libraries (`three` + `react-three-fiber`), Upasthiti deploys a custom, zero-dependency canvas/OGL constellation that pauses when scrolled out of view and respects `prefers-reduced-motion`.
2. **Neo-Brutalist Visual Integrity System**: Enhanced the visual language with 2.5px solid borders, tactile offset drop-shadows, and physical-digital certification stamps inspired by **SOA Jaago**, maximizing sunlight legibility on cheap Android screens.
3. **Citizen Audit Middleman Bypass**: Integrated parent SMS/IVR callback feedback directly into the Independent District Auditor queue, preventing school headmasters from intercepting or suppressing complaints.
4. **Mocked Now vs. Real Later**:
   - **Real in Browser:** Web Crypto HMAC-SHA256 token generation, SHA-256 hash-chaining, client-side tamper verification, Dexie IndexedDB offline queue, multi-language switching (EN/HI/OD).
   - **Mocked for Demo:** Hardware WebAuthn prompt dialogs, SMS gateway callbacks, camera face detection bounding boxes.
