'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    q: 'How does Upasthiti work in rural basements or schools with ZERO internet connectivity?',
    a: 'Upasthiti is completely offline-first. The teacher’s phone serves as the local cryptographic hub. It derives session keys and rotating HMAC tokens locally. Student claims are captured over Bluetooth Low Energy GATT (or queued in local IndexedDB) and hash-chained into a sealed session root on the teacher’s phone. When internet becomes available days later, the signed root syncs idempotently.',
  },
  {
    q: 'Why not simply use face recognition for every student?',
    a: 'Scanning 60–120 individual faces in an Indian lecture hall takes 5 to 10 minutes of valuable instructional time, requires heavy network bandwidth, and creates massive privacy and legal liabilities under the DPDP Act 2023. By contrast, Upasthiti’s cryptographic check-in finishes in parallel in under 60 seconds with 0 facial databases.',
  },
  {
    q: 'What prevents a student from screenshotting the rotating QR and sending it to a friend at home?',
    a: 'The QR token rotates every 5 to 10 seconds. Even if an ultra-fast streaming video link is set up, a remote student cannot answer the in-person spot-check (the teacher calling their name or demanding an on-device liveness challenge). Compounded across 10 to 20 classes, the mathematical catch rate exceeds 88%.',
  },
  {
    q: 'How does School Mode protect children who do not own smartphones?',
    a: 'In primary and secondary schools, students have no devices. Upasthiti takes one wide-angle class photo to count heads anonymously (detection only, not identification). The teacher taps absentees on a "likely absent first" sorted roll list, and the system flags a reconciliation warning if marked absentees diverge from the computer-vision headcount by more than ±2.',
  },
  {
    q: 'Does using the teacher’s phone as a hub drain its battery?',
    a: 'Bluetooth Low Energy (BLE) advertisements and Web Crypto HMAC calculations use negligible battery—benchmarked at less than 1.8% battery consumption for a full 50-minute classroom session on standard budget Android phones.',
  },
  {
    q: 'How does the Parent Direct Citizen Audit stop data-entry middlemen from faking mid-day meal counts?',
    a: 'School clerks and headmasters currently submit aggregated spreadsheets that cannot be verified by outside auditors. Upasthiti sends parents an automated monthly summary of days attended and meals served. If a school falsely claims a child received 20 meals when they were absent for 5 days, the parent taps "Dispute", and the ticket routes directly to the District Auditor—completely bypassing the school administration.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-24 bg-stone-100 dark:bg-stone-900/60 border-t-neo border-stone-900 dark:border-stone-100 transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-16">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            Answers for Teachers, Students & Administrators
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div
                key={idx}
                className="neo-box bg-white dark:bg-stone-900 border-2 border-stone-900 dark:border-stone-100 overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 font-black text-base sm:text-lg text-stone-950 dark:text-stone-50 hover:bg-stone-50 dark:hover:bg-stone-850 transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-amber-600 dark:text-amber-400 text-sm">
                      0{idx + 1}.
                    </span>
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-amber-500' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 text-sm sm:text-base text-stone-700 dark:text-stone-300 font-medium leading-relaxed border-t border-stone-200 dark:border-stone-800">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
