import { NextResponse } from 'next/server';
import { MOCK_PARENT_SUMMARIES } from '@/lib/mock';

export async function GET() {
  return NextResponse.json({ summaries: MOCK_PARENT_SUMMARIES });
}

export async function POST(request: Request) {
  try {
    const { id, action, disputeReason } = await request.json();
    return NextResponse.json({
      success: true,
      id,
      action,
      disputeReason,
      auditedAt: new Date().toISOString(),
      routing: 'Escalated to Block Education Officer / Independent Auditor queue.',
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid audit action' }, { status: 400 });
  }
}
