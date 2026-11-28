'use client';

import React, { useState } from 'react';
import { Filter, CheckCircle2, AlertTriangle } from 'lucide-react';

interface ThreatRow {
  attack: string;
  category: 'Device' | 'Network' | 'Social' | 'Middleman';
  defence: string;
  remainingLimit: string;
}

const THREATS: ThreatRow[] = [
  {
    attack: 'Friend types my roll number / credentials into their app',
    category: 'Device',
    defence: 'Claims must be signed by the student’s hardware-backed private key (Android Keystore / Passkey). The server enforces exactly one registered device per student.',
    remainingLimit: 'Transferring registered device to a friend requires administrative reset approval.',
  },
  {
    attack: 'Forward rotating QR code screenshot via WhatsApp to someone at home',
    category: 'Network',
    defence: 'Token rotates every 5 to 10 seconds (HMAC-SHA256). In native mode, claims are accepted only over local short-range BLE GATT; in web mode, spot-checks catch remote proxies.',
    remainingLimit: 'A high-speed live video relay is bounded by the spot-check probability (88% catch rate across 20 classes).',
  },
  {
    attack: 'Handing my physical smartphone to a friend in class',
    category: 'Social',
    defence: 'Random spot-checks (10% drawn from sealed root): the teacher conducts a rapid name-call or triggers an on-device liveness challenge.',
    remainingLimit: 'Carrying 2–3 phones makes one vulnerable to spot-check name calling.',
  },
  {
    attack: 'Rogue beacon with cloned UUID / device name',
    category: 'Network',
    defence: 'Tokens are ephemeral HMAC signatures derived from the teacher’s session key K_s. A cloned beacon cannot compute valid HMACs.',
    remainingLimit: 'The static UUID is only for service discovery; all authentication is cryptographic.',
  },
  {
    attack: 'Replaying yesterday’s valid claim',
    category: 'Network',
    defence: 'The claim payload binds SessionID + TimeSlot + Nonce inside the cryptographic signature. Unique database constraints reject duplicate (session, student) pairs.',
    remainingLimit: 'Zero replay window.',
  },
  {
    attack: 'Mock / Fake-GPS location spoofing apps',
    category: 'Device',
    defence: 'GPS coordinates are completely untrusted and not used for presence proofs. Physical proximity to the teacher’s phone via Bluetooth / rotating QR is the sole signal.',
    remainingLimit: 'GPS spoofers have zero impact on Upasthiti.',
  },
  {
    attack: 'Modified APK / Rooted Android phone bypassing client checks',
    category: 'Device',
    defence: 'Hardware Keystore backing prevents private key exfiltration. Server-side anomaly detection and random spot-checks operate independently of client integrity.',
    remainingLimit: 'Flagged clients are quarantined into high-probability spot-check tiers.',
  },
  {
    attack: 'Teacher or operator retroactively edits attendance for favored students',
    category: 'Middleman',
    defence: 'Zero "edit count" button exists. Corrections create a new cryptographically signed delta record with an audit justification, visible to district auditors.',
    remainingLimit: 'Collusion requires forging the student device’s private key.',
  },
  {
    attack: 'Data-entry operator inflates daily counts for mid-day meal grants',
    category: 'Middleman',
    defence: 'Hash-chained logs sealed at source. Monthly direct citizen audit sends SMS/IVR summaries to parents; disputes route directly to independent auditors.',
    remainingLimit: 'Dispute reports bypass school administrators entirely.',
  },
  {
    attack: 'Editing signed records in database after the fact',
    category: 'Middleman',
    defence: 'Every record is part of a SHA-256 hash chain: h_i = SHA256(h_{i-1} || record_i). Changing even 1 character alters the final Session Root Hash.',
    remainingLimit: 'Instant mathematical detection in the browser verifier.',
  },
];

export function ThreatModelTable() {
  const [filter, setFilter] = useState<string>('All');

  const filtered = filter === 'All' ? THREATS : THREATS.filter((t) => t.category === filter);

  return (
    <section id="threat-model" className="py-24 bg-stone-100 dark:bg-stone-900/60 border-y-neo border-stone-900 dark:border-stone-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            Security & Cryptographic Resilience
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            Threat Model: Attack → Defence Matrix
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium">
            We are honest about security limits. No system is &quot;impossible to cheat&quot;—Upasthiti is engineered to make cheating cost more than honest attendance.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400 flex items-center gap-1 mr-2">
            <Filter className="w-3.5 h-3.5" /> Filter by Vector:
          </span>
          {['All', 'Device', 'Network', 'Social', 'Middleman'].map((category) => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`px-3 py-1.5 text-xs font-bold border-2 border-stone-900 dark:border-stone-100 transition-all ${
                filter === category
                  ? 'bg-amber-400 text-stone-950 font-black shadow-none translate-x-0.5 translate-y-0.5'
                  : 'bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 shadow-neo-sm hover:bg-stone-50'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Neo-brutalist Table */}
        <div className="neo-box bg-white dark:bg-stone-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b-2 border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-950 text-xs font-mono uppercase tracking-wider text-stone-800 dark:text-stone-200">
                <th className="p-4 w-[28%]">Adversarial Attack</th>
                <th className="p-4 w-[12%]">Vector</th>
                <th className="p-4 w-[38%]">Upasthiti Layered Defence</th>
                <th className="p-4 w-[22%]">Remaining Practical Limit</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-stone-200 dark:divide-stone-800 text-xs sm:text-sm">
              {filtered.map((row, idx) => (
                <tr key={idx} className="hover:bg-amber-50/40 dark:hover:bg-amber-950/10 transition-colors">
                  <td className="p-4 font-bold text-stone-950 dark:text-stone-100">
                    {row.attack}
                  </td>
                  <td className="p-4">
                    <span className="neo-stamp text-[10px] bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200">
                      {row.category}
                    </span>
                  </td>
                  <td className="p-4 text-stone-800 dark:text-stone-300 font-medium">
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{row.defence}</span>
                    </div>
                  </td>
                  <td className="p-4 text-stone-600 dark:text-stone-400 font-mono text-xs">
                    <div className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{row.remainingLimit}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
