import type { Feel } from '../state/app';
import { dateKey } from '../state/app';

/**
 * A week of posture history. In this prototype the days are generated sample data (the
 * simulated shirt only runs while the demo is open); the summaries are what a real log would use.
 *
 * Each day is 9 AM–5 PM in 15-minute blocks. A block records how much of it the shirt could
 * read, and of that, how much was past the wearer's alert point. Unread time stays a gap:
 * it is never filled in.
 */
export const START_HOUR = 9;
export const BLOCK_MIN = 15;
export const BLOCKS = 32;

export interface Block {
  /** Fraction of the 15 minutes the shirt read clearly (0–1). */
  measured: number;
  /** Fraction of the read time spent past the alert point (0–1). */
  slouch: number;
}

export interface Day {
  key: string;
  date: Date;
  blocks: Block[];
  nudges: number;
}

/** Below this, a block shows as a gap: the shirt was off, or unsure. */
export const GAP_BELOW = 0.5;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// How the sample week leans, oldest day first (today last).
const DAY_LEAN = [0.9, 1.3, 0.65, 1.0, 1.45, 0.8, 1.05];
// Hour each day runs heaviest. Mostly mid-afternoon, with the odd heavy morning.
const DAY_PEAK = [15, 10.5, 14.5, 15.5, 11, 14.5, 15];
export const SAMPLE_FEELINGS: (Feel | null)[] = ['okay', 'stiff', 'sore', 'okay', 'easy', 'easy', null];

function sampleDay(daysAgo: number, now: Date): Day {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
  const lean = DAY_LEAN[6 - daysAgo];
  const peak = DAY_PEAK[6 - daysAgo];
  const r = rng(date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate());
  const lunchOff = r() < 0.6; // took the shirt off over lunch
  const blocks: Block[] = [];
  for (let i = 0; i < BLOCKS; i++) {
    const hour = START_HOUR + i / 4;
    const curve = 0.14 + 0.38 * Math.exp(-((hour - peak) ** 2) / 1.8) + 0.05 * Math.exp(-((hour - 16) ** 2) / 3);
    const slouch = Math.min(0.95, Math.max(0, curve * lean + (r() - 0.5) * 0.14));
    let measured = r() < 0.08 ? 0.3 + r() * 0.3 : 0.85 + r() * 0.15; // the odd unsure stretch
    if (lunchOff && hour >= 12.25 && hour < 13) measured = 0;
    blocks.push({ measured, slouch });
  }
  const nudges = Math.round(blocks.reduce((n, b) => n + (b.measured >= GAP_BELOW && b.slouch > 0.35 ? 1 : 0), 0) * 0.6);
  return { key: dateKey(date), date, blocks, nudges };
}

/** The last seven days, oldest first. Today is last. */
export function sampleWeek(now = new Date()): Day[] {
  return [6, 5, 4, 3, 2, 1, 0].map((d) => sampleDay(d, now));
}

/** Sample check-ins for the past days, so the week view has something to show. */
export function sampleFeelings(now = new Date()): Record<string, Feel> {
  const out: Record<string, Feel> = {};
  sampleWeek(now).forEach((d, i) => {
    const f = SAMPLE_FEELINGS[i];
    if (f) out[d.key] = f;
  });
  return out;
}

// ---- summaries: descriptive, never a score ----

export const measuredMin = (d: Day) => d.blocks.reduce((m, b) => m + (b.measured >= GAP_BELOW ? b.measured * BLOCK_MIN : 0), 0);
export const slouchMin = (d: Day) => d.blocks.reduce((m, b) => m + (b.measured >= GAP_BELOW ? b.measured * b.slouch * BLOCK_MIN : 0), 0);
export const gapCount = (d: Day) => {
  let n = 0;
  d.blocks.forEach((b, i) => {
    if (b.measured < GAP_BELOW && (i === 0 || d.blocks[i - 1].measured >= GAP_BELOW)) n++;
  });
  return n;
};
const share = (d: Day) => slouchMin(d) / Math.max(1, measuredMin(d));

export const fmtClock = (h: number) => `${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}`;

export function fmtRange(from: number, to: number) {
  const ap = (h: number) => (h < 12 ? 'AM' : 'PM');
  const n = (h: number) => ((h + 11) % 12) + 1;
  return ap(from) === ap(to) ? `${n(from)}–${n(to)} ${ap(to)}` : `${n(from)} ${ap(from)}–${n(to)} ${ap(to)}`;
}

export function fmtDuration(min: number) {
  const m = Math.round(min);
  const h = Math.floor(m / 60);
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
}

/** The two-hour window, on the hour, with the most time past the alert point. */
export function heaviestWindow(d: Day) {
  let best = 0;
  let bestStart = START_HOUR;
  for (let start = 0; start + 8 <= BLOCKS; start += 4) {
    const sum = d.blocks.slice(start, start + 8).reduce((m, b) => m + (b.measured >= GAP_BELOW ? b.measured * b.slouch : 0), 0);
    if (sum > best) {
      best = sum;
      bestStart = START_HOUR + start / 4;
    }
  }
  return { from: bestStart, to: bestStart + 2, label: fmtRange(bestStart, bestStart + 2) };
}

export type Compared = 'more' | 'less' | 'usual';

/** Compared with this wearer's own week, not with an ideal. */
export function compareToUsual(d: Day, week: Day[]): Compared {
  const shares = week.map(share).sort((a, b) => a - b);
  const median = shares[Math.floor(shares.length / 2)];
  const s = share(d);
  return s > median * 1.2 ? 'more' : s < median * 0.8 ? 'less' : 'usual';
}

export function weekPattern(week: Day[]) {
  const afternoons = week.filter((d) => heaviestWindow(d).from >= 12).length;
  const mornings = week.length - afternoons;
  if (afternoons >= Math.ceil(week.length * 0.6)) return `You slouched most in the afternoon on ${afternoons} of ${week.length} days.`;
  if (mornings >= Math.ceil(week.length * 0.6)) return `You slouched most in the morning on ${mornings} of ${week.length} days.`;
  return "The time you slouched most moved around this week.";
}

export const FEEL_LABEL: Record<Feel, string> = { easy: 'Easy', okay: 'Okay', stiff: 'Stiff', sore: 'Sore' };

/**
 * Put how the wearer felt next to what the shirt read. A mismatch is something to notice,
 * not a verdict on which one is right.
 */
export function feelNote(c: Compared, feel: Feel): { text: string; mismatch: boolean } {
  const f = FEEL_LABEL[feel].toLowerCase();
  const tense = feel === 'easy' || feel === 'okay';
  if (c === 'more' && tense) return { text: `The shirt read more time past your alert point than usual, and you felt ${f}. Both can be true.`, mismatch: true };
  if (c === 'less' && !tense) return { text: `The shirt read a lighter day than usual, but you felt ${f}. Posture is only part of how a back feels.`, mismatch: true };
  if (c === 'more') return { text: 'The shirt also read more time past your alert point than usual.', mismatch: false };
  if (c === 'less') return { text: 'That lines up with a lighter day on the shirt.', mismatch: false };
  return { text: 'The shirt read a fairly usual day.', mismatch: false };
}

/** The detailed log as CSV: one row per 15-minute block. Unread blocks say so instead of guessing. */
export function weekCsv(week: Day[], feelings: Record<string, Feel>) {
  const rows = ['date,block_start,minutes_read,minutes_past_alert_point,no_reading,felt'];
  for (const d of week) {
    d.blocks.forEach((b, i) => {
      const mins = START_HOUR * 60 + i * BLOCK_MIN;
      const start = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
      const gap = b.measured < GAP_BELOW;
      const read = gap ? '' : (b.measured * BLOCK_MIN).toFixed(1);
      const past = gap ? '' : (b.measured * b.slouch * BLOCK_MIN).toFixed(1);
      rows.push([d.key, start, read, past, gap ? 'yes' : 'no', feelings[d.key] ?? ''].join(','));
    });
  }
  return rows.join('\n') + '\n';
}
