'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Minus, Plus, Undo2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, FieldHint, Input, Label, Notice, Textarea } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';
import { cn } from '@/lib/utils';

interface Child {
  id: string;
  name: string;
  rollNo: string;
  absentLast: boolean;
  risk: number;
}

/**
 * School mode: children have no phones. The teacher counts heads (or taps them on a photo that
 * never leaves this device), taps the few who are absent, and the two numbers are reconciled
 * before the register is sealed. Nothing here identifies a child from an image.
 */
export function SchoolRegister({ sessionId, classTitle, roll }: { sessionId: string; classTitle: string; roll: Child[] }) {
  const router = useRouter();
  const [absent, setAbsent] = useState<Set<string>>(new Set());
  const [headcount, setHeadcount] = useState<number | ''>('');
  const [meals, setMeals] = useState<number | ''>('');
  const [mealsTouched, setMealsTouched] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const present = roll.length - absent.size;
  const diff = headcount === '' ? 0 : present - headcount;
  const mismatch = headcount !== '' && Math.abs(diff) > 2;
  const mealCount = mealsTouched && meals !== '' ? meals : present;

  function toggle(id: string) {
    setAbsent((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    if (headcount === '') return setError('Enter the headcount first.');
    setBusy(true);
    setError(null);
    try {
      await api(`/api/sessions/${sessionId}/register`, {
        body: { headcount, absentIds: [...absent], meals: mealCount, note: note.trim() || undefined },
      });
      router.refresh();
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not submit the register.');
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-muted">Today&apos;s register</p>
        <h1 className="mt-1 text-2xl font-semibold">{classTitle}</h1>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader
            title="Mark who is absent"
            description="Children most likely to be away are at the top. Tap a name to mark them absent."
            action={
              <span className="tabular text-sm text-muted">
                <span className="font-medium text-fg">{present}</span> present
              </span>
            }
          />
          <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
            {roll.map((c) => {
              const isAbsent = absent.has(c.id);
              return (
                <li key={c.id} className="sm:border-b sm:border-line sm:[&:nth-child(odd)]:border-r">
                  <button
                    type="button"
                    aria-pressed={isAbsent}
                    onClick={() => toggle(c.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors',
                      isAbsent ? 'bg-bad-soft' : 'hover:bg-subtle',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="tabular mr-2 text-sm text-faint">{c.rollNo}</span>
                      <span className={cn(isAbsent && 'font-medium')}>{c.name}</span>
                      {c.absentLast && !isAbsent && <span className="block pl-7 text-xs text-faint">Absent last time</span>}
                    </span>
                    <span className={cn('shrink-0 text-sm', isAbsent ? 'font-medium text-bad' : 'text-faint')}>
                      {isAbsent ? 'Absent' : 'Present'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6 lg:sticky lg:top-20">
          <Card className="p-5">
            <Label htmlFor="headcount">Headcount</Label>
            <p className="mt-0.5 text-sm text-muted">Count the children in the room.</p>
            <div className="mt-3 flex items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                aria-label="One fewer"
                onClick={() => setHeadcount((h) => Math.max(0, (h === '' ? present : h) - 1))}
              >
                <Minus className="size-4" />
              </Button>
              <Input
                id="headcount"
                inputMode="numeric"
                className="tabular text-center text-lg font-semibold"
                value={headcount}
                placeholder="—"
                onChange={(e) => setHeadcount(e.target.value === '' ? '' : Math.min(500, Number(e.target.value.replace(/\D/g, ''))))}
              />
              <Button variant="secondary" size="md" aria-label="One more" onClick={() => setHeadcount((h) => (h === '' ? present : h) + 1)}>
                <Plus className="size-4" />
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => fileRef.current?.click()}>
              <Camera className="size-4" aria-hidden="true" /> Count from a photo
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setPhoto(URL.createObjectURL(f));
                e.target.value = '';
              }}
            />
            <p className="mt-2 text-xs text-faint">The photo stays on this phone and is discarded as soon as you&apos;re done.</p>
          </Card>

          <Card className="p-5">
            <Label htmlFor="meals">Mid-day meals served</Label>
            <Input
              id="meals"
              inputMode="numeric"
              className="tabular mt-2"
              value={mealCount}
              onChange={(e) => {
                setMealsTouched(true);
                setMeals(e.target.value === '' ? '' : Number(e.target.value.replace(/\D/g, '')));
              }}
            />
            {typeof mealCount === 'number' && mealCount > present && (
              <FieldHint error>Can&apos;t be more than the {present} children present.</FieldHint>
            )}
          </Card>

          <Card className="p-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Marked present</dt>
                <dd className="tabular font-medium">{present}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Headcount</dt>
                <dd className="tabular font-medium">{headcount === '' ? '—' : headcount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Difference</dt>
                <dd>
                  {headcount === '' ? (
                    '—'
                  ) : mismatch ? (
                    <Badge tone="warn">{Math.abs(diff)} off</Badge>
                  ) : (
                    <Badge tone="ok">{diff === 0 ? 'Matches' : `Within 2`}</Badge>
                  )}
                </dd>
              </div>
            </dl>
            {mismatch && (
              <div className="mt-4">
                <Notice tone="warn">
                  The register and the headcount are more than 2 apart. Recount, or explain why below.
                </Notice>
                <Label htmlFor="note" className="mt-3">
                  Note
                </Label>
                <Textarea
                  id="note"
                  className="mt-1.5"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Three children from Class IV sat in today."
                />
              </div>
            )}
            {error && (
              <p className="mt-3 text-sm text-bad" role="alert">
                {error}
              </p>
            )}
            <Button
              className="mt-4 w-full"
              size="lg"
              onClick={submit}
              loading={busy}
              disabled={headcount === '' || (mismatch && !note.trim()) || (typeof mealCount === 'number' && mealCount > present)}
            >
              Submit and seal
            </Button>
            <p className="mt-2 text-xs text-faint">Once sealed, the register can only be changed by a recorded correction.</p>
          </Card>
        </div>
      </div>

      {photo && (
        <PhotoCounter
          src={photo}
          onDone={(n) => {
            setHeadcount(n);
            URL.revokeObjectURL(photo);
            setPhoto(null);
          }}
          onCancel={() => {
            URL.revokeObjectURL(photo);
            setPhoto(null);
          }}
        />
      )}
    </>
  );
}

function PhotoCounter({ src, onDone, onCancel }: { src: string; onDone: (n: number) => void; onCancel: () => void }) {
  const [dots, setDots] = useState<{ x: number; y: number }[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  const count = useMemo(() => dots.length, [dots]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Count heads on the photo" className="fixed inset-0 z-50 flex flex-col bg-black/90">
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <p className="text-sm">
          Tap each head once. <span className="tabular font-semibold">{count}</span> counted
        </p>
        <div className="flex gap-2">
          <button type="button" className="rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10" onClick={() => setDots((d) => d.slice(0, -1))}>
            <Undo2 className="inline size-4" aria-hidden="true" /> Undo
          </button>
          <button ref={closeRef} type="button" className="rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-black" onClick={() => onDone(count)}>
            Use {count}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-2">
        <div className="relative mx-auto w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Class photo for counting. It is not uploaded."
            className="block max-h-[calc(100dvh-5rem)] max-w-full cursor-crosshair select-none"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setDots((d) => [...d, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }]);
            }}
          />
          {dots.map((d, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-marigold/80"
              style={{ left: `${d.x * 100}%`, top: `${d.y * 100}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
