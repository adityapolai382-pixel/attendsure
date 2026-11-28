'use client';

import React, { useState } from 'react';
import {
  Download,
  ShieldAlert,
  Lock,
} from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { MOCK_ANOMALIES } from '@/lib/mock';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function AdminDemoPage() {
  const { auditorDisputeQueueCount } = useUpasthitiStore();
  const [selectedAnomaly, setSelectedAnomaly] = useState<string | null>(null);
  const [csvDownloaded, setCsvDownloaded] = useState(false);

  const weeklyTrends = [
    { day: 'Mon', attendance: 92, meals: 460 },
    { day: 'Tue', attendance: 94, meals: 470 },
    { day: 'Wed', attendance: 91, meals: 455 },
    { day: 'Thu', attendance: 88, meals: 440 },
    { day: 'Fri', attendance: 95, meals: 475 },
    { day: 'Sat', attendance: 82, meals: 410 },
  ];

  const handleDownloadCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,Date,School,Class,Enrolled,PresentCount,MealsServed,HashRoot\n' +
      '2026-11-28,Kalyanpur High School,X-A,50,46,46,e811bc64d4710a990001\n' +
      '2026-11-27,Kalyanpur High School,X-A,50,48,48,7fa02189d2011f810002\n' +
      '2026-11-26,Kalyanpur High School,X-A,50,45,45,33da4401881fac660003\n';
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'upasthiti_welfare_report_nov2026.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setCsvDownloaded(true);
    setTimeout(() => setCsvDownloaded(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Admin Header */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
              PRINCIPAL & INSTITUTION DASHBOARD
            </span>
            <span className="neo-stamp bg-stone-100 dark:bg-stone-800 text-xs">
              SEPARATION OF DUTIES ENFORCED
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-stone-50">
            Khordha District Education & Institution Oversight
          </h1>
          <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
            Block: Jatni &nbsp;|&nbsp; 14 Schools Connected &nbsp;|&nbsp; Immutable Source-Signed Audit Logs
          </p>
        </div>

        <button
          onClick={handleDownloadCsv}
          className="neo-btn bg-amber-400 hover:bg-amber-300 text-stone-950 px-4 py-2 text-xs font-black shadow-neo gap-2"
        >
          <Download className="w-4 h-4" />
          <span>{csvDownloaded ? 'CSV Exported!' : 'Export Mid-Day Meal CSV'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="neo-box-sm bg-white dark:bg-stone-900 p-4">
          <span className="text-xs font-mono text-stone-500 uppercase font-bold block">
            District Attendance Rate
          </span>
          <span className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
            91.2%
          </span>
          <span className="text-[10px] text-stone-500 font-mono">540 classes checked in</span>
        </div>

        <div className="neo-box-sm bg-white dark:bg-stone-900 p-4">
          <span className="text-xs font-mono text-stone-500 uppercase font-bold block">
            Mid-Day Meals Served
          </span>
          <span className="text-3xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1 block">
            2,710
          </span>
          <span className="text-[10px] text-stone-500 font-mono">100% hash-chain verified</span>
        </div>

        <div className="neo-box-sm bg-white dark:bg-stone-900 p-4">
          <span className="text-xs font-mono text-stone-500 uppercase font-bold block">
            Statistical Anomaly Flags
          </span>
          <span className="text-3xl font-black font-mono text-red-600 dark:text-red-400 mt-1 block">
            {MOCK_ANOMALIES.length}
          </span>
          <span className="text-[10px] text-stone-500 font-mono">Heaping & zero variance</span>
        </div>

        <div className="neo-box-sm bg-white dark:bg-stone-900 p-4">
          <span className="text-xs font-mono text-stone-500 uppercase font-bold block">
            Parent Citizen Disputes
          </span>
          <span className="text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1 block">
            {auditorDisputeQueueCount}
          </span>
          <span className="text-[10px] text-stone-500 font-mono">Escalated to district auditor</span>
        </div>
      </div>

      {/* Grid: Charts + Anomaly Detective Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Weekly Trend Chart */}
        <div className="lg:col-span-6 neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
            <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
              Weekly Attendance & Meal Trends
            </h3>
            <span className="neo-stamp bg-stone-100 dark:bg-stone-800 text-xs">
              LIVE DATA
            </span>
          </div>

          <div className="h-[260px] w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTrends}>
                <XAxis dataKey="day" stroke="#888888" fontSize={12} />
                <YAxis stroke="#888888" fontSize={12} domain={[70, 100]} unit="%" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-2 border-2 border-stone-900 bg-white dark:bg-stone-900 text-xs font-mono shadow-neo-sm">
                          <p className="font-bold">{data.day}</p>
                          <p className="text-amber-600 font-black">Attendance: {data.attendance}%</p>
                          <p className="text-stone-500">Meals Served: {data.meals}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="attendance" fill="#F59E0B" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Statistical Forensics Panel */}
        <div className="lg:col-span-6 neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
                Statistical Tamper Detections
              </h3>
            </div>
            <span className="neo-stamp bg-red-100 text-red-900 text-[10px]">
              AUDIT FLAGS
            </span>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {MOCK_ANOMALIES.map((ano) => (
              <div
                key={ano.id}
                onClick={() => setSelectedAnomaly(ano.id)}
                className={`p-3 border-2 border-stone-900 dark:border-stone-100 cursor-pointer text-xs transition-all ${
                  selectedAnomaly === ano.id
                    ? 'bg-amber-100 dark:bg-amber-950/60 translate-x-1'
                    : 'bg-stone-50 dark:bg-stone-950 hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-stone-900 dark:text-stone-100">
                  <span>{ano.title}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[9px] font-mono uppercase ${
                      ano.severity === 'high' ? 'bg-red-500 text-white' : 'bg-amber-500 text-stone-950'
                    }`}
                  >
                    {ano.severity} SEVERITY
                  </span>
                </div>
                <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-1">
                  {ano.schoolName} &nbsp;|&nbsp; {ano.metricObserved}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Separation of Duties & Audit Correction Log */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600" />
            <h3 className="font-black text-sm uppercase tracking-wider text-stone-950 dark:text-stone-50">
              Separation of Duties & Immutable Correction Log
            </h3>
          </div>
          <span className="neo-stamp bg-emerald-100 text-emerald-800 text-xs">
            NO &quot;EDIT COUNT&quot; BUTTON
          </span>
        </div>

        <p className="text-xs text-stone-600 dark:text-stone-400">
          In Upasthiti, no user—including the Principal or System Admin—can silently modify an attendance figure. Any correction generates a cryptographically signed delta record with an explicit rationale:
        </p>

        <div className="space-y-2 text-xs font-mono">
          {[
            {
              id: 'CORR-01',
              student: 'Rohan Mishra (26-CSE-001)',
              oldVal: 'Absent',
              newVal: 'Present',
              reason: 'On-duty University Hackathon attendance proof verified by Dean.',
              signer: 'Admin Key #DEAN-CSE-01',
              timestamp: '28 Nov 2026, 11:15 AM',
            },
            {
              id: 'CORR-02',
              student: 'Deepa Nayak (26-CSE-009)',
              oldVal: 'Absent',
              newVal: 'Medical Leave',
              reason: 'Doctor slip submitted for viral illness.',
              signer: 'Admin Key #DEAN-CSE-01',
              timestamp: '27 Nov 2026, 04:30 PM',
            },
          ].map((corr, idx) => (
            <div
              key={idx}
              className="p-3 border-2 border-stone-900 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <span className="font-bold text-stone-900 dark:text-stone-100 block">
                  {corr.student} &nbsp;({corr.oldVal} → {corr.newVal})
                </span>
                <span className="text-[11px] text-stone-600 dark:text-stone-400">
                  Rationale: &quot;{corr.reason}&quot;
                </span>
              </div>
              <div className="text-right text-[10px] text-stone-500">
                <div>Signed: {corr.signer}</div>
                <div>{corr.timestamp}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
