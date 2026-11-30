import { describe, expect, it } from 'vitest';
import {
  GENESIS_HASH,
  canonicalJson,
  checkInUrl,
  commitToSalt,
  deriveSessionKey,
  drawSample,
  exportPublicJwk,
  fromB64url,
  generateDeviceKey,
  hashEvent,
  isP256PublicJwk,
  parseCheckInUrl,
  randomBytes,
  randomId,
  rotatingToken,
  sampleSize,
  signClaim,
  slotAt,
  toHex,
  verifyChain,
  verifyClaim,
  type ChainEvent,
  type ClaimFields,
  type EventBody,
} from '@/lib/protocol';

describe('canonical JSON', () => {
  it('sorts keys at every depth and drops undefined', () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { z: 1, y: 2 }], c: null }, u: undefined })).toBe(
      '{"a":{"c":null,"d":[1,{"y":2,"z":1}]},"b":1}',
    );
  });
  it('rejects values that would hash ambiguously', () => {
    expect(() => canonicalJson({ n: NaN })).toThrow();
  });
});

describe('rotating token', () => {
  it('is deterministic per (session, slot) and changes every slot', async () => {
    const kT = randomBytes(32);
    const ks = await deriveSessionKey(kT, 'abc123defg');
    const a = await rotatingToken(ks, 1000);
    expect(a).toMatch(/^[A-Za-z0-9_-]{11}$/);
    expect(await rotatingToken(ks, 1000)).toBe(a);
    expect(await rotatingToken(ks, 1001)).not.toBe(a);
    const other = await deriveSessionKey(kT, 'zzz123defg');
    expect(await rotatingToken(other, 1000)).not.toBe(a);
  });
  it('maps time to 10 s slots', () => {
    expect(slotAt(0)).toBe(0);
    expect(slotAt(9_999)).toBe(0);
    expect(slotAt(10_000)).toBe(1);
  });
  it('round-trips the check-in URL and rejects junk', () => {
    const url = checkInUrl('https://x.test', 'abc123defg', 42, 'AAAAAAAAAAA');
    expect(parseCheckInUrl(url)).toEqual({ sessionId: 'abc123defg', slot: 42, token: 'AAAAAAAAAAA' });
    expect(parseCheckInUrl('https://x.test/c/abc?s=1&t=short')).toBeNull();
    expect(parseCheckInUrl('not a url')).toBeNull();
  });
  it('generates unambiguous ids', () => {
    for (let i = 0; i < 50; i++) expect(randomId(10)).toMatch(/^[2-9a-hjkmnp-z]{10}$/);
  });
});

describe('device-signed claims', () => {
  const fields: ClaimFields = {
    sessionId: 'abc123defg',
    studentId: 'stu_1',
    deviceId: 'dev_1',
    slot: 123,
    token: 'AAAAAAAAAAA',
    nonce: 'n0nce-n0nce-n0nce',
    deviceTime: '2026-11-30T10:00:00.000Z',
  };

  it('verifies with the enrolled public key only', async () => {
    const mine = await generateDeviceKey();
    const theirs = await generateDeviceKey();
    const jwk = await exportPublicJwk(mine.publicKey);
    expect(isP256PublicJwk(jwk)).toBe(true);
    const sig = await signClaim(mine.privateKey, fields);
    expect(fromB64url(sig)).toHaveLength(64);
    expect(await verifyClaim(jwk, fields, sig)).toBe(true);
    expect(await verifyClaim(await exportPublicJwk(theirs.publicKey), fields, sig)).toBe(false);
  });

  it('binds every field: changing the student, slot or token breaks the signature', async () => {
    const k = await generateDeviceKey();
    const jwk = await exportPublicJwk(k.publicKey);
    const sig = await signClaim(k.privateKey, fields);
    expect(await verifyClaim(jwk, { ...fields, studentId: 'stu_2' }, sig)).toBe(false);
    expect(await verifyClaim(jwk, { ...fields, slot: 124 }, sig)).toBe(false);
    expect(await verifyClaim(jwk, { ...fields, token: 'BBBBBBBBBBB' }, sig)).toBe(false);
  });

  it('private keys are not exportable', async () => {
    const k = await generateDeviceKey();
    await expect(crypto.subtle.exportKey('jwk', k.privateKey)).rejects.toThrow();
  });

  it('rejects JWKs that carry a private part', async () => {
    expect(isP256PublicJwk({ kty: 'EC', crv: 'P-256', x: 'a'.repeat(43), y: 'b'.repeat(43), d: 'c' })).toBe(false);
  });
});

async function buildChain(n: number): Promise<ChainEvent[]> {
  const events: ChainEvent[] = [];
  let prev = GENESIS_HASH;
  for (let i = 1; i <= n; i++) {
    const body: EventBody = {
      seq: i,
      type: i === 1 ? 'open' : 'claim',
      sessionId: 's1',
      subjectId: i === 1 ? null : `stu_${i}`,
      deviceId: null,
      actorId: null,
      at: new Date(1_700_000_000_000 + i * 1000).toISOString(),
      payload: { slot: i },
    };
    const hash = await hashEvent(prev, body);
    events.push({ ...body, prevHash: prev, hash });
    prev = hash;
  }
  return events;
}

describe('hash chain', () => {
  it('verifies an honest chain', async () => {
    const chain = await buildChain(20);
    expect((await verifyChain(chain)).ok).toBe(true);
  });

  it('catches an edited record even when its stored hash is left alone', async () => {
    const chain = await buildChain(20);
    chain[9] = { ...chain[9], subjectId: 'stu_999' };
    expect(await verifyChain(chain)).toMatchObject({ ok: false, seq: 10, reason: 'content' });
  });

  it('catches a rewritten record whose hash was recomputed (the next link breaks)', async () => {
    const chain = await buildChain(20);
    const forged = { ...chain[9], payload: { slot: 999 } };
    forged.hash = await hashEvent(forged.prevHash, forged);
    chain[9] = forged;
    expect(await verifyChain(chain)).toMatchObject({ ok: false, seq: 11, reason: 'link' });
  });

  it('catches deleted records', async () => {
    const chain = await buildChain(10);
    expect(await verifyChain([...chain.slice(0, 4), ...chain.slice(5)])).toMatchObject({
      ok: false,
      reason: 'sequence',
    });
  });
});

describe('spot-check sampling', () => {
  const ids = Array.from({ length: 50 }, (_, i) => `stu_${String(i).padStart(2, '0')}`);

  it('sizes the sample at ~10%, at least 1, at most 8', () => {
    expect(sampleSize(0)).toBe(0);
    expect(sampleSize(3)).toBe(1);
    expect(sampleSize(48)).toBe(5);
    expect(sampleSize(200)).toBe(8);
  });

  it('is reproducible from (root, salt) and independent of input order', async () => {
    const a = await drawSample('r'.repeat(64), 'ab', ids, 5);
    const b = await drawSample('r'.repeat(64), 'ab', [...ids].reverse(), 5);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(5);
    expect(await drawSample('r'.repeat(64), 'ac', ids, 5)).not.toEqual(a);
  });

  it('commitment binds to the salt', async () => {
    const c = await commitToSalt('00ff');
    expect(c).toHaveLength(64);
    expect(await commitToSalt('00fe')).not.toBe(c);
  });

  it('is close to uniform (chi-square over 3000 draws)', async () => {
    const pool = ids.slice(0, 10);
    const hits = new Map<string, number>(pool.map((id) => [id, 0]));
    const draws = 3000;
    for (let i = 0; i < draws; i++) {
      const [pick] = await drawSample(toHex(randomBytes(32)), String(i), pool, 1);
      hits.set(pick, (hits.get(pick) ?? 0) + 1);
    }
    const expected = draws / pool.length;
    const chi2 = [...hits.values()].reduce((s, o) => s + (o - expected) ** 2 / expected, 0);
    expect(chi2).toBeLessThan(27.88); // χ²(9) critical value at p = 0.001
  });
});
