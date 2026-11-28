'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Smartphone,
} from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { translations } from '@/lib/i18n';
import confetti from 'canvas-confetti';

export default function ParentDemoPage() {
  const { locale, parentSummaries, confirmParentSummary, disputeParentSummary } =
    useUpasthitiStore();
  const t = translations[locale].parent;

  // Let's use the first parent summary (Aarav Patel) as the focused record
  const activeRecord = parentSummaries[0];
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const handleConfirm = () => {
    confirmParentSummary(activeRecord.id);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    setSubmittedMessage(t.confirmedMsg);
    setTimeout(() => setSubmittedMessage(null), 4000);
  };

  const handleDispute = () => {
    if (!disputeReason.trim()) return;
    disputeParentSummary(activeRecord.id, disputeReason);
    setIsDisputeModalOpen(false);
    setSubmittedMessage(t.disputedMsg.replace('{id}', activeRecord.id.slice(-2)));
    setDisputeReason('');
    setTimeout(() => setSubmittedMessage(null), 6000);
  };

  const formattedCardText = t.cardText
    .replace('{name}', activeRecord.studentName)
    .replace('{roll}', activeRecord.rollNumber)
    .replace('{days}', activeRecord.daysPresent.toString())
    .replace('{meals}', activeRecord.mealsServed.toString())
    .replace('{month}', activeRecord.month);

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Mobile-Frame Card Container */}
      <div className="neo-box bg-white dark:bg-stone-900 p-6 space-y-6 shadow-neo-lg">
        {/* Top Header Badge */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-amber-500" />
            <span className="neo-stamp bg-amber-400 text-stone-950 text-xs">
              {t.badge}
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-stone-500">
            SMS / WhatsApp Portal
          </span>
        </div>

        {/* Greeting & Title */}
        <div className="space-y-1">
          <span className="text-xs font-mono text-stone-500 uppercase font-bold">
            {t.greeting}, {activeRecord.guardianName}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-stone-950 dark:text-stone-50">
            {t.title}
          </h2>
          <p className="text-xs font-mono text-stone-600 dark:text-stone-400">
            {activeRecord.schoolName} &nbsp;|&nbsp; {activeRecord.month}
          </p>
        </div>

        {/* The Core Attendance Card */}
        <div className="p-5 bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-800 space-y-4">
          <p className="text-sm sm:text-base font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">
            {formattedCardText}
          </p>

          <div className="grid grid-cols-2 gap-3 text-center pt-2">
            <div className="p-3 bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-800">
              <span className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400 block">
                {activeRecord.daysPresent}
              </span>
              <span className="text-[10px] font-bold text-stone-500 uppercase">
                Days Present
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-800">
              <span className="text-3xl font-black font-mono text-amber-600 dark:text-amber-400 block">
                {activeRecord.mealsServed}
              </span>
              <span className="text-[10px] font-bold text-stone-500 uppercase">
                Meals Claimed
              </span>
            </div>
          </div>
        </div>

        {/* Status Alert feedback */}
        {submittedMessage && (
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-600 text-emerald-900 dark:text-emerald-200 text-xs font-bold animate-pulse">
            {submittedMessage}
          </div>
        )}

        {/* Current State Indicator */}
        {activeRecord.status === 'confirmed' && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500 text-emerald-800 dark:text-emerald-300 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Record Confirmed by Guardian ({activeRecord.guardianName})</span>
          </div>
        )}

        {activeRecord.status === 'disputed' && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-500 text-red-800 dark:text-red-300 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>Dispute Active: Delivered to District Auditor</span>
          </div>
        )}

        {/* Action Buttons: Confirm vs Dispute */}
        {activeRecord.status === 'pending' && (
          <div className="space-y-3 pt-2">
            <button
              onClick={handleConfirm}
              className="neo-btn w-full bg-emerald-500 hover:bg-emerald-400 text-stone-950 py-3 text-sm font-black justify-center gap-2 shadow-neo"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.confirmBtn}</span>
            </button>

            <button
              onClick={() => setIsDisputeModalOpen(true)}
              className="neo-btn w-full bg-white dark:bg-stone-800 hover:bg-red-50 text-red-600 dark:text-red-400 py-2.5 text-xs font-bold justify-center gap-2 border-2 border-red-600"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{t.disputeBtn}</span>
            </button>
          </div>
        )}

        {/* Educational Note */}
        <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-400 text-[11px] font-mono text-stone-700 dark:text-stone-300">
          💡 <strong>How Social Audit Works:</strong> By putting confirmation in the parent&apos;s hands, ghost students and inflated meal counts cannot survive without detection.
        </div>
      </div>

      {/* Dispute Modal */}
      {isDisputeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="neo-box bg-white dark:bg-stone-900 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-stone-900 dark:border-stone-100">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <h4 className="font-black text-stone-950 dark:text-stone-50 text-sm">
                {t.disputeModalTitle}
              </h4>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              {t.disputeExplanation}
            </p>

            <textarea
              rows={3}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder={t.reasonPlaceholder}
              className="w-full p-2.5 border-2 border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-950 text-xs font-mono"
            />

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIsDisputeModalOpen(false)}
                className="neo-btn w-1/2 bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleDispute}
                disabled={!disputeReason.trim()}
                className="neo-btn w-1/2 bg-red-600 hover:bg-red-500 text-white py-2 text-xs font-black justify-center disabled:opacity-50"
              >
                {t.submitDispute}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
