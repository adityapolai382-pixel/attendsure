'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Github, ExternalLink, Heart, Sparkles } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t-neo border-stone-900 dark:border-stone-100 bg-[#FAF7F2] dark:bg-[#0A0E1A] mt-24 transition-colors">
      {/* Pattachitra Odishan geometric divider */}
      <div className="pattachitra-divider" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Col 1: About */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-amber-400 rounded-none border-2 border-stone-900 flex items-center justify-center shadow-neo-sm">
                <ShieldCheck className="w-5 h-5 text-stone-900" />
              </div>
              <span className="font-extrabold text-2xl tracking-tight text-stone-900 dark:text-stone-100">
                Upasthiti (उपस्थिति)
              </span>
            </div>
            <p className="text-sm text-stone-700 dark:text-stone-300 max-w-md leading-relaxed">
              &quot;Proof of presence, not proof of face.&quot; A layered cryptographic protocol that makes proxying and middleman inflation mathematically and economically futile without building invasive biometric face registries.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 dark:bg-amber-950/60 border border-amber-900/30 text-amber-900 dark:text-amber-300 text-xs font-mono">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Designed for 60–120 student classrooms & rural welfare in India</span>
            </div>
          </div>

          {/* Col 2: Navigation & Docs */}
          <div>
            <h3 className="font-black text-sm uppercase tracking-wider text-stone-900 dark:text-stone-100 mb-4 border-b-2 border-amber-500 pb-1 inline-block">
              Architecture & Docs
            </h3>
            <ul className="space-y-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
              <li>
                <a href="#how-it-works" className="hover:text-amber-600 transition-colors">
                  Protocol Specification
                </a>
              </li>
              <li>
                <a href="#threat-model" className="hover:text-amber-600 transition-colors">
                  Threat Model & Defences
                </a>
              </li>
              <li>
                <a href="#calculator" className="hover:text-amber-600 transition-colors">
                  Spot-Check Deterrence Maths
                </a>
              </li>
              <li>
                <a href="#privacy" className="hover:text-amber-600 transition-colors">
                  DPDP Act 2023 Compliance
                </a>
              </li>
              <li>
                <Link href="/demo" className="text-amber-600 dark:text-amber-400 hover:underline">
                  Interactive Demo Mode →
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Research & Attribution */}
          <div>
            <h3 className="font-black text-sm uppercase tracking-wider text-stone-900 dark:text-stone-100 mb-4 border-b-2 border-amber-500 pb-1 inline-block">
              Credits & Lineage
            </h3>
            <div className="space-y-3 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              <p>
                <strong className="text-stone-900 dark:text-stone-200">Design Inspiration:</strong>{' '}
                <span className="font-semibold text-amber-700 dark:text-amber-300">SOA Jaago</span>{' '}
                (Aditya Polai’s flagship project).
              </p>
              <p>
                <strong className="text-stone-900 dark:text-stone-200">Baseline Study:</strong>{' '}
                <a
                  href="https://github.com/prettyirrelevant/final-year-project"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline text-stone-900 dark:text-stone-200 font-mono inline-flex items-center gap-1"
                >
                  prettyirrelevant/final-year-project <ExternalLink className="w-3 h-3" />
                </a>{' '}
                (studied for baseline BLE concepts; zero code copied).
              </p>
              <p>
                <strong className="text-stone-900 dark:text-stone-200">Licence:</strong> MIT Open Source.
              </p>
            </div>
          </div>
        </div>

        {/* Disclaimer banner */}
        <div className="border-2 border-stone-900 dark:border-stone-100 bg-amber-50 dark:bg-stone-900 p-4 text-xs font-mono text-stone-800 dark:text-stone-300 mb-8 shadow-neo-sm">
          <p className="font-bold text-stone-950 dark:text-stone-100 mb-1">
            ⚠️ FICTIONAL DATA & BENCHMARK NOTICE:
          </p>
          <p>
            All names, student IDs, institutions, and log timestamps in this application are strictly fictional. Statistical numbers without primary audit citations are explicitly tagged <span className="bg-amber-200 dark:bg-amber-900 px-1 font-bold">[source needed]</span> to uphold empirical integrity.
          </p>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-stone-300 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-stone-600 dark:text-stone-400">
          <p>© {new Date().getFullYear()} Upasthiti Architecture. Crafted for Indian Classrooms & Welfare Integrity.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              Built with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> in Odisha, India
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
