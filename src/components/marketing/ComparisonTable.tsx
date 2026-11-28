'use client';

import React from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';

export function ComparisonTable() {
  const comparisons = [
    {
      feature: 'Identity Verification Integrity',
      singleSignal: 'None: Friend types roll # or takes QR screenshot',
      refRepo: 'Unsigned JSON: Any student writes friend’s matric # to ESP32',
      upasthiti: 'Device-bound cryptographic signature (Passkey / Android Keystore)',
      upasthitiWins: true,
    },
    {
      feature: 'Temporal Freshness Proof',
      singleSignal: 'Trusted client clock (Easy to spoof/replay)',
      refRepo: 'Trusted client timestamp; ESP32 uptime clock mismatch',
      upasthiti: 'Rotating 5s HMAC-SHA256 token derived from session key',
      upasthitiWins: true,
    },
    {
      feature: 'Extra Hardware Requirement',
      singleSignal: 'Requires Biometric Kiosk / Wall camera',
      refRepo: 'Requires ESP32 microcontroller + continuous power in room',
      upasthiti: 'Zero extra hardware: Teacher’s personal phone is the hub',
      upasthitiWins: true,
    },
    {
      feature: 'Duplicate Claim Protection',
      singleSignal: 'Often missing or relies on server database sync',
      refRepo: 'None: Appends duplicates into RAM vector without unique check',
      upasthiti: 'Enforced unique constraints per (session, student) & (session, device)',
      upasthitiWins: true,
    },
    {
      feature: 'Offline Resilience & Persistence',
      singleSignal: 'Completely broken if internet is absent',
      refRepo: 'Volatile RAM only: Power cut on ESP32 loses all class attendance',
      upasthiti: 'SHA-256 hash-chained log on teacher device; Dexie IndexedDB sync',
      upasthitiWins: true,
    },
    {
      feature: 'Anti-Proxy Spot-Check Layer',
      singleSignal: 'None: In-range once equals 100% attendance',
      refRepo: 'None: In Bluetooth range once marks student permanently',
      upasthiti: 'Unpredictable 10% spot-checks drawn from sealed root (TTE model)',
      upasthitiWins: true,
    },
    {
      feature: 'Minors & Welfare (DPDP Act)',
      singleSignal: 'Builds illegal face biometric databases of children',
      refRepo: 'No privacy design or school welfare outputs',
      upasthiti: 'School Mode counts heads without identifying children; verified Mid-Day Meals',
      upasthitiWins: true,
    },
    {
      feature: 'Middleman Inflation & Ghost Detection',
      singleSignal: 'Corrupt operators freely inflate portal attendance counts',
      refRepo: 'Backend stores only user profiles; zero attendance analytics',
      upasthiti: 'Nightly statistical forensics (heaping, variance) + direct parent audit bypass',
      upasthitiWins: true,
    },
  ];

  return (
    <section className="py-24 bg-stone-100 dark:bg-stone-900/60 border-y-neo border-stone-900 dark:border-stone-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            Architectural Evaluation & Prior Work
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            Comparison: Baseline Apps vs Reference Repo vs Upasthiti
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium">
            How Upasthiti resolves the 10 structural vulnerabilities discovered in typical single-signal attendance apps and the baseline BLE academic reference design:
          </p>
        </div>

        <div className="neo-box bg-white dark:bg-stone-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b-2 border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-950 text-xs font-mono uppercase tracking-wider text-stone-800 dark:text-stone-200">
                <th className="p-4 w-[24%]">Capability / Vulnerability</th>
                <th className="p-4 w-[24%] text-stone-500">Typical Single-Signal Apps</th>
                <th className="p-4 w-[24%] text-stone-600 dark:text-stone-400">Reference BLE Repo (ESP32)</th>
                <th className="p-4 w-[28%] bg-amber-400/20 text-stone-950 dark:text-stone-50 font-black">Upasthiti Protocol</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-stone-200 dark:divide-stone-800 text-xs sm:text-sm">
              {comparisons.map((row, idx) => (
                <tr key={idx} className="hover:bg-amber-50/30 dark:hover:bg-amber-950/10">
                  <td className="p-4 font-bold text-stone-950 dark:text-stone-100">
                    {row.feature}
                  </td>
                  <td className="p-4 text-stone-600 dark:text-stone-400 text-xs">
                    <div className="flex items-start gap-1">
                      <X className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <span>{row.singleSignal}</span>
                    </div>
                  </td>
                  <td className="p-4 text-stone-600 dark:text-stone-400 text-xs">
                    <div className="flex items-start gap-1">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{row.refRepo}</span>
                    </div>
                  </td>
                  <td className="p-4 bg-amber-50/50 dark:bg-amber-950/20 font-semibold text-stone-950 dark:text-stone-50 text-xs">
                    <div className="flex items-start gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{row.upasthiti}</span>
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
