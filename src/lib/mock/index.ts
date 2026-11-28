/**
 * Upasthiti Fictional Mock Datasets
 * All names, schools, and identifiers are strictly fictional.
 */

import { AnomalyReport, ParentMonthlySummary } from '@/lib/types';

export interface StudentProfile {
  id: string;
  name: string;
  rollNumber: string;
  email: string;
  avatarSeed: string;
  baseAttendancePercent: number;
  historicalAbsenceRate: number; // For "likely absent first" sorting
  guardianName: string;
  guardianPhone: string;
}

export const MOCK_STUDENTS: StudentProfile[] = [
  { id: 'stu-01', name: 'Rohan Mishra', rollNumber: '26-CSE-001', email: 'rohan.m@iter.fictional.edu', avatarSeed: 'rohan', baseAttendancePercent: 88, historicalAbsenceRate: 0.12, guardianName: 'Sanjay Mishra', guardianPhone: '+91 98610 12345' },
  { id: 'stu-02', name: 'Priya Sharma', rollNumber: '26-CSE-002', email: 'priya.s@iter.fictional.edu', avatarSeed: 'priya', baseAttendancePercent: 94, historicalAbsenceRate: 0.06, guardianName: 'Sunita Sharma', guardianPhone: '+91 98610 12346' },
  { id: 'stu-03', name: 'Aarav Patel', rollNumber: '26-CSE-003', email: 'aarav.p@iter.fictional.edu', avatarSeed: 'aarav', baseAttendancePercent: 72, historicalAbsenceRate: 0.28, guardianName: 'Bhavesh Patel', guardianPhone: '+91 98610 12347' },
  { id: 'stu-04', name: 'Ananya Mohapatra', rollNumber: '26-CSE-004', email: 'ananya.m@iter.fictional.edu', avatarSeed: 'ananya', baseAttendancePercent: 91, historicalAbsenceRate: 0.09, guardianName: 'Rabindra Mohapatra', guardianPhone: '+91 98610 12348' },
  { id: 'stu-05', name: 'Subhashree Sahu', rollNumber: '26-CSE-005', email: 'subhashree.s@iter.fictional.edu', avatarSeed: 'subha', baseAttendancePercent: 68, historicalAbsenceRate: 0.32, guardianName: 'Pradeep Sahu', guardianPhone: '+91 98610 12349' },
  { id: 'stu-06', name: 'Vikramjit Singh', rollNumber: '26-CSE-006', email: 'vikram.s@iter.fictional.edu', avatarSeed: 'vikram', baseAttendancePercent: 82, historicalAbsenceRate: 0.18, guardianName: 'Harpreet Singh', guardianPhone: '+91 98610 12350' },
  { id: 'stu-07', name: 'Tanmayee Das', rollNumber: '26-CSE-007', email: 'tanmayee.d@iter.fictional.edu', avatarSeed: 'tanmayee', baseAttendancePercent: 96, historicalAbsenceRate: 0.04, guardianName: 'Bikash Das', guardianPhone: '+91 98610 12351' },
  { id: 'stu-08', name: 'Mohammed Rizwan', rollNumber: '26-CSE-008', email: 'm.rizwan@iter.fictional.edu', avatarSeed: 'rizwan', baseAttendancePercent: 74, historicalAbsenceRate: 0.26, guardianName: 'Abdul Rizwan', guardianPhone: '+91 98610 12352' },
  { id: 'stu-09', name: 'Deepa Nayak', rollNumber: '26-CSE-009', email: 'deepa.n@iter.fictional.edu', avatarSeed: 'deepa', baseAttendancePercent: 85, historicalAbsenceRate: 0.15, guardianName: 'Kishore Nayak', guardianPhone: '+91 98610 12353' },
  { id: 'stu-10', name: 'Rajesh Jena', rollNumber: '26-CSE-010', email: 'rajesh.j@iter.fictional.edu', avatarSeed: 'rajesh', baseAttendancePercent: 64, historicalAbsenceRate: 0.36, guardianName: 'Manmath Jena', guardianPhone: '+91 98610 12354' },
  { id: 'stu-11', name: 'Sneha Kulkarni', rollNumber: '26-CSE-011', email: 'sneha.k@iter.fictional.edu', avatarSeed: 'sneha', baseAttendancePercent: 89, historicalAbsenceRate: 0.11, guardianName: 'Ashok Kulkarni', guardianPhone: '+91 98610 12355' },
  { id: 'stu-12', name: 'Devanshu Rath', rollNumber: '26-CSE-012', email: 'devanshu.r@iter.fictional.edu', avatarSeed: 'devanshu', baseAttendancePercent: 79, historicalAbsenceRate: 0.21, guardianName: 'Gopal Rath', guardianPhone: '+91 98610 12356' },
  { id: 'stu-13', name: 'Ishita Banerjee', rollNumber: '26-CSE-013', email: 'ishita.b@iter.fictional.edu', avatarSeed: 'ishita', baseAttendancePercent: 93, historicalAbsenceRate: 0.07, guardianName: 'Sourav Banerjee', guardianPhone: '+91 98610 12357' },
  { id: 'stu-14', name: 'Aditya Vardhan', rollNumber: '26-CSE-014', email: 'aditya.v@iter.fictional.edu', avatarSeed: 'aditya', baseAttendancePercent: 81, historicalAbsenceRate: 0.19, guardianName: 'Raghav Vardhan', guardianPhone: '+91 98610 12358' },
  { id: 'stu-15', name: 'Meera Nambiar', rollNumber: '26-CSE-015', email: 'meera.n@iter.fictional.edu', avatarSeed: 'meera', baseAttendancePercent: 87, historicalAbsenceRate: 0.13, guardianName: 'Narayan Nambiar', guardianPhone: '+91 98610 12359' },
  { id: 'stu-16', name: 'Karthik Subramanian', rollNumber: '26-CSE-016', email: 'karthik.s@iter.fictional.edu', avatarSeed: 'karthik', baseAttendancePercent: 95, historicalAbsenceRate: 0.05, guardianName: 'Subramanian Iyer', guardianPhone: '+91 98610 12360' },
  { id: 'stu-17', name: 'Rituparna Pradhan', rollNumber: '26-CSE-017', email: 'ritu.p@iter.fictional.edu', avatarSeed: 'ritu', baseAttendancePercent: 62, historicalAbsenceRate: 0.38, guardianName: 'Kailash Pradhan', guardianPhone: '+91 98610 12361' },
  { id: 'stu-18', name: 'Abhishek Tripathy', rollNumber: '26-CSE-018', email: 'abhi.t@iter.fictional.edu', avatarSeed: 'abhi', baseAttendancePercent: 76, historicalAbsenceRate: 0.24, guardianName: 'Debendra Tripathy', guardianPhone: '+91 98610 12362' },
  { id: 'stu-19', name: 'Monika Tirkey', rollNumber: '26-CSE-019', email: 'monika.t@iter.fictional.edu', avatarSeed: 'monika', baseAttendancePercent: 84, historicalAbsenceRate: 0.16, guardianName: 'Simon Tirkey', guardianPhone: '+91 98610 12363' },
  { id: 'stu-20', name: 'Soumya Ranjan Kar', rollNumber: '26-CSE-020', email: 'soumya.k@iter.fictional.edu', avatarSeed: 'soumya', baseAttendancePercent: 88, historicalAbsenceRate: 0.12, guardianName: 'Basanta Kar', guardianPhone: '+91 98610 12364' },
];

export const MOCK_ANOMALIES: AnomalyReport[] = [
  {
    id: 'ano-01',
    type: 'round_number_heaping',
    title: 'Extreme Round-Number Heaping (40 & 50)',
    schoolId: 'sch-kalyanpur',
    schoolName: 'Kalyanpur Block High School',
    severity: 'high',
    description: 'Reported attendance over the last 30 days clustered at exactly 40 or 50 students in 26 out of 30 days. Natural classroom variance is absent.',
    metricObserved: '86.7% counts end in 0 or 5',
    expectedBaseline: '< 20% by uniform random distribution',
    statisticalPValue: 0.0002,
    detectedAt: '2026-11-27T14:30:00Z',
    status: 'active',
  },
  {
    id: 'ano-02',
    type: 'too_perfect_stability',
    title: 'Too-Perfect Daily Stability (Zero Variance)',
    schoolId: 'sch-chandaka',
    schoolName: 'Chandaka Vidya Mandir',
    severity: 'medium',
    description: 'Attendance remained exactly 48 students for 14 consecutive school days despite heavy regional rainfall and festival holidays.',
    metricObserved: 'Variance σ² = 0.04',
    expectedBaseline: 'Typical rural classroom variance σ² = 8.2 - 14.5',
    statisticalPValue: 0.0015,
    detectedAt: '2026-11-26T16:15:00Z',
    status: 'investigating',
  },
  {
    id: 'ano-03',
    type: 'identical_counts',
    title: 'Identical Daily Section Counts',
    schoolId: 'sch-baramunda',
    schoolName: 'Baramunda Government High School',
    severity: 'medium',
    description: 'Section A and Section B reported identical counts (52 present, 8 absent) for 5 consecutive days.',
    metricObserved: 'Pearson Correlation r = 0.998',
    expectedBaseline: 'Independent section variation r < 0.35',
    detectedAt: '2026-11-25T11:00:00Z',
    status: 'active',
  },
  {
    id: 'ano-04',
    type: 'ghost_student',
    title: 'Duplicate Enrolment across School Boundaries',
    schoolId: 'sch-patia',
    schoolName: 'Patia Model School',
    severity: 'high',
    description: 'Hashed student identity matching DOB, guardian phone, and Aadhaar-token matches an active record in Khordha District School.',
    metricObserved: 'Simultaneous check-in timestamps across 18 km distance',
    expectedBaseline: 'Mutually exclusive institutional enrolment',
    detectedAt: '2026-11-28T09:45:00Z',
    status: 'active',
  },
];

export const MOCK_PARENT_SUMMARIES: ParentMonthlySummary[] = [
  {
    id: 'p-01',
    studentId: 'stu-03',
    studentName: 'Aarav Patel',
    rollNumber: '26-CSE-003',
    schoolName: 'Kalyanpur Adarsha Vidyalaya',
    guardianName: 'Bhavesh Patel',
    guardianPhone: '+91 98610 12347',
    month: 'November 2026',
    daysPresent: 18,
    mealsServed: 18,
    totalWorkingDays: 22,
    status: 'pending',
  },
  {
    id: 'p-02',
    studentId: 'stu-05',
    studentName: 'Subhashree Sahu',
    rollNumber: '26-CSE-005',
    schoolName: 'Chandaka Utkal Vidyapeeth',
    guardianName: 'Pradeep Sahu',
    guardianPhone: '+91 98610 12349',
    month: 'November 2026',
    daysPresent: 15,
    mealsServed: 15,
    totalWorkingDays: 22,
    status: 'confirmed',
    confirmedAt: '2026-11-27T19:20:00Z',
  },
  {
    id: 'p-03',
    studentId: 'stu-10',
    studentName: 'Rajesh Jena',
    rollNumber: '26-CSE-010',
    schoolName: 'Baramunda Government High School',
    guardianName: 'Manmath Jena',
    guardianPhone: '+91 98610 12354',
    month: 'November 2026',
    daysPresent: 21,
    mealsServed: 21,
    totalWorkingDays: 22,
    status: 'disputed',
    disputeReason: 'Child was unwell at home from 12-16 Nov (5 days), but school marked present for all 5 days and claimed mid-day meal.',
  },
];
