import { NextResponse } from 'next/server';
import { CreateSessionRequest, AttendanceSession } from '@/lib/types';
import { generateSessionKey } from '@/lib/crypto';

export async function POST(request: Request) {
  try {
    const body: CreateSessionRequest = await request.json();

    const session: AttendanceSession = {
      id: `ses-${Date.now().toString().slice(-6)}`,
      institutionId: 'inst-soa-iter',
      institutionName: 'Siksha O Anusandhan University',
      classCode: body.classCode,
      courseName: body.courseName,
      teacherId: body.teacherId,
      teacherName: body.teacherName,
      mode: body.mode,
      startedAt: new Date().toISOString(),
      status: 'active',
      sessionKeyHex: generateSessionKey(),
      currentSlot: Math.floor(Date.now() / 5000),
      totalEnrolled: body.totalEnrolled,
      markedPresentCount: 0,
      spotCheckedCount: 0,
    };

    return NextResponse.json({ success: true, session });
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({
    sessions: [
      {
        id: 'ses-2026-1128-401',
        classCode: 'CSE-401',
        courseName: 'Distributed Systems & Cryptography',
        teacherName: 'Prof. A. K. Ray',
        status: 'sealed',
        markedPresentCount: 54,
        totalEnrolled: 60,
      },
    ],
  });
}
