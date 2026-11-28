'use client';

import React from 'react';
import { GraduationCap, School, Briefcase, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function ModesComparison() {
  const modes = [
    {
      title: 'College Mode',
      audience: 'Higher Education & Universities',
      icon: GraduationCap,
      deviceSetup: 'Teacher smartphone + Student smartphones (Android/iOS)',
      primarySignal: '5s Rotating BLE/QR token + Device-signed claims (Passkeys) + Spot-checks',
      privacyModel: 'Zero central face database; 1:1 local spot-check verification only.',
      highlight: 'Sub-60s check-in for 60–120 engineering & arts students.',
      demoRole: 'teacher',
    },
    {
      title: 'School Mode',
      audience: 'Primary & Secondary Schools (Minors)',
      icon: School,
      deviceSetup: 'Teacher smartphone only (Zero devices for children)',
      primarySignal: 'Class-photo headcount (counting, not identification) + Fast tap-to-mark-absent + Reconciliation',
      privacyModel: 'Strict DPDP Act 2023 compliance. Heads are counted, never biometrically identified.',
      highlight: 'Directly powers verified Mid-Day Meal (MDM) welfare grain allocation.',
      demoRole: 'school',
    },
    {
      title: 'Staff & Worker Mode',
      audience: 'Teachers, Anganwadi & ASHA Field Staff',
      icon: Briefcase,
      deviceSetup: 'Staff personal smartphone near registered school hub',
      primarySignal: 'Proximity to school beacon + Random-day on-device selfie liveness + Beneficiary feedback',
      privacyModel: 'Prevents "proxy teacher" salary diversion while protecting teacher privacy.',
      highlight: 'Community and student feedback confirms physical presence of the teacher.',
      demoRole: 'admin',
    },
  ];

  return (
    <section id="modes" className="py-24 bg-[#FAF7F2] dark:bg-[#0A0E1A] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            Modular Deployment Architecture
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            Three Modes, One Unified Platform
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium">
            India&apos;s institutional spectrum spans from high-tech university labs to rural single-room primary schools where children have no personal phones. Upasthiti adapts its signal layer accordingly:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {modes.map((mode, idx) => {
            const Icon = mode.icon;

            return (
              <div
                key={idx}
                className="neo-box bg-white dark:bg-stone-900 p-6 sm:p-8 flex flex-col justify-between space-y-6 hover:-translate-y-1 transition-transform"
              >
                <div className="space-y-4">
                  <div className="w-14 h-14 bg-amber-400 text-stone-950 border-2 border-stone-900 shadow-neo-sm flex items-center justify-center">
                    <Icon className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-stone-950 dark:text-stone-50">
                      {mode.title}
                    </h3>
                    <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-0.5">
                      {mode.audience}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 text-xs sm:text-sm">
                    <div>
                      <span className="font-bold text-stone-900 dark:text-stone-200 block mb-0.5">
                        Hardware Footprint:
                      </span>
                      <p className="text-stone-600 dark:text-stone-400 font-mono text-xs">
                        {mode.deviceSetup}
                      </p>
                    </div>

                    <div>
                      <span className="font-bold text-stone-900 dark:text-stone-200 block mb-0.5">
                        Core Signal:
                      </span>
                      <p className="text-stone-600 dark:text-stone-400 font-medium">
                        {mode.primarySignal}
                      </p>
                    </div>

                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/50 text-emerald-900 dark:text-emerald-300 text-xs">
                      <strong>Privacy Guarantee:</strong> {mode.privacyModel}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t-2 border-stone-200 dark:border-stone-800">
                  <div className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 mb-3">
                    ★ {mode.highlight}
                  </div>
                  <Link
                    href={`/demo?role=${mode.demoRole}`}
                    className="neo-btn w-full bg-amber-400 hover:bg-amber-300 text-stone-950 py-2.5 text-xs font-black justify-center gap-1"
                  >
                    <span>Test {mode.title} Demo</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
