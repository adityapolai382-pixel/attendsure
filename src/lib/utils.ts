import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const TZ = 'Asia/Kolkata';

export function fmtDate(d: Date | string | number, opts: Intl.DateTimeFormatOptions = {}) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: TZ, ...opts });
}

export function fmtTime(d: Date | string | number) {
  return new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
}

export function fmtDateTime(d: Date | string | number) {
  return `${fmtDate(d, { weekday: 'short' })}, ${fmtTime(d)}`;
}

export function pct(x: number | null | undefined, digits = 0) {
  if (x == null || Number.isNaN(x)) return '—';
  return `${(x * 100).toFixed(digits)}%`;
}

export function initials(name: string) {
  return name
    .replace(/^(Dr|Prof|Smt|Sri|Mr|Ms)\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
