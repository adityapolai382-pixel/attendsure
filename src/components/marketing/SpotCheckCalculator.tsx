'use client';

import React, { useState, useMemo } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export function SpotCheckCalculator() {
  const [p, setP] = useState<number>(0.1); // 10% spot check
  const [n, setN] = useState<number>(10); // 10 proxies attempted

  // Catch probability: 1 - (1 - p)^n
  const catchProbability = useMemo(() => {
    return 1 - Math.pow(1 - p, n);
  }, [p, n]);

  const catchPercent = Math.round(catchProbability * 100);

  // Generate curve data points for n from 1 to 25
  const chartData = useMemo(() => {
    const points = [];
    for (let attempts = 1; attempts <= 25; attempts++) {
      const prob = 1 - Math.pow(1 - p, attempts);
      points.push({
        attempts,
        catchRate: Math.round(prob * 100),
      });
    }
    return points;
  }, [p]);

  return (
    <section id="calculator" className="py-20 bg-stone-100 dark:bg-stone-900/40 border-y-neo border-stone-900 dark:border-stone-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            §2 Mathematical Deterrence Engine
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            The Spot-Check Calculator
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium leading-relaxed">
            Why verify 100% of faces when checking 10% makes habitual proxying an almost certain failure? Explore the Indian Railways Travelling Ticket Examiner (TTE) probability model:
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls & Metrics Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-6">
              {/* Slider 1: Spot check fraction p */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    Spot-Check Rate per Class (p):
                  </label>
                  <span className="font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 border border-amber-500 text-sm">
                    {Math.round(p * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.30"
                  step="0.01"
                  value={p}
                  onChange={(e) => setP(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-stone-500">
                  <span>5% (Light sampling)</span>
                  <span>10% (Recommended)</span>
                  <span>30% (Intense)</span>
                </div>
              </div>

              {/* Slider 2: Number of proxy attempts n */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    Proxy Attempts in a Semester (n):
                  </label>
                  <span className="font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 border border-amber-500 text-sm">
                    {n} classes
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="1"
                  value={n}
                  onChange={(e) => setN(parseInt(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-stone-500">
                  <span>1 attempt</span>
                  <span>10 attempts</span>
                  <span>25 attempts</span>
                </div>
              </div>

              {/* Big Result Box */}
              <div className="p-5 border-2 border-stone-900 dark:border-stone-100 bg-amber-50 dark:bg-stone-950 shadow-neo-sm">
                <div className="text-xs font-mono font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                  Probability of Getting Caught at Least Once:
                </div>
                <div className="flex items-baseline gap-3 my-2">
                  <span className={`text-5xl font-black font-mono ${catchPercent >= 80 ? 'text-red-600 dark:text-red-400' : catchPercent >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-stone-900 dark:text-stone-100'}`}>
                    {catchPercent}%
                  </span>
                  <span className="text-sm font-bold text-stone-600 dark:text-stone-400">
                    formula: 1 − (1 − p)ⁿ
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-stone-800 dark:text-stone-200 leading-snug">
                  {catchPercent >= 80
                    ? `⚠️ High Risk: At a ${Math.round(p * 100)}% check rate, attempting ${n} proxies gives the student an overwhelming ${catchPercent}% chance of being caught and penalized.`
                    : catchPercent >= 50
                    ? `⚡ Significant Risk: The student faces a ${catchPercent}% coin-flip probability of detection across ${n} classes.`
                    : `Checking ${Math.round(p * 100)}% per class catches ${catchPercent}% of single attempts, and compounds rapidly with repeat attempts.`}
                </p>
              </div>

              {/* Reference Benchmark Table from §2 */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse border border-stone-800 dark:border-stone-700">
                  <thead>
                    <tr className="bg-stone-200 dark:bg-stone-800 font-mono">
                      <th className="p-2 border border-stone-700">p \ n proxies</th>
                      <th className="p-2 border border-stone-700">5 proxies</th>
                      <th className="p-2 border border-stone-700">10 proxies</th>
                      <th className="p-2 border border-stone-700">20 proxies</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    <tr>
                      <td className="p-2 border border-stone-700 font-bold">5%</td>
                      <td className="p-2 border border-stone-700">23%</td>
                      <td className="p-2 border border-stone-700">40%</td>
                      <td className="p-2 border border-stone-700">64%</td>
                    </tr>
                    <tr className="bg-amber-100 dark:bg-amber-950/40 font-bold text-amber-900 dark:text-amber-200">
                      <td className="p-2 border border-stone-700">10% (Default)</td>
                      <td className="p-2 border border-stone-700">41%</td>
                      <td className="p-2 border border-stone-700">65%</td>
                      <td className="p-2 border border-stone-700">88%</td>
                    </tr>
                    <tr>
                      <td className="p-2 border border-stone-700 font-bold">20%</td>
                      <td className="p-2 border border-stone-700">67%</td>
                      <td className="p-2 border border-stone-700">89%</td>
                      <td className="p-2 border border-stone-700">99%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Interactive Recharts Curve */}
          <div className="lg:col-span-7">
            <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
                <h3 className="font-black text-lg text-stone-950 dark:text-stone-50">
                  Compounding Detection Curve
                </h3>
                <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
                  p = {Math.round(p * 100)}% SPOT-CHECK
                </span>
              </div>

              <div className="h-[280px] sm:h-[320px] w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="catchRateGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="attempts"
                      label={{ value: 'Proxy attempts (n)', position: 'insideBottomRight', offset: -5, fontSize: 11 }}
                      stroke="#888888"
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      stroke="#888888"
                      fontSize={11}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="border-2 border-stone-900 bg-white dark:bg-stone-900 p-2 text-xs font-mono shadow-neo-sm">
                              <p className="font-bold text-stone-900 dark:text-stone-100">
                                {data.attempts} Proxy Attempts
                              </p>
                              <p className="text-amber-600 dark:text-amber-400 font-black">
                                Catch Probability: {data.catchRate}%
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <ReferenceLine x={n} stroke="#DC2626" strokeDasharray="3 3" label={{ value: `Selected: ${n}`, fill: '#DC2626', fontSize: 10 }} />
                    <Area
                      type="monotone"
                      dataKey="catchRate"
                      stroke="#D97706"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#catchRateGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="p-3 bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-800 text-xs font-mono text-stone-600 dark:text-stone-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  The TTE Insight: Indian Railways does not place a ticket collector at every carriage door. Random checking + meaningful penalties make ticketless travel a mathematically losing proposition.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
