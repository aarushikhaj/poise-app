import { SENSOR_IDS, type PostureFrame, type SensorId, type Tilt } from '../sensors/types';

export type Snapshot = Record<SensorId, Tilt>;
export type Sensitivity = 'gentle' | 'medium' | 'strict';

/** Average the frames collected while the wearer held still. */
export function averageFrames(frames: PostureFrame[]): Snapshot {
  const out = {} as Snapshot;
  for (const id of SENSOR_IDS) {
    const p = frames.reduce((a, f) => a + f.tilt[id].pitch, 0) / frames.length;
    const r = frames.reduce((a, f) => a + f.tilt[id].roll, 0) / frames.length;
    out[id] = { pitch: p, roll: r };
  }
  return out;
}

/** One number for "how slouched": mostly upper back, plus the chest pod. */
export function postureScore(s: Snapshot | PostureFrame['tilt']): number {
  return 0.6 * s[1].pitch + 0.4 * s[6].pitch;
}

/** Upper-back rounding relative to mid back. Hips can bend when sitting; this shouldn't. */
const upperRounding = (s: Snapshot) => s[1].pitch - s[4].pitch;

export const LIMITS = {
  /** Wall: back pods within this many degrees of vertical. */
  wallMin: -8,
  wallMax: 12,
  /** Wall: 1 vs 4 and 4 vs 5 must line up within this. */
  wallLine: 8,
  /** Wall: shoulders level within this. */
  shoulderLevel: 5,
  /** Sitting: allowed extra rounding vs standing. */
  sitRoundMore: 7,
  /** Sitting: rounding less than standing by more than this = stiff overcorrection. */
  sitRoundLess: 8,
  /** Slouch: smallest believable range between sitting tall and slouching. */
  slouchMinRange: 10,
  /** Slouch: bigger than this isn't a slouch, it's folding over. */
  slouchMaxRange: 55,
} as const;

export type CheckResult =
  | { ok: true }
  | {
      ok: false;
      code: string;
      /** Short, coach-like headline. */
      title: string;
      /** One action, said out loud and shown on screen. */
      fix: string;
      /** What to redo. Most fixes retry the same capture. */
      redo: 'same' | 'sitting';
    };

/** Check 1 + 4: the wall is the reference, and the reading has to be in a sensible range. */
export function checkStanding(s: Snapshot): CheckResult {
  const back = [s[1].pitch, s[4].pitch, s[5].pitch];
  if (Math.min(...back) < LIMITS.wallMin) {
    return {
      ok: false,
      code: 'standing.leaningBack',
      title: "You're leaning back a little",
      fix: 'Let your weight settle into your heels and stand naturally tall. No need to arch.',
      redo: 'same',
    };
  }
  if (s[1].pitch - s[4].pitch > LIMITS.wallLine || s[1].pitch > LIMITS.wallMax) {
    return {
      ok: false,
      code: 'standing.upperBackOff',
      title: 'Your upper back is off the wall',
      fix: 'Draw your shoulder blades back until they touch the wall.',
      redo: 'same',
    };
  }
  if (Math.abs(s[4].pitch - s[5].pitch) > LIMITS.wallLine || s[5].pitch > LIMITS.wallMax) {
    return {
      ok: false,
      code: 'standing.lowerBackOff',
      title: 'Your lower back is away from the wall',
      fix: 'Tuck your hips under slightly so your lower back eases toward the wall.',
      redo: 'same',
    };
  }
  const diff = s[2].roll - s[3].roll;
  if (Math.abs(diff) > LIMITS.shoulderLevel) {
    const higher = diff > 0 ? 'left' : 'right';
    return {
      ok: false,
      code: 'standing.shouldersUneven',
      title: "Your shoulders aren't level",
      fix: `Your ${higher} shoulder is a little higher. Let it drop and relax.`,
      redo: 'same',
    };
  }
  return { ok: true };
}

/** Check 2 + 4: the spine above the hips should match the standing baseline. */
export function checkSitting(s: Snapshot, standing: Snapshot | null): CheckResult {
  const base = standing ? upperRounding(standing) : 2;
  const r = upperRounding(s);
  if (r - base < -LIMITS.sitRoundLess || s[1].pitch < LIMITS.wallMin) {
    return {
      ok: false,
      code: 'sitting.stiff',
      title: 'That looks a bit stiff',
      fix: "You don't need to pull back that hard. Relax your shoulders and just sit tall.",
      redo: 'same',
    };
  }
  if (r - base > LIMITS.sitRoundMore) {
    return {
      ok: false,
      code: 'sitting.rounded',
      title: 'Your upper back is more rounded',
      fix: 'Your upper back is more rounded than when you stood. Try lifting your chest slightly.',
      redo: 'same',
    };
  }
  return { ok: true };
}

/** Check 3 + 4: if "good" and "slouched" are nearly the same, the baseline is suspect. */
export function checkSlouch(slouch: Snapshot, sitting: Snapshot | null): CheckResult {
  const range = slouchRange(slouch, sitting);
  if (range < LIMITS.slouchMinRange) {
    return {
      ok: false,
      code: 'slouch.tooSmall',
      title: 'Your slouch looked like your sitting posture',
      fix: 'That usually means the sitting posture was already a little slouched. Let\'s redo it, sitting a bit taller.',
      redo: 'sitting',
    };
  }
  if (range > LIMITS.slouchMaxRange) {
    return {
      ok: false,
      code: 'slouch.tooBig',
      title: "That's more than a slouch",
      fix: 'Lean only as far as you would at your desk, not all the way forward.',
      redo: 'same',
    };
  }
  return { ok: true };
}

export function slouchRange(slouch: Snapshot, sitting: Snapshot | null): number {
  const upright = sitting ? postureScore(sitting) : 5.2;
  return postureScore(slouch) - upright;
}

export const SENSITIVITY_FRACTION: Record<Sensitivity, number> = { gentle: 0.6, medium: 0.45, strict: 0.3 };
export const DEFAULT_RANGE = 24;

/** Where alerts start, as a posture score. */
export function alertPoint(uprightScore: number, range: number, sensitivity: Sensitivity) {
  return uprightScore + range * SENSITIVITY_FRACTION[sensitivity];
}
