import { NextResponse } from 'next/server';
import { HashChainBlock, VerifySessionResponse } from '@/lib/types';
import { verifyHashChain } from '@/lib/crypto';

export async function POST(request: Request) {
  try {
    const { blocks, claimedRoot }: { blocks: HashChainBlock[]; claimedRoot: string } =
      await request.json();

    const t0 = performance.now();
    const result = await verifyHashChain(blocks, claimedRoot);
    const duration = performance.now() - t0;

    const response: VerifySessionResponse = {
      sessionId: blocks[0]?.recordId ? 'ses-verified' : 'empty',
      isValid: result.isValid,
      totalRecords: blocks.length,
      recomputedRootHash: result.recomputedHash || claimedRoot,
      claimedRootHash: claimedRoot,
      brokenBlockIndex: result.brokenIndex,
      errorMessage: result.isValid ? undefined : `Hash link mismatch at block #${result.brokenIndex}`,
      verificationDurationMs: Math.round(duration * 100) / 100,
    };

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { isValid: false, errorMessage: 'Verification failed' },
      { status: 500 }
    );
  }
}
