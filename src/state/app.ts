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

export interface AppState {
  setupComplete: boolean;
  voiceOn: boolean;
  /** 'quick' = recalibration from Home: steps 5 → 7 only. */
  mode: 'full' | 'quick';
  calibration: Calibration;
  prefs: Prefs;
}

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
};

export const app = new Store<AppState>(INITIAL_STATE);
export const hydrated = new Store(false);

const KEY = 'poise.app.v1';

export async function hydrate() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AppState>;
      app.set({ ...INITIAL_STATE, ...saved, mode: 'full', prefs: { ...DEFAULT_PREFS, ...saved.prefs } });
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
