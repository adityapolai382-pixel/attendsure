'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { Button, Card, FieldHint, Input, Label, Notice } from '@/components/ui';
import { parseCheckInUrl } from '@/lib/protocol';

type State = 'idle' | 'starting' | 'scanning' | 'denied' | 'unavailable';

interface Detector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}

/**
 * Uses the browser's built-in BarcodeDetector where it exists (Chrome on Android, Safari 17+)
 * and falls back to jsQR, loaded only when needed, everywhere else.
 */
export function Scanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<State>('idle');
  const [hint, setHint] = useState<string | null>(null);
  const [pasted, setPasted] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const go = useCallback(
    (raw: string) => {
      const parsed = parseCheckInUrl(raw);
      if (!parsed) return false;
      try {
        if (new URL(raw).host !== window.location.host) return false;
      } catch {
        return false;
      }
      stop();
      router.push(`/c/${parsed.sessionId}?s=${parsed.slot}&t=${parsed.token}`);
      return true;
    },
    [router, stop],
  );

  useEffect(() => stop, [stop]);

  async function start() {
    setState('starting');
    setHint(null);
    if (!navigator.mediaDevices?.getUserMedia) return setState('unavailable');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setState('scanning');
      loop();
    } catch (e) {
      setState((e as DOMException)?.name === 'NotAllowedError' ? 'denied' : 'unavailable');
    }
  }

  async function loop() {
    const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    let detector: Detector | null = null;
    if (BD) {
      try {
        detector = new BD({ formats: ['qr_code'] });
      } catch {
        detector = null;
      }
    }
    const jsQR = detector ? null : (await import('jsqr')).default;
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    let misses = 0;

    const step = async () => {
      if (!streamRef.current) return;
      let text: string | null = null;
      if (video.readyState >= 2) {
        if (detector) {
          const codes = await detector.detect(video).catch(() => []);
          text = codes[0]?.rawValue ?? null;
        } else if (jsQR) {
          const w = Math.min(640, video.videoWidth);
          const h = Math.round((video.videoHeight / video.videoWidth) * w);
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(video, 0, 0, w, h);
          const img = ctx.getImageData(0, 0, w, h);
          text = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' })?.data ?? null;
        }
      }
      if (text) {
        if (go(text)) return;
        if (++misses % 10 === 1) setHint("That isn't an Upasthiti check-in code.");
      }
      setTimeout(step, 180);
    };
    step();
  }

  return (
    <div className="max-w-md space-y-6">
      <Card className="overflow-hidden">
        <div className="relative aspect-square bg-zinc-900">
          <video ref={videoRef} playsInline muted className="size-full object-cover" aria-label="Camera preview" />
          <canvas ref={canvasRef} className="hidden" />
          {state === 'scanning' && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-white/80" />
          )}
          {state !== 'scanning' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white">
              <Camera className="size-8 opacity-80" aria-hidden="true" />
              {state === 'denied' ? (
                <p className="text-sm">Camera access was blocked. Allow it in your browser settings, or use your phone&apos;s camera app.</p>
              ) : state === 'unavailable' ? (
                <p className="text-sm">No camera available here. Use your phone&apos;s camera app, or paste the link below.</p>
              ) : (
                <Button onClick={start} loading={state === 'starting'} className="bg-white text-zinc-900 hover:bg-zinc-100">
                  Start camera
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="px-5 py-4 text-sm text-muted" aria-live="polite">
          {hint ?? 'Tip: your phone’s own camera app works too. It opens the check-in link directly.'}
        </div>
      </Card>

      <Card className="p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPasteError(go(pasted.trim()) ? null : "That doesn't look like a check-in link from this site.");
          }}
        >
          <Label htmlFor="paste">Or paste a check-in link</Label>
          <Input id="paste" className="mt-1.5" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="https://…/c/…" />
          {pasteError && <FieldHint error>{pasteError}</FieldHint>}
          <Button type="submit" variant="secondary" className="mt-3" disabled={!pasted.trim()}>
            Check in
          </Button>
        </form>
      </Card>

      <Notice>Codes change every 10 seconds. A link someone forwarded you will almost always have expired.</Notice>
    </div>
  );
}
