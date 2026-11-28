'use client';

import React, { useState } from 'react';
import {
  Fingerprint,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  History,
  FileQuestion,
  Camera,
  RefreshCw,
} from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { MOCK_STUDENTS } from '@/lib/mock';
import confetti from 'canvas-confetti';

export default function StudentDemoPage() {
  const { currentSession, addStudentClaim, records } = useUpasthitiStore();

  // Pick student profile: Rohan Mishra
  const student = MOCK_STUDENTS[0];

  const [isPasskeyModalOpen, setIsPasskeyModalOpen] = useState(false);
  const [passkeyState, setPasskeyState] = useState<'idle' | 'authenticating' | 'success'>('idle');
  const [isSpotCheckActive, setIsSpotCheckActive] = useState(false);
  const [livenessStep, setLivenessStep] = useState<'blink' | 'turn' | 'passed'>('blink');
  const [appealModalOpen, setAppealModalOpen] = useState(false);
  const [appealSuccess, setAppealSuccess] = useState(false);

  // Check if Rohan already claimed in this session
  const studentClaim = records.find((r) => r.studentId === student.id);
  const isPresent = !!studentClaim && studentClaim.status === 'present';

  // Calculate 75% rule metrics
  const totalClassesSoFar = 40;
  const classesAttended = Math.round(totalClassesSoFar * (student.baseAttendancePercent / 100));
  const attendanceRate = Math.round((classesAttended / totalClassesSoFar) * 100);
  // Classes can still miss: e.g. for a 60 class total semester: 60 * 0.25 = 15 max absences.
  const totalSemesterClasses = 60;
  const maxAllowedAbsences = Math.floor(totalSemesterClasses * 0.25);
  const currentAbsences = totalClassesSoFar - classesAttended;
  const classesCanStillMiss = Math.max(0, maxAllowedAbsences - currentAbsences);

  const handleStartScan = () => {
    setIsPasskeyModalOpen(true);
  };

  const handleTriggerPasskey = async () => {
    setPasskeyState('authenticating');
    setTimeout(async () => {
      setPasskeyState('success');
      await addStudentClaim(student.id, 'present');
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      setTimeout(() => {
        setIsPasskeyModalOpen(false);
        setPasskeyState('idle');
      }, 1200);
    }, 1500);
  };

  const handleCompleteLiveness = () => {
    if (livenessStep === 'blink') {
      setLivenessStep('turn');
    } else {
      setLivenessStep('passed');
      setTimeout(() => {
        setIsSpotCheckActive(false);
        setLivenessStep('blink');
      }, 1500);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Student Profile Card */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-amber-400 border-2 border-stone-900 shadow-neo-sm flex items-center justify-center font-black text-xl text-stone-950">
            {student.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-stone-950 dark:text-stone-50">
                {student.name}
              </h1>
              <span className="neo-stamp bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px]">
                KEYSTORE BOUND
              </span>
            </div>
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
              Roll No: {student.rollNumber} &nbsp;|&nbsp; {student.email}
            </p>
          </div>
        </div>

        {/* Attendance 75% Badge */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xs font-mono text-stone-500 uppercase font-bold block">
              Semester Standing
            </span>
            <span
              className={`text-2xl font-black font-mono ${
                attendanceRate >= 75 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'
              }`}
            >
              {attendanceRate}%
            </span>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-emerald-500 flex items-center justify-center font-mono text-xs font-black">
            {classesCanStillMiss}d
          </div>
        </div>
      </div>

      {/* Main Grid: Check-in Action + 75% Rule Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Card 1: Live Class Check-in */}
        <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b-2 border-stone-900 dark:border-stone-100">
              <span className="font-bold text-xs uppercase tracking-wider text-amber-700 dark:text-amber-400 font-mono">
                Active Classroom Presence
              </span>
              <span className="neo-stamp bg-stone-100 dark:bg-stone-800 text-xs">
                {currentSession?.classCode || 'CSE-401'}
              </span>
            </div>

            <h3 className="text-xl font-black text-stone-950 dark:text-stone-50">
              {currentSession?.courseName || 'Distributed Systems & Cryptography'}
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Beacon Active: Dr. Debabrata Jena &nbsp;|&nbsp; Rotating 5s Token
            </p>

            {isPresent ? (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-600 text-emerald-900 dark:text-emerald-200 text-xs font-mono space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Presence Cryptographically Recorded
                </div>
                <p>
                  Claim Signed with Keystore Key #{student.id}-dev. Enqueued into active hash chain.
                </p>
                <div className="text-[10px] opacity-75 break-all">
                  Token: {studentClaim?.token} | Sig: {studentClaim?.signature.slice(0, 24)}...
                </div>
              </div>
            ) : (
              <div className="p-4 bg-stone-50 dark:bg-stone-950 border-2 border-dashed border-stone-300 dark:border-stone-800 text-center space-y-2">
                <QrCode className="w-8 h-8 mx-auto text-amber-500 animate-pulse" />
                <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                  Ready to capture classroom rotating beacon
                </p>
                <p className="text-[11px] font-mono text-stone-500">
                  Scan the projected QR code with device passkey authorization.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2">
            {!isPresent ? (
              <button
                onClick={handleStartScan}
                className="neo-btn w-full bg-amber-400 hover:bg-amber-300 text-stone-950 py-3 text-sm font-black justify-center gap-2"
              >
                <Fingerprint className="w-5 h-5" />
                <span>Scan Beacon & Sign Claim</span>
              </button>
            ) : (
              <button
                onClick={() => setIsSpotCheckActive(true)}
                className="neo-btn w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 text-xs font-bold justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Simulate On-Device Spot-Check Liveness</span>
              </button>
            )}
          </div>
        </div>

        {/* Card 2: The 75% Attendance Standing Rule */}
        <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b-2 border-stone-900 dark:border-stone-100">
              <span className="font-bold text-xs uppercase tracking-wider text-stone-500 font-mono">
                Examination Eligibility (UGC / AICTE)
              </span>
              <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
                75% RULE
              </span>
            </div>

            <h3 className="text-xl font-black text-stone-950 dark:text-stone-50">
              Attendance Health & Miss Budget
            </h3>

            <div className="p-4 bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-800 space-y-3">
              <div className="flex justify-between text-xs font-bold">
                <span>Classes Attended:</span>
                <span className="font-mono">{classesAttended} / {totalClassesSoFar} classes</span>
              </div>
              <div className="w-full h-3 bg-stone-200 dark:bg-stone-800 border border-stone-800">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${attendanceRate}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs pt-1 font-mono">
                <span className="text-stone-500">Threshold: 75% required</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Current: {attendanceRate}% (Safe)
                </span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-600/40 text-amber-950 dark:text-amber-200 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Debarment Buffer:</strong> You can miss up to <strong>{classesCanStillMiss} more classes</strong> this semester before your attendance drops below 75% and triggers university exam debarment.
              </span>
            </div>
          </div>

          <button
            onClick={() => setAppealModalOpen(true)}
            className="neo-btn w-full bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-800 dark:text-stone-200 py-2.5 text-xs font-bold justify-center gap-1.5"
          >
            <FileQuestion className="w-4 h-4" />
            <span>Dispute or Appeal a Missed Session</span>
          </button>
        </div>
      </div>

      {/* Historical Ledger Card */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
          <div className="flex items-center gap-2 font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
            <History className="w-4 h-4 text-amber-500" />
            <span>Cryptographic Attendance Receipt Log</span>
          </div>
          <span className="text-xs font-mono text-stone-500">
            Hardware-Signed Nonces
          </span>
        </div>

        <div className="space-y-2 text-xs">
          {[
            { date: '28 Nov 2026', course: 'CSE-401: Distributed Systems', slot: 'Slot #41208', status: 'Verified Present', hash: 'e811bc64...401d' },
            { date: '26 Nov 2026', course: 'CSE-401: Distributed Systems', slot: 'Slot #41192', status: 'Verified Present', hash: '7fa02189...b921' },
            { date: '24 Nov 2026', course: 'CSE-401: Distributed Systems', slot: 'Slot #41174', status: 'Verified Present', hash: '33da4401...881f' },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-3 border-2 border-stone-900 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <span className="font-black text-stone-900 dark:text-stone-100 block">{item.course}</span>
                <span className="text-[11px] font-mono text-stone-500">{item.date} &nbsp;|&nbsp; {item.slot}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-stone-400 hidden sm:inline">{item.hash}</span>
                <span className="neo-stamp bg-emerald-100 text-emerald-800 text-[10px]">
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Simulated Passkey Modal */}
      {isPasskeyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="neo-box bg-white dark:bg-stone-900 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 pb-3 border-b-2 border-stone-900 dark:border-stone-100">
              <div className="p-2 bg-amber-400 text-stone-950 border border-stone-900">
                <Fingerprint className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-black text-stone-950 dark:text-stone-50 text-base">
                  WebAuthn Passkey Prompt
                </h4>
                <p className="text-[10px] font-mono text-stone-500">
                  Android Keystore / FIDO2 Biometric
                </p>
              </div>
            </div>

            <p className="text-xs text-stone-700 dark:text-stone-300">
              Sign attendance claim for <strong>{currentSession?.classCode}</strong> with your device biometric credential?
            </p>

            <div className="p-3 bg-stone-100 dark:bg-stone-950 font-mono text-[11px] space-y-1">
              <div>Student: {student.name}</div>
              <div>Slot: #{Math.floor(Date.now() / 5000)}</div>
              <div>Token: a9f03d42e811bc64</div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => setIsPasskeyModalOpen(false)}
                className="neo-btn w-1/2 bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleTriggerPasskey}
                disabled={passkeyState !== 'idle'}
                className="neo-btn w-1/2 bg-amber-400 text-stone-950 py-2 text-xs font-black justify-center"
              >
                {passkeyState === 'authenticating' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : passkeyState === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                ) : (
                  'Authorize (Touch ID)'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulated Liveness Spot-Check Modal */}
      {isSpotCheckActive && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="neo-box bg-white dark:bg-stone-900 max-w-sm w-full p-6 space-y-4 shadow-2xl text-center">
            <span className="neo-stamp bg-indigo-100 text-indigo-900 text-xs">
              ON-DEVICE SPOT-CHECK (TTE CHALLENGE)
            </span>
            <h4 className="font-black text-lg text-stone-950 dark:text-stone-50">
              Liveness Verification
            </h4>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              {livenessStep === 'blink'
                ? 'Step 1/2: Please blink both eyes slowly'
                : livenessStep === 'turn'
                ? 'Step 2/2: Gently turn your head to the right'
                : '✓ Liveness Challenge Passed! Signed response returned over BLE.'}
            </p>

            <div className="w-32 h-32 mx-auto rounded-full border-4 border-dashed border-amber-500 bg-stone-100 dark:bg-stone-950 flex items-center justify-center">
              <Camera className="w-12 h-12 text-stone-400 animate-pulse" />
            </div>

            <button
              onClick={handleCompleteLiveness}
              className="neo-btn w-full bg-amber-400 text-stone-950 py-2.5 text-xs font-black"
            >
              {livenessStep === 'blink' ? 'Simulate Blink' : livenessStep === 'turn' ? 'Simulate Head Turn' : 'Close'}
            </button>
          </div>
        </div>
      )}

      {/* Appeal Record Modal */}
      {appealModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="neo-box bg-white dark:bg-stone-900 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h4 className="font-black text-lg text-stone-950 dark:text-stone-50">
              Appeal Attendance Record
            </h4>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Submit proof (medical certificate, university sports duty, approved leave) to the Department Review Committee.
            </p>
            <textarea
              rows={3}
              placeholder="Explain the reason for absence..."
              className="w-full p-2 border-2 border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-950 text-xs font-mono"
            />
            {appealSuccess ? (
              <div className="p-2 bg-emerald-100 text-emerald-800 text-xs font-bold text-center">
                ✓ Appeal #APP-2026-88 submitted to HOD Review Queue!
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => setAppealModalOpen(false)}
                  className="neo-btn w-1/2 bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setAppealSuccess(true);
                    setTimeout(() => {
                      setAppealModalOpen(false);
                      setAppealSuccess(false);
                    }, 1500);
                  }}
                  className="neo-btn w-1/2 bg-amber-400 text-stone-950 py-2 text-xs font-black"
                >
                  Submit Appeal
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
