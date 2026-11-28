'use client';

import React from 'react';
import { ShieldCheck, EyeOff, Lock, Trash2 } from 'lucide-react';

export function PrivacySection() {
  const principles = [
    {
      title: 'Zero Central Biometric Database',
      icon: EyeOff,
      description: 'Upasthiti never collects, uploads, or aggregates facial biometric embeddings on any central cloud server. Face spot-checks operate strictly 1:1 in local RAM on the student’s own smartphone.',
    },
    {
      title: 'DPDP Act 2023 Minors Compliance',
      icon: ShieldCheck,
      description: 'Under India’s Digital Personal Data Protection Act (DPDP), processing minors’ biometric data requires verifiable parental consent. Upasthiti School Mode eliminates biometric processing entirely by counting heads anonymously.',
    },
    {
      title: 'Purpose-Bounded Data Minimisation',
      icon: Lock,
      description: 'Claims contain solely the student roll number, an ephemeral time slot, and a cryptographic signature. Location coordinates (GPS) and background phone telemetry are never requested or stored.',
    },
    {
      title: 'Cryptographic Right to Deletion',
      icon: Trash2,
      description: 'Students who graduate or leave an institution can revoke their registered public key and request cryptographic pseudonymization of historical logs in compliance with Section 12 of the DPDP Act.',
    },
  ];

  return (
    <section id="privacy" className="py-24 bg-[#FAF7F2] dark:bg-[#0A0E1A] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            DPDP Act 2023 & Ethics Manifesto
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            Privacy by Architecture, Not Policy
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium">
            Most institutional systems turn attendance into surveillance. Upasthiti proves presence cryptographically without building dangerous biometric honeypots.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {principles.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div key={idx} className="neo-box bg-white dark:bg-stone-900 p-6 sm:p-8 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-400 text-stone-950 border-2 border-stone-900 shadow-neo-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-black text-stone-950 dark:text-stone-50">
                    {p.title}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed font-medium pt-1">
                  {p.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
