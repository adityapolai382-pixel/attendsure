/**
 * Spot-check selection the teacher cannot steer.
 *
 * When a session opens, the server picks a random salt and publishes only its commitment
 * H(salt) in the first chain event. When the session is sealed, the salt is revealed and
 *
 *   sample = partialFisherYates( sorted(presentIds), stream(SHA-256(root | salt | j)) )
 *
 * - The teacher can't predict the sample before closing (the salt is secret until then), so
 *   choosing the moment to close doesn't let them shield a friend.
 * - The server can't swap the salt afterwards (it must match the published commitment).
 * - Anyone holding the exported log can recompute the exact same sample.
 */

import { sha256Hex, fromHex } from './encoding';

export const DEFAULT_SAMPLE_FRACTION = 0.1;
export const DEFAULT_SAMPLE_MIN = 1;
export const DEFAULT_SAMPLE_MAX = 8;

export function commitToSalt(saltHex: string): Promise<string> {
  return sha256Hex(`upasthiti/commit/v1|${saltHex}`);
}

export function sampleSize(
  n: number,
  fraction = DEFAULT_SAMPLE_FRACTION,
  min = DEFAULT_SAMPLE_MIN,
  max = DEFAULT_SAMPLE_MAX,
): number {
  if (n <= 0) return 0;
  return Math.min(n, Math.max(min, Math.min(max, Math.round(n * fraction))));
}

class HashStream {
  private block: Uint32Array = new Uint32Array(0);
  private pos = 0;
  private counter = 0;
  constructor(private readonly seed: string) {}

  async nextU32(): Promise<number> {
    if (this.pos >= this.block.length) {
      const hex = await sha256Hex(`upasthiti/sample/v1|${this.seed}|${this.counter++}`);
      const bytes = fromHex(hex);
      this.block = new Uint32Array(8);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      for (let i = 0; i < 8; i++) this.block[i] = view.getUint32(i * 4, false);
      this.pos = 0;
    }
    return this.block[this.pos++];
  }

  /** Uniform integer in [0, range) using rejection sampling (no modulo bias). */
  async below(range: number): Promise<number> {
    const limit = Math.floor(0x100000000 / range) * range;
    for (;;) {
      const u = await this.nextU32();
      if (u < limit) return u % range;
    }
  }
}

export async function drawSample(root: string, saltHex: string, ids: string[], k: number): Promise<string[]> {
  const pool = Array.from(new Set(ids)).sort();
  const take = Math.min(k, pool.length);
  const stream = new HashStream(`${root}|${saltHex}`);
  for (let i = 0; i < take; i++) {
    const j = i + (await stream.below(pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, take).sort();
}
