/**
 * Upasthiti Universal TypeScript Contracts
 * Shared across frontend demo, mock route handlers, and future backend.
 */

export type AttendanceMode = 'college' | 'school' | 'staff';

export type SessionStatus = 'active' | 'spot_checking' | 'sealed';

export interface AttendanceSession {
  id: string;
  institutionId: string;
  institutionName: string;
  classCode: string;
  courseName: string;
  teacherId: string;
  teacherName: string;
  mode: AttendanceMode;
  startedAt: string;
  endedAt?: string;
  status: SessionStatus;
  sessionKeyHex: string;
  currentSlot: number;
  sealedRootHash?: string;
  totalEnrolled: number;
  markedPresentCount: number;
  spotCheckedCount: number;
  photoHeadcount?: number;
}

export type RecordStatus = 'present' | 'absent' | 'flagged';
export type SpotCheckOutcome = 'none' | 'selected' | 'passed' | 'failed';

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  deviceId: string;
  slot: number;
  token: string;
  rssi: number;
  deviceTimestamp: string;
  nonce: string;
  signature: string;
  status: RecordStatus;
  spotCheckOutcome: SpotCheckOutcome;
  confidenceScore: number; // 0 - 100
  flagReason?: string;
  hash: string;
}

export interface HashChainBlock {
  index: number;
  recordId: string;
  studentName: string;
  rollNumber: string;
  status: RecordStatus;
  slot: number;
  previousHash: string;
  currentHash: string;
  timestamp: string;
}

export type SpotCheckType = 'human_roll_call' | 'device_liveness';

export interface SpotCheckChallenge {
  id: string;
  sessionId: string;
  recordId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  type: SpotCheckType;
  challengeNonce: string;
  issuedAt: string;
  completedAt?: string;
  result?: 'passed' | 'failed';
  notes?: string;
}

export type AnomalyType =
  | 'round_number_heaping'
  | 'too_perfect_stability'
  | 'identical_counts'
  | 'ghost_student'
  | 'guardian_dispute';

export interface AnomalyReport {
  id: string;
  type: AnomalyType;
  title: string;
  schoolId: string;
  schoolName: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  metricObserved: string;
  expectedBaseline: string;
  statisticalPValue?: number;
  detectedAt: string;
  status: 'active' | 'investigating' | 'resolved';
}

export interface ParentMonthlySummary {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  schoolName: string;
  guardianName: string;
  guardianPhone: string;
  month: string;
  daysPresent: number;
  mealsServed: number;
  totalWorkingDays: number;
  status: 'pending' | 'confirmed' | 'disputed';
  disputeReason?: string;
  confirmedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  sessionId: string;
  recordId: string;
  studentName: string;
  action: 'CREATE' | 'CORRECTION' | 'VERIFICATION' | 'DISPUTE_FILED';
  originalValue: string;
  newValue: string;
  reason: string;
  performedBy: string;
  signerPublicKey: string;
  timestamp: string;
}

export interface CreateSessionRequest {
  classCode: string;
  courseName: string;
  teacherId: string;
  teacherName: string;
  mode: AttendanceMode;
  totalEnrolled: number;
}

export interface SubmitClaimRequest {
  sessionId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  slot: number;
  token: string;
  rssi: number;
  deviceTimestamp: string;
  nonce: string;
  signature: string;
}

export interface VerifySessionResponse {
  sessionId: string;
  isValid: boolean;
  totalRecords: number;
  recomputedRootHash: string;
  claimedRootHash: string;
  brokenBlockIndex?: number;
  errorMessage?: string;
  verificationDurationMs: number;
}
