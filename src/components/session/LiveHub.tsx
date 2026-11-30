'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Maximize2, Minimize2, Users, WifiOff } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Meter, Notice } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';
import { checkInUrl, rotatingToken, sessionKeyFromString, slotAt } from '@/lib/protocol';
import { cn, fmtTime } from '@/lib/utils';

interface CheckIn {
  seq: number;
  at: string;
  studentId: string;
  name: string;
  rollNo: string;
  deferred: boolean;
}

interface Props {
  sessionId: string;
  classCode: string;
  classTitle: string;
  enrolled: number;
  demo: boolean;
}

/**
 * The teacher's screen. It fetches this session's key once, then derives the rotating code
 * locally, so the code keeps changing even if the connection drops mid-class.
 */
export function LiveHub({ sessionId, classCode, classTitle, enrolled, demo }: Props) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bigCanvasRef = useRef<HTMLCanvasElement>(null);
  const [key, setKey] = useState<{ bytes: Uint8Array; slotSeconds: number; offset: number } | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [present, setPresent] = useState(0);
  const [online, setOnline] = useState(true);
  const [projector, setProjector] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closing, setClosing] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSeq = useRef(0);

  // 1. Get the session key (cached for this tab so a reload works offline).
  useEffect(() => {
    const cacheKey = `upasthiti:session-key:${sessionId}`;
    const load = async () => {
      try {
        const t0 = Date.now();
        const r = await api<{ sessionKey: string; slotSeconds: number; serverTime: number }>(`/api/sessions/${sessionId}/key`);
        const offset = r.serverTime - Math.round((t0 + Date.now()) / 2);
        sessionStorage.setItem(cacheKey, JSON.stringify({ ...r, offset }));
        setKey({ bytes: sessionKeyFromString(r.sessionKey), slotSeconds: r.slotSeconds, offset });
      } catch (e) {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          const c = JSON.parse(cached);
          setKey({ bytes: sessionKeyFromString(c.sessionKey), slotSeconds: c.slotSeconds, offset: c.offset });
        } else {
          setKeyError(e instanceof ApiError ? e.message : 'Could not load the class code.');
        }
      }
    };
    load();
  }, [sessionId]);

  // 2. Rotate the code every slot.
  useEffect(() => {
    if (!key) return;
    let slot = -1;
    let alive = true;
    const tick = async () => {
      const now = Date.now() + key.offset;
      const s = slotAt(now, key.slotSeconds);
      setRemaining(key.slotSeconds - Math.floor((now / 1000) % key.slotSeconds));
      if (s !== slot) {
        slot = s;
        const token = await rotatingToken(key.bytes, s);
        if (alive) setUrl(checkInUrl(window.location.origin, sessionId, s, token));
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [key, sessionId]);

  // 3. Draw it.
  useEffect(() => {
    if (!url) return;
    const opts = { margin: 1, errorCorrectionLevel: 'M' as const, color: { dark: '#18181b', light: '#ffffff' } };
    if (canvasRef.current) QRCode.toCanvas(canvasRef.current, url, { ...opts, width: 272 }).catch(() => {});
    if (projector && bigCanvasRef.current) {
      const size = Math.min(window.innerHeight * 0.72, window.innerWidth * 0.55, 720);
      QRCode.toCanvas(bigCanvasRef.current, url, { ...opts, width: Math.round(size) }).catch(() => {});
    }
  }, [url, projector]);

  // 4. Poll for new check-ins.
  const poll = useCallback(async () => {
    try {
      const r = await api<{ status: string; presentCount: number; checkIns: CheckIn[] }>(
        `/api/sessions/${sessionId}/live?since=${lastSeq.current}`,
      );
      setOnline(true);
      setPresent(r.presentCount);
      if (r.checkIns.length) {
        lastSeq.current = r.checkIns[r.checkIns.length - 1].seq;
        setCheckIns((prev) => [...r.checkIns.slice().reverse(), ...prev]);
      }
      if (r.status !== 'open') router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) setOnline(false);
    }
  }, [sessionId, router]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    if (!projector) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setProjector(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [projector]);

  async function close() {
    setClosing(true);
    setError(null);
    try {
      await api(`/api/sessions/${sessionId}/close`, { method: 'POST' });
      router.refresh();
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not close the class.');
      setClosing(false);
    }
  }

  async function simulate() {
    setSimulating(true);
    try {
      for (let i = 0; i < 20; i++) {
        const r = await api<{ added: number; remaining: number }>(`/api/sessions/${sessionId}/simulate`, { method: 'POST' });
        await poll();
        if (r.remaining === 0) break;
        await new Promise((res) => setTimeout(res, 600));
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Simulation failed.');
    } finally {
      setSimulating(false);
    }
  }

  const share = enrolled ? present / enrolled : 0;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted">
            <span>{classCode}</span>
            <Badge tone="ok">Checking in</Badge>
            {!online && (
              <Badge tone="warn">
                <WifiOff className="size-3" aria-hidden="true" /> Offline
              </Badge>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-semibold">{classTitle}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setProjector(true)} disabled={!url}>
            <Maximize2 className="size-4" aria-hidden="true" /> Projector view
          </Button>
          <Button onClick={() => setConfirmClose(true)}>Close check-in</Button>
        </div>
      </div>

      {!online && (
        <Notice tone="warn" className="mb-6" title="You're offline">
          The code keeps changing, so students can still scan it. Their phones will save their check-ins and send them
          when they reconnect.
        </Notice>
      )}
      {keyError && (
        <Notice tone="bad" className="mb-6" role="alert">
          {keyError}
        </Notice>
      )}
      {error && (
        <Notice tone="bad" className="mb-6" role="alert">
          {error}
        </Notice>
      )}

      {confirmClose && (
        <Card className="mb-6 border-accent/30 p-5">
          <h2 className="font-semibold">Close check-in now?</h2>
          <p className="mt-1 text-sm text-muted">
            Anyone who hasn&apos;t scanned is marked absent. The register is sealed and a few names are drawn for a quick
            roll call. Students who checked in while offline can still sync for 72 hours.
          </p>
          <div className="mt-4 flex gap-2">
            <Button onClick={close} loading={closing}>
              Close and seal
            </Button>
            <Button variant="ghost" onClick={() => setConfirmClose(false)} disabled={closing}>
              Keep it open
            </Button>
          </div>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[auto_1fr]">
        <Card className="p-5 lg:w-[320px]">
          <div className="mx-auto w-fit rounded-lg bg-white p-2 ring-1 ring-line">
            {url ? (
              <canvas ref={canvasRef} className="block size-[272px]" aria-label="Check-in code. It changes every few seconds." role="img" />
            ) : (
              <div className="size-[272px] animate-pulse rounded bg-subtle" />
            )}
          </div>
          <div className="mt-4">
            <Meter value={key ? remaining / key.slotSeconds : 0} label="Time until the code changes" tone="neutral" className="h-1" />
            <p className="mt-2 text-center text-sm text-muted" aria-live="off">
              Changes in <span className="tabular">{remaining}</span> s
            </p>
          </div>
          <p className="mt-4 max-w-[272px] text-sm text-muted">
            Students open their phone camera and scan. No app to install.
          </p>
          {demo && (
            <div className="mt-5 space-y-2 border-t border-line pt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-faint">Demo</p>
              <Button variant="secondary" size="sm" className="w-full" onClick={simulate} loading={simulating}>
                <Users className="size-4" aria-hidden="true" /> Add simulated classmates
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                disabled={!url}
                onClick={async () => {
                  if (!url) return;
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                }}
              >
                <Copy className="size-4" aria-hidden="true" /> {copied ? 'Copied' : 'Copy this code as a link'}
              </Button>
              <p className="text-xs text-faint">
                Paste the link in a student&apos;s browser after 30 seconds to see a forwarded code get rejected.
              </p>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <p className="tabular text-3xl font-semibold" aria-live="polite">
                {present} <span className="text-lg font-normal text-muted">of {enrolled} checked in</span>
              </p>
            </div>
            <p className="tabular text-sm text-muted">{Math.round(share * 100)}%</p>
            <Meter value={share} label="Share of the class checked in" tone="ok" className="basis-full" />
          </div>
          {checkIns.length === 0 ? (
            <EmptyState title="Waiting for the first check-in" icon={<Users className="size-5" />}>
              Names appear here as students scan.
            </EmptyState>
          ) : (
            <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto" aria-label="Check-ins, newest first">
              {checkIns.map((c) => (
                <li key={c.seq} className="flex animate-fade-in items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="font-medium">{c.name}</span> <span className="text-faint">{c.rollNo}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {c.deferred && <Badge tone="warn">Synced later</Badge>}
                    <span className="tabular text-faint">{fmtTime(c.at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {projector && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Projector view"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-white p-6 text-zinc-900"
        >
          <button
            type="button"
            onClick={() => setProjector(false)}
            className="absolute right-5 top-5 inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-100"
          >
            <Minimize2 className="size-4" aria-hidden="true" /> Exit
          </button>
          <p className="text-2xl font-semibold">
            {classCode} · {classTitle}
          </p>
          <canvas ref={bigCanvasRef} role="img" aria-label="Check-in code" />
          <div className="flex items-center gap-8 text-xl">
            <span className="tabular">
              <span className="font-semibold">{present}</span> of {enrolled} checked in
            </span>
            <span className={cn('tabular text-zinc-500')}>Changes in {remaining} s</span>
          </div>
          <p className="text-zinc-500">Scan with your phone camera</p>
        </div>
      )}
    </>
  );
}
