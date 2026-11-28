'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Shuffle,
  ShieldAlert,
  Flame,
} from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { verifyHashChain } from '@/lib/crypto';
import confetti from 'canvas-confetti';

export default function AuditorDemoPage() {
  const {
    hashBlocks,
    sealedRoot,
    isTampered,
    tamperedRecordIndex,
    toggleTamperRecord,
    parentSummaries,
  } = useUpasthitiStore();

  const [verificationResult, setVerificationResult] = useState<{
    isValid: boolean;
    brokenIndex?: number;
    durationMs?: number;
  }>({ isValid: true });

  const [isVerifying, setIsVerifying] = useState(false);
  const [surpriseSampleSession, setSurpriseSampleSession] = useState<string | null>(null);

  // Automatically run hash-chain verification when blocks change or tamper is toggled
  const runVerification = async () => {
    setIsVerifying(true);
    const t0 = performance.now();
    const result = await verifyHashChain(hashBlocks, sealedRoot || '');
    const duration = performance.now() - t0;
    setIsVerifying(false);

    setVerificationResult({
      isValid: result.isValid,
      brokenIndex: result.brokenIndex,
      durationMs: Math.round(duration * 100) / 100,
    });

    if (result.isValid && hashBlocks.length > 0 && !isTampered) {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    }
  };

  useEffect(() => {
    runVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hashBlocks, isTampered, sealedRoot]);

  const handleDrawSurpriseVisit = () => {
    const samplePool = [
      'Kalyanpur High School — Class X-A (28 Nov 2026)',
      'Chandaka Utkal Vidyapeeth — Class IX-B (27 Nov 2026)',
      'Baramunda Adarsha Vidyalaya — Class VIII (26 Nov 2026)',
      'Patia Model School — Class VII-C (25 Nov 2026)',
    ];
    const picked = samplePool[Math.floor(Math.random() * samplePool.length)];
    setSurpriseSampleSession(picked);
  };

  const disputedSummaries = parentSummaries.filter((p) => p.status === 'disputed');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="neo-stamp bg-indigo-600 text-white text-xs">
              INDEPENDENT AUDITOR & INSPECTOR TOOL
            </span>
            <span className="neo-stamp bg-stone-100 dark:bg-stone-800 text-xs">
              BROWSER-SIDE WEB CRYPTO RE-COMPUTATION
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-stone-50">
            District Independent Audit & Tamper Detection Engine
          </h1>
          <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
            Cryptographic Integrity Verifier &nbsp;|&nbsp; Parent Citizen Disputes &nbsp;|&nbsp; Unpredictable Inspection Sampler
          </p>
        </div>

        <button
          onClick={runVerification}
          disabled={isVerifying}
          className="neo-btn bg-amber-400 hover:bg-amber-300 text-stone-950 px-4 py-2 text-xs font-black shadow-neo gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
          <span>Re-Verify Session Chain</span>
        </button>
      </div>

      {/* Tamper Simulation Interactive Box */}
      <div
        className={`neo-box p-6 border-2 transition-all ${
          isTampered
            ? 'bg-red-50 dark:bg-red-950/40 border-red-600'
            : 'bg-white dark:bg-stone-900 border-stone-900 dark:border-stone-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-stone-900 dark:border-stone-100">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-red-500 animate-pulse" />
              <h3 className="text-xl font-black text-stone-950 dark:text-stone-50">
                Interactive Tamper Simulation Playground
              </h3>
            </div>
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400 mt-1">
              Simulate a corrupt school operator altering a student&apos;s attendance record in the database.
            </p>
          </div>

          <button
            onClick={() => toggleTamperRecord(3)}
            disabled={hashBlocks.length === 0}
            className={`neo-btn px-4 py-2 text-xs font-black shadow-neo transition-all ${
              isTampered
                ? 'bg-emerald-500 text-white hover:bg-emerald-400'
                : 'bg-red-500 text-white hover:bg-red-400'
            }`}
          >
            {isTampered ? '✓ Restore Honest Session Log' : '⚡ Mutate Record #4 (Inject Tamper)'}
          </button>
        </div>

        {/* Verification Status Banner */}
        <div className="mt-4 p-4 border-2 border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-950 flex flex-wrap items-center justify-between gap-4 shadow-neo-sm">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 border border-black ${
                verificationResult.isValid ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white animate-bounce'
              }`}
            >
              {verificationResult.isValid ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <AlertOctagon className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="text-sm font-black text-stone-950 dark:text-stone-50">
                {verificationResult.isValid
                  ? 'Cryptographic Verification Passed (100% Chain Intact)'
                  : `🚨 VERIFICATION FAILED AT BLOCK #${(verificationResult.brokenIndex || 0) + 1}`}
              </div>
              <div className="text-xs font-mono text-stone-500">
                {verificationResult.isValid
                  ? `Recomputed ${hashBlocks.length} SHA-256 blocks in ${verificationResult.durationMs || 0.8} ms. All cryptographic hash links continuous.`
                  : 'Hash link discontinuity detected. A bit was altered after session sealing!'}
              </div>
            </div>
          </div>

          <span
            className={`neo-stamp text-xs ${
              verificationResult.isValid
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-red-100 text-red-900 animate-pulse'
            }`}
          >
            {verificationResult.isValid ? 'VERIFIED_VALID' : 'TAMPER_DETECTED'}
          </span>
        </div>

        {/* Visual Hash Chain Blocks Display */}
        {hashBlocks.length > 0 && (
          <div className="mt-6 space-y-3">
            <div className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
              Cryptographic Hash Block Sequence:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {hashBlocks.slice(0, 8).map((blk, idx) => {
                const isCorruptedBlock = isTampered && tamperedRecordIndex === idx;

                return (
                  <div
                    key={idx}
                    className={`p-3 border-2 border-stone-900 dark:border-stone-100 text-xs font-mono space-y-1.5 transition-all ${
                      isCorruptedBlock
                        ? 'bg-red-100 dark:bg-red-950 border-red-600 text-red-900 dark:text-red-200 ring-2 ring-red-500'
                        : 'bg-stone-50 dark:bg-stone-950'
                    }`}
                  >
                    <div className="flex justify-between font-bold">
                      <span>BLOCK #{idx + 1}</span>
                      <span className={isCorruptedBlock ? 'text-red-600 font-black' : 'text-stone-500'}>
                        {blk.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="truncate font-semibold text-stone-900 dark:text-stone-100">
                      {blk.studentName}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">
                      Prev: {blk.previousHash.slice(0, 10)}...
                    </div>
                    <div className="text-[10px] text-amber-600 truncate font-bold">
                      Hash: {blk.currentHash.slice(0, 10)}...
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grid: Parent Citizen Disputes Queue + Surprise Inspection Sampler */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Parent Citizen Dispute Queue (Middleman Bypass) */}
        <div className="lg:col-span-7 neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                Direct Citizen Dispute Queue ({disputedSummaries.length} Pending)
              </h3>
            </div>
            <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
              MIDDLEMAN BYPASS
            </span>
          </div>

          <p className="text-xs text-stone-600 dark:text-stone-400">
            These dispute tickets were filed directly by parents via the monthly confirmation audit. The school headmaster cannot view or edit this queue:
          </p>

          <div className="space-y-3">
            {disputedSummaries.map((d) => (
              <div
                key={d.id}
                className="p-4 border-2 border-stone-900 dark:border-stone-100 bg-red-50 dark:bg-red-950/30 space-y-2 text-xs"
              >
                <div className="flex justify-between font-bold text-stone-950 dark:text-stone-100">
                  <span>Student: {d.studentName} ({d.rollNumber})</span>
                  <span className="text-red-600 font-mono">CASE #{d.id.toUpperCase()}</span>
                </div>
                <div className="text-stone-600 dark:text-stone-400 font-mono text-[11px]">
                  School: {d.schoolName} &nbsp;|&nbsp; Guardian: {d.guardianName} ({d.guardianPhone})
                </div>
                <div className="p-2.5 bg-white dark:bg-stone-900 border border-red-300 dark:border-red-900 font-mono text-stone-800 dark:text-stone-200">
                  &quot;{d.disputeReason}&quot;
                </div>
                <div className="flex justify-between items-center pt-1 text-[11px]">
                  <span className="text-stone-500">Reported via Citizen Audit SMS/App</span>
                  <button className="neo-btn bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 px-3 py-1 text-xs font-bold">
                    Assign Inspector
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Surprise Inspection Sampler */}
        <div className="lg:col-span-5 neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
            <div className="flex items-center gap-2">
              <Shuffle className="w-4 h-4 text-indigo-500" />
              <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                Post-Session Surprise Sampler
              </h3>
            </div>
            <span className="neo-stamp bg-stone-100 dark:bg-stone-800 text-xs">
              UNPREDICTABLE AUDIT
            </span>
          </div>

          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            The spot-check mathematics applied to institutions: The server randomly selects historical sessions <em>after the fact</em> for physical inspection, making it impossible for schools to prepare fake rolls in advance.
          </p>

          <button
            onClick={handleDrawSurpriseVisit}
            className="neo-btn w-full bg-amber-400 hover:bg-amber-300 text-stone-950 py-3 text-xs font-black justify-center gap-2"
          >
            <Shuffle className="w-4 h-4" />
            <span>Draw Random Surprise Audit Target</span>
          </button>

          {surpriseSampleSession && (
            <div className="p-4 bg-amber-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700 text-xs space-y-1.5 shadow-neo-sm">
              <span className="font-mono text-amber-700 dark:text-amber-400 font-bold block">
                ★ Selected for Surprise Inspection:
              </span>
              <p className="font-bold text-stone-950 dark:text-stone-100">
                {surpriseSampleSession}
              </p>
              <p className="text-[11px] text-stone-500">
                Block Education Officer notified with sealed session hash. Physical headcount validation initiated.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
