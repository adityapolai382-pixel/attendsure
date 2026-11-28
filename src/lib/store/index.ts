/**
 * Upasthiti Global Interactive Demo State (Zustand)
 * Powers seamless role transitions, simulated classroom check-ins, and offline events.
 */

import { create } from 'zustand';
import {
  AttendanceRecord,
  AttendanceSession,
  HashChainBlock,
  ParentMonthlySummary,
  SpotCheckChallenge,
  RecordStatus,
} from '@/lib/types';
import { MOCK_PARENT_SUMMARIES, MOCK_STUDENTS } from '@/lib/mock';
import { buildHashChain, generateSessionKey, sampleSpotChecksFromRoot } from '@/lib/crypto';

export type DemoRole = 'teacher' | 'student' | 'school' | 'admin' | 'auditor' | 'parent';
export type Locale = 'en' | 'hi' | 'or';

interface UpasthitiState {
  // Global settings
  currentRole: DemoRole;
  setRole: (role: DemoRole) => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isOffline: boolean;
  setIsOffline: (offline: boolean) => void;

  // Active Session
  currentSession: AttendanceSession | null;
  records: AttendanceRecord[];
  hashBlocks: HashChainBlock[];
  sealedRoot: string | null;
  isSessionActive: boolean;

  // Actions
  startNewSession: (className: string, mode: 'college' | 'school' | 'staff') => void;
  addStudentClaim: (studentId: string, status?: 'present' | 'absent') => Promise<void>;
  simulateFullClassroomCheckin: () => Promise<void>;
  triggerSpotCheck: () => void;
  activeSpotChecks: SpotCheckChallenge[];
  resolveSpotCheck: (challengeId: string, result: 'passed' | 'failed') => void;
  sealCurrentSession: () => Promise<string>;

  // Tamper Experiment in Auditor View
  isTampered: boolean;
  tamperedRecordIndex: number | null;
  toggleTamperRecord: (index: number) => Promise<void>;

  // Parent Direct Audits (Middleman Bypass)
  parentSummaries: ParentMonthlySummary[];
  confirmParentSummary: (id: string) => void;
  disputeParentSummary: (id: string, reason: string) => void;
  auditorDisputeQueueCount: number;

  // School Mode Headcount
  schoolPhotoHeadcount: number;
  schoolMarkedPresentCount: number;
  schoolAbsentees: string[]; // student ids marked absent
  toggleSchoolAbsentee: (studentId: string) => void;
  setSchoolPhotoHeadcount: (count: number) => void;
}

export const useUpasthitiStore = create<UpasthitiState>((set, get) => ({
  currentRole: 'teacher',
  setRole: (role) => set({ currentRole: role }),
  locale: 'en',
  setLocale: (locale) => set({ locale }),
  theme: 'light',
  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    set({ theme: next });
  },
  isOffline: false,
  setIsOffline: (offline) => set({ isOffline: offline }),

  currentSession: {
    id: 'ses-2026-1128-401',
    institutionId: 'inst-soa-iter',
    institutionName: 'Siksha O Anusandhan University',
    classCode: 'CSE-401',
    courseName: 'Distributed Systems & Cryptography',
    teacherId: 'prof-aditya',
    teacherName: 'Prof. A. K. Ray',
    mode: 'college',
    startedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    status: 'active',
    sessionKeyHex: generateSessionKey(),
    currentSlot: Math.floor(Date.now() / 5000),
    totalEnrolled: 20,
    markedPresentCount: 16,
    spotCheckedCount: 2,
  },
  records: [],
  hashBlocks: [],
  sealedRoot: null,
  isSessionActive: true,
  activeSpotChecks: [],
  isTampered: false,
  tamperedRecordIndex: null,

  parentSummaries: MOCK_PARENT_SUMMARIES,
  auditorDisputeQueueCount: 1, // Rajesh Jena's dispute

  schoolPhotoHeadcount: 48,
  schoolMarkedPresentCount: 46,
  schoolAbsentees: ['stu-05', 'stu-10', 'stu-17'],

  setSchoolPhotoHeadcount: (count) => set({ schoolPhotoHeadcount: count }),
  toggleSchoolAbsentee: (studentId) => {
    const current = get().schoolAbsentees;
    const next = current.includes(studentId)
      ? current.filter((id) => id !== studentId)
      : [...current, studentId];
    set({
      schoolAbsentees: next,
      schoolMarkedPresentCount: 50 - next.length,
    });
  },

  startNewSession: (className, mode) => {
    const key = generateSessionKey();
    const newSession: AttendanceSession = {
      id: `ses-${Date.now().toString().slice(-6)}`,
      institutionId: 'inst-soa-iter',
      institutionName: 'Siksha O Anusandhan University',
      classCode: className.toUpperCase(),
      courseName: mode === 'school' ? 'Class X - Mathematics' : 'Advanced Cryptography & Systems',
      teacherId: 'tch-01',
      teacherName: 'Dr. Debabrata Jena',
      mode,
      startedAt: new Date().toISOString(),
      status: 'active',
      sessionKeyHex: key,
      currentSlot: Math.floor(Date.now() / 5000),
      totalEnrolled: MOCK_STUDENTS.length,
      markedPresentCount: 0,
      spotCheckedCount: 0,
    };

    set({
      currentSession: newSession,
      records: [],
      hashBlocks: [],
      sealedRoot: null,
      isSessionActive: true,
      activeSpotChecks: [],
      isTampered: false,
      tamperedRecordIndex: null,
    });
  },

  addStudentClaim: async (studentId, status = 'present') => {
    const student = MOCK_STUDENTS.find((s) => s.id === studentId);
    if (!student || !get().currentSession) return;

    // Guard duplicate claims
    const existing = get().records.find((r) => r.studentId === studentId);
    if (existing) return;

    const newRecord: AttendanceRecord = {
      id: `rec-${Date.now().toString().slice(-6)}-${student.rollNumber}`,
      sessionId: get().currentSession!.id,
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.rollNumber,
      deviceId: `dev-${student.id}-keystore`,
      slot: Math.floor(Date.now() / 5000),
      token: 'a9f03d42e811bc64',
      rssi: -58,
      deviceTimestamp: new Date().toISOString(),
      nonce: Math.random().toString(36).substring(2, 10),
      signature: `ecdsa_sig_${Math.random().toString(36).substring(2, 14)}`,
      status,
      spotCheckOutcome: 'none',
      confidenceScore: 98,
      hash: '',
    };

    const updatedRecords = [...get().records, newRecord];
    const { blocks, sessionRoot } = await buildHashChain(updatedRecords);

    set({
      records: updatedRecords,
      hashBlocks: blocks,
      sealedRoot: sessionRoot,
      currentSession: {
        ...get().currentSession!,
        markedPresentCount: updatedRecords.filter((r) => r.status === 'present').length,
      },
    });
  },

  simulateFullClassroomCheckin: async () => {
    const session = get().currentSession;
    if (!session) return;

    const newRecords: AttendanceRecord[] = [];
    const now = Date.now();

    for (let i = 0; i < MOCK_STUDENTS.length; i++) {
      const s = MOCK_STUDENTS[i];
      // 90% attendance simulation
      const isPresent = i < 18;
      newRecords.push({
        id: `rec-${now + i}-${s.rollNumber}`,
        sessionId: session.id,
        studentId: s.id,
        studentName: s.name,
        rollNumber: s.rollNumber,
        deviceId: `dev-${s.id}-keystore`,
        slot: Math.floor(now / 5000) - (20 - i),
        token: `tok_${i * 7}`,
        rssi: -52 - Math.floor(Math.random() * 20),
        deviceTimestamp: new Date(now - (20 - i) * 2000).toISOString(),
        nonce: Math.random().toString(36).substring(2, 10),
        signature: `ecdsa_${Math.random().toString(36).substring(2, 12)}`,
        status: isPresent ? 'present' : 'absent',
        spotCheckOutcome: 'none',
        confidenceScore: isPresent ? 96 + (i % 4) : 0,
        hash: '',
      });
    }

    const { blocks, sessionRoot } = await buildHashChain(newRecords);

    set({
      records: newRecords,
      hashBlocks: blocks,
      sealedRoot: sessionRoot,
      currentSession: {
        ...session,
        markedPresentCount: newRecords.filter((r) => r.status === 'present').length,
      },
    });
  },

  triggerSpotCheck: () => {
    const records = get().records.filter((r) => r.status === 'present');
    if (records.length === 0 || !get().sealedRoot) return;

    // Seeded selection from the sealed root hash
    const sampled = sampleSpotChecksFromRoot(get().sealedRoot!, records, 0.15);
    const challenges: SpotCheckChallenge[] = sampled.map((r) => ({
      id: `chk-${r.id}`,
      sessionId: r.sessionId,
      recordId: r.id,
      studentId: r.studentId,
      studentName: r.studentName,
      rollNumber: r.rollNumber,
      type: 'human_roll_call',
      challengeNonce: Math.random().toString(36).substring(2, 10),
      issuedAt: new Date().toISOString(),
    }));

    set({ activeSpotChecks: challenges });
  },

  resolveSpotCheck: (challengeId, result) => {
    const updatedChallenges = get().activeSpotChecks.map((c) =>
      c.id === challengeId ? { ...c, result, completedAt: new Date().toISOString() } : c
    );

    const challenge = get().activeSpotChecks.find((c) => c.id === challengeId);
    if (challenge) {
      const updatedRecords: AttendanceRecord[] = get().records.map((r) =>
        r.id === challenge.recordId
          ? {
              ...r,
              spotCheckOutcome: result,
              status: (result === 'passed' ? 'present' : 'flagged') as RecordStatus,
              confidenceScore: result === 'passed' ? 100 : 25,
            }
          : r
      );
      set({ records: updatedRecords, activeSpotChecks: updatedChallenges });
    }
  },

  sealCurrentSession: async () => {
    const { blocks, sessionRoot } = await buildHashChain(get().records);
    set({
      hashBlocks: blocks,
      sealedRoot: sessionRoot,
      isSessionActive: false,
      currentSession: {
        ...get().currentSession!,
        status: 'sealed',
        sealedRootHash: sessionRoot,
        endedAt: new Date().toISOString(),
      },
    });
    return sessionRoot;
  },

  toggleTamperRecord: async (index: number) => {
    const blocks = [...get().hashBlocks];
    if (index >= blocks.length) return;

    if (get().isTampered) {
      // Revert to honest chain
      const { blocks: honestBlocks, sessionRoot } = await buildHashChain(get().records);
      set({
        hashBlocks: honestBlocks,
        sealedRoot: sessionRoot,
        isTampered: false,
        tamperedRecordIndex: null,
      });
    } else {
      // Mutate status of this record from absent to present or vice versa
      const targetBlock = blocks[index];
      const corruptedStatus = targetBlock.status === 'present' ? 'absent' : 'present';
      blocks[index] = {
        ...targetBlock,
        status: corruptedStatus,
        currentHash: 'corrupted_hash_000000deadbeef9999999999999999999999999999999999999999',
      };
      set({
        hashBlocks: blocks,
        isTampered: true,
        tamperedRecordIndex: index,
      });
    }
  },

  confirmParentSummary: (id) => {
    set({
      parentSummaries: get().parentSummaries.map((p) =>
        p.id === id ? { ...p, status: 'confirmed', confirmedAt: new Date().toISOString() } : p
      ),
    });
  },

  disputeParentSummary: (id, reason) => {
    set({
      parentSummaries: get().parentSummaries.map((p) =>
        p.id === id ? { ...p, status: 'disputed', disputeReason: reason } : p
      ),
      auditorDisputeQueueCount: get().auditorDisputeQueueCount + 1,
    });
  },
}));
