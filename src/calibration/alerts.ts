import { DEFAULT_RANGE, alertPoint, postureScore, slouchRange } from './checks';
import type { AppState } from '../state/app';

/** Upright score, range and alert point from the saved calibration (or sensible defaults). */
export function alertModel(state: AppState) {
  const { sitting, slouch } = state.calibration;
  const upright = sitting ? postureScore(sitting) : 5.2;
  const range = slouch ? Math.max(10, slouchRange(slouch, sitting)) : DEFAULT_RANGE;
  return { upright, range, point: alertPoint(upright, range, state.prefs.sensitivity) };
}

export function inQuietHours(now: Date, start: number, end: number) {
  const h = now.getHours();
  return start > end ? h >= start || h < end : h >= start && h < end;
}

export const fmtHour = (h: number) => `${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}`;
