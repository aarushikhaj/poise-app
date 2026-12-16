export type SensorId = 1 | 2 | 3 | 4 | 5 | 6;
export const SENSOR_IDS: SensorId[] = [1, 2, 3, 4, 5, 6];

export const SENSOR_INFO: Record<SensorId, { name: string; short: string; side: 'back' | 'front' }> = {
  1: { name: 'Upper back', short: 'upper back', side: 'back' },
  2: { name: 'Left shoulder', short: 'left shoulder', side: 'back' },
  3: { name: 'Right shoulder', short: 'right shoulder', side: 'back' },
  4: { name: 'Mid back', short: 'mid back', side: 'back' },
  5: { name: 'Lower back', short: 'lower back', side: 'back' },
  6: { name: 'Chest', short: 'chest', side: 'front' },
};

export const LOW_BATTERY = 20;

export interface SensorStatus {
  id: SensorId;
  /** Paired and talking to the phone. */
  connected: boolean;
  /** 0–100. */
  battery: number;
  /** Skin/body contact detected. */
  worn: boolean;
  /** Pod is the right way up in its pocket. */
  orientation: 'up' | 'upsideDown';
}

/** Tilt of one sensor in degrees. pitch > 0 leans forward (rounding); roll > 0 raises that side. */
export interface Tilt {
  pitch: number;
  roll: number;
}

export interface PostureFrame {
  t: number;
  tilt: Record<SensorId, Tilt>;
  /** Movement magnitude (deg/s-ish). Near 0 when still. */
  motion: number;
  /**
   * How much the shirt trusts this frame. The posture model is only a reading of the body,
   * so the app shows this instead of a confident guess when it is low.
   */
  signal: { confidence: number; reason: 'ok' | 'moving' | 'shifted' };
}
