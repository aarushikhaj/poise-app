import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Sensitivity, Snapshot } from '../calibration/checks';
import { Store } from './emitter';

export type AlertType = 'vibration' | 'notification' | 'both';

export interface Prefs {
  alertType: AlertType;
  delaySec: number;
  sensitivity: Sensitivity;
  quietHours: boolean;
  quietStart: number; // hour, 24h
  quietEnd: number;
}

export interface Calibration {
  standing: Snapshot | null;
  sitting: Snapshot | null;
  slouch: Snapshot | null;
  at: number | null;
}

/** How the wearer said their back felt that day. Shown next to the shirt's data, never scored. */
export type Feel = 'easy' | 'okay' | 'stiff' | 'sore';

export interface NudgeLog {
  t: number;
  /** The wearer's reply, if any. 'notMe' = the shirt misread; 'feltFine' = right reading, but fine as it was. */
  reply?: 'feltFine' | 'notMe';
}

export interface Journal {
  nudges: NudgeLog[];
  /** Keyed by local date, YYYY-MM-DD. */
  feelings: Record<string, Feel>;
  /** After "Felt fine", no nudges until this time. */
  easeUntil: number | null;
}

export interface AppState {
  setupComplete: boolean;
  voiceOn: boolean;
  /** 'quick' = recalibration from Home: steps 5 → 7 only. */
  mode: 'full' | 'quick';
  calibration: Calibration;
  prefs: Prefs;
  journal: Journal;
}

export const EMPTY_JOURNAL: Journal = { nudges: [], feelings: {}, easeUntil: null };

export const DEFAULT_PREFS: Prefs = {
  alertType: 'vibration',
  delaySec: 60,
  sensitivity: 'medium',
  quietHours: true,
  quietStart: 22,
  quietEnd: 7,
};

export const INITIAL_STATE: AppState = {
  setupComplete: false,
  voiceOn: true,
  mode: 'full',
  calibration: { standing: null, sitting: null, slouch: null, at: null },
  prefs: DEFAULT_PREFS,
  journal: EMPTY_JOURNAL,
};

export const app = new Store<AppState>(INITIAL_STATE);
export const hydrated = new Store(false);

const KEY = 'poise.app.v1';

/**
 * A link ending in ?setup (the demo's QR code) always opens on the Welcome screen, even on a phone
 * that went through setup before. Moving on to pairing drops the flag from the address, so a
 * reload mid-setup keeps progress.
 */
function startFreshFromLink() {
  if (typeof window === 'undefined' || !window.location) return false;
  return new URLSearchParams(window.location.search).has('setup');
}

export async function hydrate() {
  try {
    const raw = startFreshFromLink() ? null : await AsyncStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AppState>;
      app.set({ ...INITIAL_STATE, ...saved, mode: 'full', prefs: { ...DEFAULT_PREFS, ...saved.prefs }, journal: { ...EMPTY_JOURNAL, ...saved.journal } });
    }
  } catch {
    // Storage can be missing (private mode, sandboxed frames). The app works without it.
  }
  hydrated.set(true);
  app.subscribe(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(app.get())).catch(() => {});
  });
}

export function resetApp() {
  app.set(INITIAL_STATE);
}

export const updatePrefs = (p: Partial<Prefs>) => app.set((s) => ({ ...s, prefs: { ...s.prefs, ...p } }));
export const updateCalibration = (c: Partial<Calibration>) =>
  app.set((s) => ({ ...s, calibration: { ...s.calibration, ...c, at: Date.now() } }));

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(d: Date = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const updateJournal = (f: (j: Journal) => Journal) => app.set((s) => ({ ...s, journal: f(s.journal) }));

export const logNudge = (t: number) => updateJournal((j) => ({ ...j, nudges: [...j.nudges.slice(-199), { t }] }));

/** Reply to the most recent nudge. "Felt fine" also eases off for a while. */
export function replyToNudge(reply: 'feltFine' | 'notMe', easeMs: number) {
  updateJournal((j) => {
    const nudges = j.nudges.slice();
    const last = nudges[nudges.length - 1];
    if (last) nudges[nudges.length - 1] = { ...last, reply };
    return { ...j, nudges, easeUntil: reply === 'feltFine' ? Date.now() + easeMs : j.easeUntil };
  });
}

export const setFeeling = (feel: Feel, key = dateKey()) => updateJournal((j) => ({ ...j, feelings: { ...j.feelings, [key]: feel } }));
export const clearJournal = () => updateJournal(() => EMPTY_JOURNAL);
