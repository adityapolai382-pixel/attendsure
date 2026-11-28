'use client';

import React, { useState } from 'react';
import { BarChart3, Activity, AlertOctagon, HelpCircle } from 'lucide-react';

export function TamperTestsExplainer() {
  const [activeTab, setActiveTab] = useState<'heaping' | 'stability' | 'benford'>('heaping');

  return (
    <section className="py-24 bg-[#FAF7F2] dark:bg-[#0A0E1A] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            §1b Statistical Forensic Architecture
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            How Middlemen Leave Fingerprints
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium leading-relaxed">
            When humans invent attendance numbers to claim mid-day-meal rations or institutional funding, they inevitably leave psychological artifacts. Upasthiti runs automated nightly statistical forensics:
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap gap-2 sm:gap-3 mb-8">
          <button
            onClick={() => setActiveTab('heaping')}
            className={`neo-btn px-4 py-2 text-xs sm:text-sm font-bold ${
              activeTab === 'heaping'
                ? 'bg-amber-400 text-stone-950 translate-x-0.5 translate-y-0.5 shadow-none'
                : 'bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200'
            }`}
          >
            <BarChart3 className="w-4 h-4 mr-1.5 inline" />
            1. Round-Number Heaping
          </button>
          <button
            onClick={() => setActiveTab('stability')}
            className={`neo-btn px-4 py-2 text-xs sm:text-sm font-bold ${
              activeTab === 'stability'
                ? 'bg-amber-400 text-stone-950 translate-x-0.5 translate-y-0.5 shadow-none'
                : 'bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200'
            }`}
          >
            <Activity className="w-4 h-4 mr-1.5 inline" />
            2. &quot;Too-Perfect&quot; Stability
          </button>
          <button
            onClick={() => setActiveTab('benford')}
            className={`neo-btn px-4 py-2 text-xs sm:text-sm font-bold ${
              activeTab === 'benford'
                ? 'bg-amber-400 text-stone-950 translate-x-0.5 translate-y-0.5 shadow-none'
                : 'bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200'
            }`}
          >
            <HelpCircle className="w-4 h-4 mr-1.5 inline" />
            3. Why Not Benford&apos;s Law?
          </button>
        </div>

        {/* Dynamic Explainer Card */}
        <div className="neo-box bg-white dark:bg-stone-900 p-6 sm:p-10">
          {activeTab === 'heaping' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <span className="neo-stamp bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-300 text-xs">
                  PSYCHOLOGICAL ARTIFACT #1
                </span>
                <h3 className="text-2xl font-black text-stone-950 dark:text-stone-50">
                  Round-Number Heaping (Spikes at 40, 45, 50)
                </h3>
                <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
                  When corrupt data-entry operators fabricate records after hours without counting children, they gravitate subconsciously toward multiples of 5 and 10. Real human attendance displays natural Poisson or Binomial dispersion.
                </p>
                <div className="bg-stone-50 dark:bg-stone-950 p-4 border-2 border-stone-900 dark:border-stone-700 font-mono text-xs space-y-1">
                  <div className="text-red-600 dark:text-red-400 font-bold">⚠️ Flagged Pattern:</div>
                  <div>Day 1: 45 &nbsp;|&nbsp; Day 2: 50 &nbsp;|&nbsp; Day 3: 45 &nbsp;|&nbsp; Day 4: 50 &nbsp;|&nbsp; Day 5: 40</div>
                  <div className="text-stone-500 text-[10px] pt-1">
                    Null hypothesis rejected: Chi-square goodness-of-fit p = 0.0002
                  </div>
                </div>
              </div>
              <div className="lg:col-span-6 flex flex-col justify-center items-center p-6 bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700">
                <div className="w-full max-w-sm space-y-3">
                  <div className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400">
                    Observed Terminal Digits (Last 60 Days):
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span>Digit &apos;0&apos; (e.g. 40, 50)</span>
                      <span className="text-red-600 dark:text-red-400 font-mono">48% (Anomaly)</span>
                    </div>
                    <div className="w-full h-4 bg-stone-200 dark:bg-stone-800 border border-stone-800">
                      <div className="h-full bg-red-500 w-[48%]" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span>Digit &apos;5&apos; (e.g. 35, 45)</span>
                      <span className="text-red-600 dark:text-red-400 font-mono">38% (Anomaly)</span>
                    </div>
                    <div className="w-full h-4 bg-stone-200 dark:bg-stone-800 border border-stone-800">
                      <div className="h-full bg-amber-500 w-[38%]" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span>All Other Digits (1,2,3,4,6,7,8,9)</span>
                      <span className="text-emerald-600 font-mono">14% (Severely Suppressed)</span>
                    </div>
                    <div className="w-full h-4 bg-stone-200 dark:bg-stone-800 border border-stone-800">
                      <div className="h-full bg-emerald-500 w-[14%]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stability' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <span className="neo-stamp bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 text-xs">
                  PSYCHOLOGICAL ARTIFACT #2
                </span>
                <h3 className="text-2xl font-black text-stone-950 dark:text-stone-50">
                  &quot;Too-Perfect&quot; Daily Stability (Zero Variance)
                </h3>
                <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
                  Real classrooms have sick leaves, monsoon rains, family weddings, and harvest seasons. When a school reports exactly 48 students out of 50 for 20 consecutive days, the variance $\sigma^2 \to 0$. Upasthiti flags schools where attendance variance falls below physical natural thresholds.
                </p>
                <div className="bg-stone-50 dark:bg-stone-950 p-4 border-2 border-stone-900 dark:border-stone-700 font-mono text-xs space-y-1">
                  <div className="text-amber-600 dark:text-amber-400 font-bold">⚡ Statistical Anomaly:</div>
                  <div>Observed Variance $\sigma^2 = 0.08$ | Expected Rural Baseline $\sigma^2 \in [6.5, 14.2]$</div>
                  <div className="text-stone-500 text-[10px] pt-1">
                    Triggers unannounced surprise inspection audit
                  </div>
                </div>
              </div>
              <div className="lg:col-span-6 p-6 bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700 font-mono text-xs">
                <div className="font-bold mb-3 text-stone-900 dark:text-stone-100">
                  Section A vs Section B Identical Synchronization:
                </div>
                <div className="space-y-2">
                  <div className="p-2 border border-red-500 bg-red-50 dark:bg-red-950/20">
                    <span className="font-bold text-red-600">Cross-Section Cloning:</span> Section A and Section B in Block High School reported identical present/absent ratios for 8 consecutive days (Pearson r = 0.994).
                  </div>
                  <div className="p-2 border border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20">
                    <span className="font-bold text-emerald-600">Forensic Action:</span> Automatically scheduled for independent surprise spot-check by District Auditor.
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'benford' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <span className="neo-stamp bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 text-xs">
                  STATISTICAL RIGOR & MATURITY
                </span>
                <h3 className="text-2xl font-black text-stone-950 dark:text-stone-50">
                  Why Benford&apos;s Law Is a Poor Fit for Classroom Attendance
                </h3>
                <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
                  Many novice fraud detectors hastily apply <strong>Benford&apos;s Law</strong> (first-digit distribution) to attendance. In real engineering, this produces disastrous false positives. Benford&apos;s Law requires data that spans multiple orders of magnitude (e.g. city populations, corporate revenues, stock prices).
                </p>
                <div className="p-4 bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700 text-xs sm:text-sm font-mono space-y-2">
                  <p className="text-amber-700 dark:text-amber-400 font-bold">
                    📐 Classroom Bounded Domain Constraint:
                  </p>
                  <p className="text-stone-800 dark:text-stone-300">
                    Class sizes are strictly bounded between 30 and 120 students. First digits are predominantly &apos;3&apos;, &apos;4&apos;, &apos;5&apos;, or &apos;6&apos; by definition—violating Benford&apos;s log-uniform distribution assumption!
                  </p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-bold pt-1">
                    ✓ Upasthiti&apos;s Superior Architecture: Terminal digit dispersion + variance thresholding ($\sigma^2$) + cross-section correlation.
                  </p>
                </div>
              </div>
              <div className="lg:col-span-4 p-6 bg-amber-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700 text-center">
                <AlertOctagon className="w-12 h-12 text-amber-600 mx-auto mb-2" />
                <div className="font-bold text-sm text-stone-900 dark:text-stone-100">
                  Zero Pseudo-Science
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 font-mono">
                  Upasthiti relies on validated binomial dispersion tests rather than misapplied financial heuristics.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
