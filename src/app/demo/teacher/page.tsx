'use client';

import React, { useState } from 'react';
import {
  Users,
  Play,
  Lock,
  Shuffle,
  CheckCircle2,
  Copy,
  Check,
  Radio,
} from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { RotatingQRCode } from '@/components/demo/RotatingQRCode';
import confetti from 'canvas-confetti';

export default function TeacherDemoPage() {
  const {
    currentSession,
    records,
    sealedRoot,
    isSessionActive,
    startNewSession,
    simulateFullClassroomCheckin,
    triggerSpotCheck,
    activeSpotChecks,
    resolveSpotCheck,
    sealCurrentSession,
    isOffline,
  } = useUpasthitiStore();

  const [copiedRoot, setCopiedRoot] = useState(false);
  const [isSealing, setIsSealing] = useState(false);

  const handleSeal = async () => {
    setIsSealing(true);
    await sealCurrentSession();
    setIsSealing(false);
    confetti({
      particleCount: 75,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  const handleCopyRoot = () => {
    if (sealedRoot) {
      navigator.clipboard.writeText(sealedRoot);
      setCopiedRoot(true);
      setTimeout(() => setCopiedRoot(false), 2000);
    }
  };

  const presentCount = records.filter((r) => r.status === 'present').length;
  const flaggedCount = records.filter((r) => r.status === 'flagged').length;

  return (
    <div className="space-y-8">
      {/* Session Header Card */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
              TEACHER HUB
            </span>
            {isOffline && (
              <span className="neo-stamp bg-red-500 text-white text-xs animate-pulse">
                OFFLINE QUEUE ACTIVE
              </span>
            )}
            {sealedRoot && (
              <span className="neo-stamp bg-emerald-500 text-white text-xs">
                SEALED & HASH-CHAINED
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-stone-50">
            {currentSession?.classCode} — {currentSession?.courseName}
          </h1>
          <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
            Instructor: {currentSession?.teacherName} &nbsp;|&nbsp; Session ID #{currentSession?.id}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {isSessionActive ? (
            <>
              <button
                onClick={() => simulateFullClassroomCheckin()}
                className="neo-btn bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 hover:bg-stone-100 px-3.5 py-2 text-xs font-bold"
              >
                <Users className="w-3.5 h-3.5 mr-1.5" />
                Simulate Class Check-in
              </button>
              <button
                onClick={() => triggerSpotCheck()}
                disabled={records.length === 0}
                className="neo-btn bg-indigo-600 text-white hover:bg-indigo-500 px-3.5 py-2 text-xs font-bold disabled:opacity-50"
              >
                <Shuffle className="w-3.5 h-3.5 mr-1.5" />
                Draw Spot-Check (10%)
              </button>
              <button
                onClick={handleSeal}
                disabled={records.length === 0 || isSealing}
                className="neo-btn bg-amber-400 hover:bg-amber-300 text-stone-950 px-4 py-2 text-xs font-black shadow-neo disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5 mr-1.5" />
                {isSealing ? 'Sealing...' : 'Seal Session Log'}
              </button>
            </>
          ) : (
            <button
              onClick={() => startNewSession('CSE-402', 'college')}
              className="neo-btn bg-amber-400 text-stone-950 px-4 py-2 text-xs font-black"
            >
              <Play className="w-3.5 h-3.5 mr-1.5" />
              Start Next Session
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Beacon Column + Live Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Rotating QR Beacon & Stats */}
        <div className="lg:col-span-5 space-y-6">
          {currentSession && (
            <RotatingQRCode
              sessionKeyHex={currentSession.sessionKeyHex}
              classCode={currentSession.classCode}
            />
          )}

          {/* Metrics summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="neo-box-sm p-3 bg-white dark:bg-stone-900 text-center">
              <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                {presentCount}
              </span>
              <span className="text-[10px] font-bold block text-stone-500 uppercase mt-0.5">
                Present
              </span>
            </div>
            <div className="neo-box-sm p-3 bg-white dark:bg-stone-900 text-center">
              <span className="text-2xl font-black font-mono text-red-600 dark:text-red-400">
                {flaggedCount}
              </span>
              <span className="text-[10px] font-bold block text-stone-500 uppercase mt-0.5">
                Flagged
              </span>
            </div>
            <div className="neo-box-sm p-3 bg-white dark:bg-stone-900 text-center">
              <span className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
                {records.length > 0
                  ? `${Math.round((presentCount / (currentSession?.totalEnrolled || 20)) * 100)}%`
                  : '0%'}
              </span>
              <span className="text-[10px] font-bold block text-stone-500 uppercase mt-0.5">
                Turnout
              </span>
            </div>
          </div>

          {/* Spot-Check Active Panel */}
          {activeSpotChecks.length > 0 && (
            <div className="neo-box bg-indigo-50 dark:bg-indigo-950/40 p-5 space-y-4 border-indigo-900 dark:border-indigo-400">
              <div className="flex items-center justify-between pb-2 border-b border-indigo-200 dark:border-indigo-800">
                <span className="font-bold text-xs uppercase tracking-wider text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Shuffle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Random Spot-Check (TTE Call)
                </span>
                <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                  Derived from Sealed Root
                </span>
              </div>
              <p className="text-xs text-stone-700 dark:text-stone-300">
                The teacher cannot choose these candidates. Call names in class and mark result:
              </p>

              <div className="space-y-2">
                {activeSpotChecks.map((chk) => (
                  <div
                    key={chk.id}
                    className="p-3 bg-white dark:bg-stone-900 border-2 border-stone-900 dark:border-stone-100 flex items-center justify-between shadow-neo-sm"
                  >
                    <div>
                      <div className="text-xs font-black text-stone-900 dark:text-stone-100">
                        {chk.studentName}
                      </div>
                      <div className="text-[10px] font-mono text-stone-500">
                        Roll: {chk.rollNumber}
                      </div>
                    </div>
                    {chk.result ? (
                      <span
                        className={`text-xs font-bold font-mono px-2 py-0.5 border ${
                          chk.result === 'passed'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-500'
                            : 'bg-red-100 text-red-800 border-red-500'
                        }`}
                      >
                        {chk.result === 'passed' ? '✓ VERIFIED' : '✗ FLAGGED'}
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => resolveSpotCheck(chk.id, 'passed')}
                          className="px-2 py-1 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs border border-black shadow-sm"
                          title="Present in hall"
                        >
                          ✓ Present
                        </button>
                        <button
                          onClick={() => resolveSpotCheck(chk.id, 'failed')}
                          className="px-2 py-1 bg-red-500 hover:bg-red-400 text-white font-black text-xs border border-black shadow-sm"
                          title="Proxy detected (absent)"
                        >
                          ✗ Proxy
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Ingest Ledger & Hash Chain */}
        <div className="lg:col-span-7 space-y-6">
          {/* Cryptographic Sealed Root Box */}
          {sealedRoot && (
            <div className="neo-box bg-emerald-50 dark:bg-emerald-950/40 p-5 space-y-2 border-emerald-900 dark:border-emerald-500">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Session Cryptographically Sealed
                </span>
                <button
                  onClick={handleCopyRoot}
                  className="neo-btn bg-white dark:bg-stone-900 px-2.5 py-1 text-xs font-mono font-bold gap-1"
                >
                  {copiedRoot ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRoot ? 'Copied' : 'Copy Root'}</span>
                </button>
              </div>
              <div className="font-mono text-xs break-all bg-white dark:bg-stone-950 p-2.5 border border-stone-800 text-stone-900 dark:text-stone-100 select-all">
                {sealedRoot}
              </div>
              <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                SHA-256 root hash of {records.length} claims. Tampering with any student record in the future will invalidate this root.
              </p>
            </div>
          )}

          {/* Student Claims Ingest Table */}
          <div className="neo-box bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-500 animate-pulse" />
                <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                  Live Check-In Stream ({records.length} Received)
                </h3>
              </div>
              <span className="text-xs font-mono text-stone-500">
                Hardware Keystore Authenticated
              </span>
            </div>

            {records.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-stone-300 dark:border-stone-800 space-y-3">
                <Users className="w-10 h-10 mx-auto text-stone-400" />
                <p className="text-sm font-bold text-stone-600 dark:text-stone-400">
                  Awaiting student check-ins...
                </p>
                <p className="text-xs font-mono text-stone-500">
                  Students scan the rotating QR beacon or click &quot;Simulate Class Check-in&quot; above.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {records.map((rec, idx) => (
                  <div
                    key={rec.id}
                    className={`p-3 border-2 border-stone-900 dark:border-stone-100 flex items-center justify-between text-xs transition-all ${
                      rec.status === 'flagged'
                        ? 'bg-red-50 dark:bg-red-950/30'
                        : 'bg-stone-50 dark:bg-stone-950/40 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-stone-400 w-5">
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="font-black text-stone-900 dark:text-stone-100">
                          {rec.studentName}
                        </div>
                        <div className="text-[11px] font-mono text-stone-500">
                          {rec.rollNumber} &nbsp;|&nbsp; RSSI: {rec.rssi} dBm
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div className="hidden sm:block font-mono text-[10px] text-stone-500">
                        {rec.signature.slice(0, 14)}...
                      </div>
                      <span
                        className={`neo-stamp text-[10px] ${
                          rec.status === 'present'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                        }`}
                      >
                        {rec.status === 'present' ? 'CLAIM SIGNED' : 'PROXY FLAGGED'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
