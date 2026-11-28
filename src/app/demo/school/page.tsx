'use client';

import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  Utensils,
  MessageSquare,
} from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { MOCK_STUDENTS } from '@/lib/mock';
import confetti from 'canvas-confetti';

export default function SchoolDemoPage() {
  const {
    schoolPhotoHeadcount,
    setSchoolPhotoHeadcount,
    schoolAbsentees,
    toggleSchoolAbsentee,
    schoolMarkedPresentCount,
  } = useUpasthitiStore();

  const [isSealed, setIsSealed] = useState(false);

  // Sort students "likely absent first" based on historical absence rate
  const sortedStudents = [...MOCK_STUDENTS].sort(
    (a, b) => b.historicalAbsenceRate - a.historicalAbsenceRate
  );

  // Reconciliation logic: marked present vs photo headcount (allowed threshold +/- 2)
  const discrepancy = Math.abs(schoolMarkedPresentCount - schoolPhotoHeadcount);
  const isReconciled = discrepancy <= 2;

  const handleSealRecord = () => {
    setIsSealed(true);
    confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
  };

  return (
    <div className="space-y-8">
      {/* School Mode Header */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="neo-stamp bg-emerald-400 text-stone-950 text-xs">
              SCHOOL MODE (MINORS)
            </span>
            <span className="neo-stamp bg-stone-100 dark:bg-stone-800 text-xs">
              COUNT, DON&apos;T IDENTIFY
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-stone-50">
            Kalyanpur Primary School — Class V (Morning Session)
          </h1>
          <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
            Teacher: Smt. Minati Behera &nbsp;|&nbsp; 50 Enrolled &nbsp;|&nbsp; DPDP Act 2023 Compliant
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSealRecord}
            disabled={!isReconciled || isSealed}
            className="neo-btn bg-amber-400 hover:bg-amber-300 text-stone-950 px-4 py-2 text-xs font-black shadow-neo disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            {isSealed ? 'Session Sealed & Meals Dispatched' : 'Reconcile & Seal Welfare Log'}
          </button>
        </div>
      </div>

      {/* Main Grid: Photo Headcount Detection + Fast Roll List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Photo Headcount & Mid-Day Meal Card */}
        <div className="lg:col-span-6 space-y-6">
          {/* Class Photo Headcount Simulation Card */}
          <div className="neo-box bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-amber-500" />
                <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                  Step 1: Anonymous Class Photo Headcount
                </h3>
              </div>
              <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 px-2 py-0.5 border border-amber-400">
                ZERO FACE DATA SAVED
              </span>
            </div>

            {/* Simulated Classroom Viewport with Detection Bounding Boxes */}
            <div className="relative w-full h-[240px] bg-stone-900 border-2 border-stone-900 dark:border-stone-700 overflow-hidden flex items-center justify-center">
              {/* Classroom background stipple */}
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#F59E0B_1px,transparent_1px)] [background-size:16px_16px]" />

              {/* Grid of detected student heads */}
              <div className="relative z-10 grid grid-cols-8 gap-2 p-4 w-full h-full">
                {Array.from({ length: 48 }).map((_, i) => (
                  <div
                    key={i}
                    className="border-2 border-emerald-400 bg-emerald-500/20 flex flex-col items-center justify-center p-0.5 text-[8px] font-mono text-emerald-300 font-bold animate-pulse"
                    title={`Child #${i + 1} detected`}
                  >
                    <span>#{i + 1}</span>
                  </div>
                ))}
              </div>

              {/* HUD Overlay */}
              <div className="absolute top-2 left-2 bg-black/80 text-emerald-400 px-2 py-1 font-mono text-[10px] border border-emerald-500/40">
                DETECTED_HEADS: {schoolPhotoHeadcount} (YOLOv8-Nano on device)
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="text-xs font-mono text-stone-600 dark:text-stone-400">
                AI Headcount: <strong className="text-stone-900 dark:text-stone-100">{schoolPhotoHeadcount} children</strong>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSchoolPhotoHeadcount(Math.max(40, schoolPhotoHeadcount - 1))}
                  className="px-2 py-0.5 border border-stone-700 font-mono text-xs font-bold"
                  title="Adjust headcount down"
                >
                  -1
                </button>
                <button
                  onClick={() => setSchoolPhotoHeadcount(Math.min(50, schoolPhotoHeadcount + 1))}
                  className="px-2 py-0.5 border border-stone-700 font-mono text-xs font-bold"
                  title="Adjust headcount up"
                >
                  +1
                </button>
              </div>
            </div>
          </div>

          {/* Reconciliation Status Alert Box */}
          <div
            className={`p-4 border-2 border-stone-900 dark:border-stone-100 space-y-2 shadow-neo-sm ${
              isReconciled
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600'
                : 'bg-amber-100 dark:bg-amber-950/80 border-amber-600 animate-pulse'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-black uppercase flex items-center gap-1.5">
                {isReconciled ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                Headcount Reconciliation Check
              </span>
              <span className="neo-stamp text-[10px]">
                {isReconciled ? 'RECONCILED (±2)' : 'MISMATCH DETECTED'}
              </span>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 leading-snug">
              Photo Count: <strong>{schoolPhotoHeadcount}</strong> &nbsp;|&nbsp;
              Roll Marked Present: <strong>{schoolMarkedPresentCount}</strong> &nbsp;|&nbsp;
              Discrepancy: <strong>{discrepancy} students</strong>
            </div>
            {!isReconciled && (
              <p className="text-xs font-mono text-amber-900 dark:text-amber-200">
                ⚠️ Warning: Marked attendance diverges from physical classroom headcount by &gt; 2. Please re-check absentees before sealing welfare grain dispatch.
              </p>
            )}
          </div>

          {/* Mid-Day Meal (MDM) Allocation Card */}
          <div className="neo-box bg-white dark:bg-stone-900 p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-stone-900 dark:border-stone-100">
              <Utensils className="w-4 h-4 text-amber-500" />
              <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                Mid-Day Meal (PM POSHAN) Welfare Dispatch
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-800">
                <span className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
                  {schoolMarkedPresentCount} Meals
                </span>
                <span className="text-[10px] font-bold block text-stone-500 uppercase mt-0.5">
                  Authorized Portions
                </span>
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-800">
                <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                  {schoolMarkedPresentCount * 100}g
                </span>
                <span className="text-[10px] font-bold block text-stone-500 uppercase mt-0.5">
                  Grain Allocation (Rice/Dal)
                </span>
              </div>
            </div>
            <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
              The welfare grain allocation is cryptographically bound to the sealed headcount, making contractor over-invoicing impossible.
            </p>
          </div>

          {/* SMS Fallback Explainer */}
          <div className="p-4 bg-stone-100 dark:bg-stone-950 border border-stone-800 text-xs font-mono text-stone-700 dark:text-stone-300 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-stone-100">
              <MessageSquare className="w-3.5 h-3.5 text-amber-500" />
              Feature Phone SMS Fallback Stub:
            </div>
            <p>
              In extreme remote tribal pockets without smartphone coverage, teachers SMS:
            </p>
            <code className="bg-white dark:bg-stone-900 p-1 border border-stone-400 block font-bold text-amber-700 dark:text-amber-400">
              UPASTHITI SCH-KALYANPUR V-A 46
            </code>
            <p className="text-[10px] text-stone-500">
              Lower cryptographic assurance, but preserves welfare continuity without disruption.
            </p>
          </div>
        </div>

        {/* Right Column: Likely-Absent-First Fast Roll List */}
        <div className="lg:col-span-6 space-y-4">
          <div className="neo-box bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
              <div>
                <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                  Step 2: Fast Tap-to-Mark-Absent Roll
                </h3>
                <p className="text-[11px] font-mono text-stone-500">
                  Sorted &quot;Likely Absent First&quot; via Historical Absences (Takes &lt; 20s)
                </p>
              </div>
              <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
                TAP TO TOGGLE ABSENT
              </span>
            </div>

            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {sortedStudents.map((stu) => {
                const isAbsent = schoolAbsentees.includes(stu.id);

                return (
                  <button
                    key={stu.id}
                    onClick={() => toggleSchoolAbsentee(stu.id)}
                    className={`w-full p-3 border-2 border-stone-900 dark:border-stone-100 flex items-center justify-between text-left transition-all ${
                      isAbsent
                        ? 'bg-red-50 dark:bg-red-950/40 border-red-600'
                        : 'bg-stone-50 dark:bg-stone-950 hover:bg-stone-100 dark:hover:bg-stone-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 border border-stone-900 flex items-center justify-center font-bold text-xs ${
                          isAbsent ? 'bg-red-500 text-white' : 'bg-emerald-500 text-stone-950'
                        }`}
                      >
                        {isAbsent ? 'ABS' : 'PR'}
                      </div>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-stone-950 dark:text-stone-50">
                          {stu.name}
                        </div>
                        <div className="text-[10px] font-mono text-stone-500">
                          Roll: {stu.rollNumber} &nbsp;|&nbsp; Hist. Absence: {Math.round(stu.historicalAbsenceRate * 100)}%
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 border ${
                        isAbsent
                          ? 'bg-red-100 text-red-900 border-red-500'
                          : 'bg-emerald-100 text-emerald-900 border-emerald-500'
                      }`}
                    >
                      {isAbsent ? 'MARKED ABSENT' : 'PRESENT'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
