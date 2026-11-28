import { NextResponse } from 'next/server';
import { MOCK_ANOMALIES } from '@/lib/mock';

export async function GET() {
  return NextResponse.json({
    anomalies: MOCK_ANOMALIES,
    summary: {
      totalAlerts: MOCK_ANOMALIES.length,
      highSeverity: MOCK_ANOMALIES.filter((a) => a.severity === 'high').length,
      heapingDetected: true,
      stabilityDetected: true,
      ghostsDetected: true,
    },
  });
}
