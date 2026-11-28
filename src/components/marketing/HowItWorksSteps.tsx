'use client';

import React, { useState } from 'react';
import { KeyRound, Smartphone, Shuffle, Link2, ShieldCheck, UserCheck, ArrowRight } from 'lucide-react';

interface ProtocolStep {
  step: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  description: string;
  cryptoDetail: string;
  tag: string;
}

const STEPS: ProtocolStep[] = [
  {
    step: '01',
    title: 'Rotating Proximity Token',
    subtitle: 'Temporal freshness from Teacher Hub',
    icon: KeyRound,
    description: 'Every 5 to 10 seconds, the teacher’s phone derives and broadcasts an ephemeral token: HMAC-SHA256(sessionKey, timeSlot). It is transmitted over local Bluetooth Low Energy adverts and simultaneously projected as a rotating QR code.',
    cryptoDetail: 'token = HMAC_SHA256(K_session, floor(time / 5s))[0..8]',
    tag: 'Temporal Proximity',
  },
  {
    step: '02',
    title: 'Device-Bound Signed Claim',
    subtitle: 'Hardware-backed student authenticity',
    icon: Smartphone,
    description: 'The student’s device captures the live token and signs a cryptographic claim payload containing student ID, session ID, time slot, and a local nonce using its hardware-backed private key (Android Keystore / WebAuthn passkey).',
    cryptoDetail: 'claim_signature = ECDSA_Sign(PrivKey_student, {id, slot, token, nonce})',
    tag: 'Device Binding',
  },
  {
    step: '03',
    title: 'Unpredictable Spot-Check',
    subtitle: 'The Indian Railway TTE deterrence model',
    icon: Shuffle,
    description: 'Instead of intrusive biometric scanning for all 60–120 students, a random 10% sample is drawn mathematically from the sealed session root. The teacher conducts a 30-second roll verification or the device prompts an on-device liveness check.',
    cryptoDetail: 'candidates = PseudoRandomSample(seed: SessionRootHash, pool: Claims, k: 10%)',
    tag: 'Deterrence Sampling',
  },
  {
    step: '04',
    title: 'Cryptographic Hash Chain Seal',
    subtitle: 'Tamper-evident, offline-verifiable ledger',
    icon: Link2,
    description: 'Every recorded claim is appended into an immutable hash chain: h_i = SHA256(h_{i-1} || record_i). Once sealed, the session root is locked. Altering even a single bit in any record breaks the entire chain.',
    cryptoDetail: 'h_i = SHA256(h_{i-1} || RecordData); SessionRoot = h_final',
    tag: 'Immutable Ledger',
  },
  {
    step: '05',
    title: 'Server Verification & Forensic Anomaly Tests',
    subtitle: 'Statistical fraud detection',
    icon: ShieldCheck,
    description: 'Upon reconnection, logs sync idempotently. The server verifies each ECDSA signature and hash link, and runs statistical forensics: flagging round-number heaping, zero-variance stability, and duplicate cross-school ghost enrolments.',
    cryptoDetail: 'Forensics: Heaping tests, Variance test σ², Cross-Institution Dedup',
    tag: 'Forensic Audit',
  },
  {
    step: '06',
    title: 'Parent Direct Citizen Audit',
    subtitle: 'Bypassing the corrupt middleman',
    icon: UserCheck,
    description: 'At month-end, parents receive a concise summary: "Your child attended 18 days and received 18 mid-day meals. Reply 1 to confirm, 2 to dispute." Disputes route directly to the District Auditor queue—completely bypassing the school administration.',
    cryptoDetail: 'Citizen Audit: Direct SMS/IVR/App Callback → Escalate to District Auditor',
    tag: 'Middleman Bypass',
  },
];

export function HowItWorksSteps() {
  const [activeStep, setActiveStep] = useState<number>(0);

  return (
    <section id="how-it-works" className="py-24 bg-[#FAF7F2] dark:bg-[#0A0E1A] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            Cryptographic Protocol Specification
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            How Upasthiti Works, Step by Step
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium">
            A 6-layer protocol designed to withstand rural offline environments, adversarial proxy networks, and dishonest institutional operators.
          </p>
        </div>

        {/* Step Indicator Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
          {STEPS.map((s, idx) => (
            <button
              key={s.step}
              onClick={() => setActiveStep(idx)}
              className={`p-3 border-2 border-stone-900 dark:border-stone-100 text-left transition-all ${
                activeStep === idx
                  ? 'bg-amber-400 text-stone-950 translate-x-1 translate-y-1 shadow-none font-black'
                  : 'bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-300 shadow-neo-sm hover:bg-stone-50 dark:hover:bg-stone-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span className="font-bold">STEP {s.step}</span>
                <span className="text-[10px] opacity-75">{s.tag}</span>
              </div>
              <div className="text-xs sm:text-sm font-bold truncate">{s.title}</div>
            </button>
          ))}
        </div>

        {/* Active Step Feature Box */}
        {(() => {
          const current = STEPS[activeStep];
          const StepIcon = current.icon;

          return (
            <div className="neo-box bg-white dark:bg-stone-900 p-6 sm:p-10 relative overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Visual Icon Column */}
                <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700 shadow-neo-sm">
                  <div className="w-20 h-20 bg-amber-400 border-2 border-stone-900 shadow-neo flex items-center justify-center mb-4">
                    <StepIcon className="w-10 h-10 text-stone-950" />
                  </div>
                  <div className="text-center">
                    <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest">
                      PHASE {current.step}
                    </span>
                    <h4 className="text-xl font-black text-stone-950 dark:text-stone-50 mt-1">
                      {current.title}
                    </h4>
                    <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
                      {current.subtitle}
                    </p>
                  </div>
                </div>

                {/* Narrative Details */}
                <div className="lg:col-span-8 space-y-5">
                  <div className="space-y-2">
                    <span className="neo-stamp bg-stone-950 text-white dark:bg-stone-100 dark:text-stone-950 text-xs">
                      PROTOCOL MECHANISM
                    </span>
                    <p className="text-base sm:text-lg text-stone-800 dark:text-stone-200 leading-relaxed font-medium">
                      {current.description}
                    </p>
                  </div>

                  {/* Cryptographic Primitive Box */}
                  <div className="bg-stone-900 text-amber-300 p-4 border-2 border-stone-900 dark:border-stone-100 font-mono text-xs sm:text-sm shadow-neo-sm overflow-x-auto">
                    <div className="text-[10px] text-stone-400 uppercase tracking-wider mb-1 font-bold">
                      Formal Primitive Definition:
                    </div>
                    <code>{current.cryptoDetail}</code>
                  </div>

                  {/* Next Step Navigation */}
                  <div className="flex items-center justify-between pt-4 border-t border-stone-200 dark:border-stone-800">
                    <button
                      onClick={() => setActiveStep((prev) => (prev > 0 ? prev - 1 : STEPS.length - 1))}
                      className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100"
                    >
                      ← Previous Phase
                    </button>
                    <button
                      onClick={() => setActiveStep((prev) => (prev < STEPS.length - 1 ? prev + 1 : 0))}
                      className="neo-btn bg-amber-400 text-stone-950 px-4 py-2 text-xs font-black"
                    >
                      <span>Next Phase ({STEPS[(activeStep + 1) % STEPS.length].step})</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </section>
  );
}
