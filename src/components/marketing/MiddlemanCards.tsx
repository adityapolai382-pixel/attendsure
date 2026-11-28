'use client';

import React, { useState } from 'react';
import { UserX, Users, UserMinus, FileSpreadsheet, HardHat, Handshake, ChevronRight, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

interface ThreatActor {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  motive: string;
  howTheyCheat: string;
  upasthitiDefence: string;
  tag: string;
  evidenceSourceNeeded?: string;
}

const ACTORS: ThreatActor[] = [
  {
    id: 'student-proxy',
    title: 'Student Proxy',
    subtitle: 'Classroom roll call & shared QR code proxying',
    icon: UserX,
    motive: 'Satisfy mandatory 75% college attendance rules for semester exam eligibility without being physically present in the hall.',
    howTheyCheat: 'A student sits in the canteen and asks a classmate to call out "present" or forwards a screenshot of the class QR code via WhatsApp.',
    upasthitiDefence: 'Rotating cryptographic tokens change every 5 seconds. Claims are signed by a hardware key locked to the student’s phone (passkeys/Keystore). Random spot-checks catch proxy holders.',
    tag: 'Classroom Proxy',
  },
  {
    id: 'dummy-schools',
    title: 'Proxy Rackets & Dummy Schools',
    subtitle: 'Commercial attendance syndicates & coaching tie-ups',
    icon: Users,
    motive: 'Students enrol in formal schools solely on paper while attending full-time entrance coaching or competitive exam prep centers [source needed].',
    howTheyCheat: 'Local coaching centers or corrupt brokers coordinate with school clerks to bulk-mark enrolled dummy students present every morning.',
    upasthitiDefence: 'Strict 1:1 hardware device binding prevents single-operator batch check-ins. Direct monthly parent audits bypass the school administration, and unpredictable server spot-checks demand physical presence.',
    tag: 'Institutional Racket',
    evidenceSourceNeeded: 'Widespread coaching tie-ups in competitive exam hubs [source needed]',
  },
  {
    id: 'proxy-teacher',
    title: 'Absentee "Proxy Teacher"',
    subtitle: 'Paying a low-cost substitute to conduct classes',
    icon: UserMinus,
    motive: 'Salaried government or institution teachers collect full state salaries while paying an unqualified local substitute a fraction of the wage.',
    howTheyCheat: 'The registered teacher remains absent or attends to personal businesses while the unverified substitute takes manual attendance rolls.',
    upasthitiDefence: 'Staff Mode enforces teacher presence at the verified school hub with random-day on-device selfie liveness checks, plus student & parent beneficiary confirmation verifying who conducted instruction.',
    tag: 'Staff Ghosting',
  },
  {
    id: 'data-middleman',
    title: 'Data-Entry Middleman & Ghost Students',
    subtitle: 'Headmaster & block-level fund/grain siphoning',
    icon: FileSpreadsheet,
    motive: 'Inflate enrolled rolls and daily attendance figures to embezzle Mid-Day Meal (MDM) cooking rations, grain allocations, and per-capita school grants.',
    howTheyCheat: 'School operators log fictitious "ghost students" on portal data-entry sheets after hours or falsely report 100% daily attendance on days with 40% turnout.',
    upasthitiDefence: 'Records are cryptographically signed at capture by student devices and classroom hubs. Middlemen can view but cannot author or alter signed hash blocks. Statistical tamper tests detect round-number heaping.',
    tag: 'Welfare Theft',
  },
  {
    id: 'contractor-muster',
    title: 'Contractor Muster Rolls (Worksite)',
    subtitle: 'Ghost laborers & recycled photo submissions',
    icon: HardHat,
    motive: 'Labor contractors ("mates") and worksite supervisors siphon daily wage disbursements by inflating public works or maintenance muster rolls.',
    howTheyCheat: 'Supervisors upload photos of photographs, reuse old worker pictures, or write fictitious labor names into physical and online muster ledgers.',
    upasthitiDefence: 'On-device camera liveness detection rejects static screen or photo reflections. Beneficiary SMS/IVR confirmation alerts workers directly if their names were used on a muster roll.',
    tag: 'Labor Muster Rolls',
  },
  {
    id: 'teacher-student-collusion',
    title: 'Teacher–Student Collusion',
    subtitle: 'Manual favors, bribery, or coercive attendance fixing',
    icon: Handshake,
    motive: 'Teachers manually override attendance for favored students, relatives, or student council members to prevent exam debarment.',
    howTheyCheat: 'Teachers utilize administrative "edit attendance" buttons or paper registers to retroactively alter absent marks into verified attendances.',
    upasthitiDefence: 'Zero "edit count" button exists in Upasthiti. Corrections generate an immutable, cryptographically signed delta record with an audit reason. The server draws independent post-sync spot-checks the teacher cannot predict.',
    tag: 'Collusion Prevention',
  },
];

export function MiddlemanCards() {
  const [selectedActor, setSelectedActor] = useState<string>(ACTORS[0].id);

  const active = ACTORS.find((a) => a.id === selectedActor) || ACTORS[0];
  const Icon = active.icon;

  return (
    <section id="middlemen" className="py-20 bg-stone-100 dark:bg-stone-900/60 border-y-neo border-stone-900 dark:border-stone-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="max-w-3xl mb-12">
          <div className="inline-block px-3 py-1 bg-amber-400 border-2 border-stone-900 text-stone-950 font-mono font-black text-xs uppercase mb-3 shadow-neo-sm">
            §1b Indian Threat Anatomy
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-stone-950 dark:text-stone-50 tracking-tight">
            The Indian Problem: <br />
            <span className="text-amber-600 dark:text-amber-400">Proxies, Middlemen & Ghost Records</span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-stone-700 dark:text-stone-300 font-medium leading-relaxed">
            Attendance fraud in India is rarely just a student calling out for a friend. Exam eligibility, government salaries, grain allocations, and scholarships all hinge on attendance. Explore how Upasthiti defangs each threat actor.
          </p>
        </div>

        {/* Master-Detail Interactive Neo-Brutalist Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Actor Selector Pills */}
          <div className="lg:col-span-5 space-y-3">
            {ACTORS.map((actor) => {
              const ActorIcon = actor.icon;
              const isSelected = actor.id === selectedActor;

              return (
                <button
                  key={actor.id}
                  onClick={() => setSelectedActor(actor.id)}
                  className={`w-full text-left p-4 border-2 border-stone-900 dark:border-stone-100 transition-all flex items-center justify-between group ${
                    isSelected
                      ? 'bg-amber-400 text-stone-950 translate-x-1 translate-y-1 shadow-none font-black'
                      : 'bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 shadow-neo-sm hover:bg-stone-50 dark:hover:bg-stone-800 font-bold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 border-2 border-stone-900 ${isSelected ? 'bg-white text-stone-950' : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200'}`}>
                      <ActorIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm sm:text-base leading-snug">{actor.title}</div>
                      <span className="text-[11px] font-mono opacity-80 uppercase">{actor.tag}</span>
                    </div>
                  </div>
                  <ChevronRight className={`w-5 h-5 transition-transform ${isSelected ? 'translate-x-1' : 'group-hover:translate-x-0.5'}`} />
                </button>
              );
            })}
          </div>

          {/* Right Column: Detailed Dissection Card */}
          <div className="lg:col-span-7">
            <div className="neo-box bg-white dark:bg-stone-900 p-6 sm:p-8 space-y-6">
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-stone-900 dark:border-stone-100">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-amber-400 text-stone-950 border-2 border-stone-900 shadow-neo-sm">
                    <Icon className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-stone-950 dark:text-stone-50">
                      {active.title}
                    </h3>
                    <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
                      {active.subtitle}
                    </p>
                  </div>
                </div>
                <span className="neo-stamp bg-stone-950 text-white dark:bg-white dark:text-stone-950 text-xs">
                  THREAT ANALYSIS
                </span>
              </div>

              {/* The Motive */}
              <div className="space-y-1.5">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Why They Cheat
                </span>
                <p className="text-sm sm:text-base text-stone-800 dark:text-stone-200 leading-relaxed bg-stone-50 dark:bg-stone-950/50 p-3.5 border-l-4 border-amber-500">
                  {active.motive}
                </p>
              </div>

              {/* How They Cheat */}
              <div className="space-y-1.5">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-red-600 dark:text-red-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Exploitation Vector (Baseline Apps)
                </span>
                <p className="text-sm sm:text-base text-stone-800 dark:text-stone-200 leading-relaxed bg-red-50 dark:bg-red-950/20 p-3.5 border-l-4 border-red-500">
                  {active.howTheyCheat}
                </p>
              </div>

              {/* Upasthiti Layered Defence */}
              <div className="space-y-1.5">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Upasthiti Layered Defence
                </span>
                <div className="text-sm sm:text-base text-stone-950 dark:text-stone-50 font-semibold leading-relaxed bg-emerald-50 dark:bg-emerald-950/30 p-4 border-2 border-stone-900 dark:border-emerald-500/50 shadow-neo-sm">
                  {active.upasthitiDefence}
                </div>
              </div>

              {/* Source needed note if applicable */}
              {active.evidenceSourceNeeded && (
                <p className="text-xs font-mono text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800/60 p-2 border border-stone-300 dark:border-stone-700">
                  📌 Empirical Note: {active.evidenceSourceNeeded}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
