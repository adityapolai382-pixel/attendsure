/**
 * Upasthiti Offline Storage Engine (Dexie / IndexedDB)
 * Stores session state, queued offline claims, and local audit logs.
 */

import Dexie, { Table } from 'dexie';
import { AttendanceRecord, AttendanceSession, HashChainBlock } from '@/lib/types';

export interface QueuedClaim {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  slot: number;
  token: string;
  deviceTimestamp: string;
  signature: string;
  synced: boolean;
  createdAt: number;
}

export class UpasthitiDatabase extends Dexie {
  sessions!: Table<AttendanceSession, string>;
  records!: Table<AttendanceRecord, string>;
  offlineQueue!: Table<QueuedClaim, string>;
  hashChain!: Table<HashChainBlock, number>;

  constructor() {
    super('UpasthitiOfflineDB');
    this.version(1).stores({
      sessions: 'id, classCode, status, startedAt',
      records: 'id, sessionId, studentId, rollNumber, status',
      offlineQueue: 'id, sessionId, synced, createdAt',
      hashChain: '++index, recordId, currentHash',
    });
  }
}

export const db = typeof window !== 'undefined' ? new UpasthitiDatabase() : null;
