import type { PostureFrame, SensorStatus } from '../sensors/types';
import { SENSOR_INFO } from '../sensors/types';

export type ReadingLevel = 'good' | 'settling' | 'unsure';

export interface ReadingQuality {
  level: ReadingLevel;
  /** Short label for a pill. */
  label: string;
  /** One sentence: why, and what to do about it. Empty when the reading is good. */
  detail: string;
}

/**
 * How far the app should trust the current posture reading. Poise only nudges, and only draws
 * the live marker, when this is 'good'. Anything else is said plainly instead of guessed at.
 */
export function readingQuality(frame: PostureFrame | null, sensors: SensorStatus[]): ReadingQuality {
  const off = sensors.find((s) => !s.connected);
  if (off) return { level: 'unsure', label: 'Not sure', detail: `Sensor ${off.id} (${SENSOR_INFO[off.id].short}) isn't connected.` };
  const loose = sensors.find((s) => !s.worn);
  if (loose) return { level: 'unsure', label: 'Not sure', detail: `Sensor ${loose.id} (${SENSOR_INFO[loose.id].short}) isn't touching your body.` };
  if (!frame) return { level: 'unsure', label: 'Not sure', detail: 'Waiting for the shirt.' };
  if (frame.signal.reason === 'shifted')
    return { level: 'unsure', label: 'Not sure', detail: 'The shirt seems to have ridden up. Tug it down at the back and it will settle.' };
  if (frame.signal.reason === 'moving') return { level: 'settling', label: 'Settling', detail: "You're moving. The reading settles when you're still." };
  return { level: 'good', label: 'Reading clearly', detail: '' };
}
