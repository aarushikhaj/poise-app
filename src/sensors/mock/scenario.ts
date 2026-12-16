import { Store } from '../../state/emitter';
import type { SensorId } from '../types';

export type StandingFault = 'none' | 'upperBackOff' | 'shouldersUneven' | 'leaningBack';
export type SittingFault = 'none' | 'rounded' | 'stiff';
export type SlouchFault = 'none' | 'tooSmall' | 'tooBig';

/** Everything the demo debug panel can change about the simulated hardware and wearer. */
export interface DemoScenario {
  neverFound: SensorId | null;
  lowBattery: SensorId | null;
  lateOnBody: SensorId | null;
  neverOnBody: SensorId | null;
  upsideDown: SensorId[];
  standingFault: StandingFault;
  sittingFault: SittingFault;
  slouchFault: SlouchFault;
  /** Shrink the alert delay 10× on Home so the demo doesn't take a minute. */
  fastAlerts: boolean;
  ignoreQuietHours: boolean;
  /** Home: the shirt has ridden up, so readings are unreliable. */
  shirtShifted: boolean;
}

/** The story the designed screens tell: sensor 3 low, 5 late on the body, 4 upside down. */
export const DEFAULT_SCENARIO: DemoScenario = {
  neverFound: null,
  lowBattery: 3,
  lateOnBody: 5,
  neverOnBody: null,
  upsideDown: [4],
  standingFault: 'none',
  sittingFault: 'none',
  slouchFault: 'none',
  fastAlerts: true,
  ignoreQuietHours: true,
  shirtShifted: false,
};

export const scenario = new Store<DemoScenario>({ ...DEFAULT_SCENARIO });
