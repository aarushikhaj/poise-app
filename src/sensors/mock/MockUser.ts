import { Store } from '../../state/emitter';
import { SENSOR_IDS, type PostureFrame, type SensorId, type Tilt } from '../types';
import { scenario } from './scenario';

/** What the simulated wearer is doing. Screens set this in the demo to stand in for a real person. */
export type Pose = 'idle' | 'wall' | 'sitting' | 'slouch';

type Angles = Record<SensorId, Tilt>;

const t = (pitch: number, roll = 0): Tilt => ({ pitch, roll });

const POSES: Record<Pose, Angles> = {
  idle: { 1: t(10), 2: t(1), 3: t(-1), 4: t(6), 5: t(8), 6: t(9) },
  wall: { 1: t(2), 2: t(0.5), 3: t(-0.5), 4: t(0), 5: t(-1), 6: t(1) },
  sitting: { 1: t(6), 2: t(0.5), 3: t(0), 4: t(4), 5: t(18), 6: t(5) },
  slouch: { 1: t(31), 2: t(3), 3: t(2), 4: t(19), 5: t(27), 6: t(29) },
};

function targetFor(pose: Pose): Angles {
  const s = scenario.get();
  const a: Angles = JSON.parse(JSON.stringify(POSES[pose]));
  if (pose === 'wall') {
    if (s.standingFault === 'upperBackOff') a[1].pitch = 17;
    if (s.standingFault === 'shouldersUneven') {
      a[2].roll = 7;
      a[3].roll = -2;
    }
    if (s.standingFault === 'leaningBack') {
      a[1].pitch = -15;
      a[4].pitch = -9;
      a[6].pitch = -12;
    }
  }
  if (pose === 'sitting') {
    if (s.sittingFault === 'rounded') a[1].pitch = 18;
    if (s.sittingFault === 'stiff') {
      a[1].pitch = -11;
      a[6].pitch = -9;
    }
  }
  if (pose === 'slouch') {
    if (s.slouchFault === 'tooSmall') {
      a[1].pitch = 11;
      a[6].pitch = 10;
    }
    if (s.slouchFault === 'tooBig') {
      a[1].pitch = 78;
      a[6].pitch = 70;
    }
  }
  return a;
}

const noise = (amp: number) => (Math.random() - 0.5) * 2 * amp;

/**
 * Simulated wearer. Produces posture frames at 10 Hz, eases between poses
 * (which reads as movement), and can be nudged by the debug panel.
 */
export class MockUser {
  pose = new Store<Pose>('idle');
  private current: Angles = JSON.parse(JSON.stringify(POSES.idle));
  private jolt = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(f: PostureFrame) => void>();
  latest: PostureFrame | null = null;

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 100);
  }

  setPose(p: Pose) {
    this.pose.set(p);
  }

  /** A sudden shift, e.g. glancing at the phone mid-capture. */
  moveNow() {
    this.jolt = 9;
  }

  /** The wearer heard the fix and corrected their posture: clear the one-shot fault. */
  followFix(kind: 'standing' | 'sitting' | 'slouch') {
    if (kind === 'standing') scenario.set((s) => ({ ...s, standingFault: 'none' }));
    if (kind === 'sitting') scenario.set((s) => ({ ...s, sittingFault: 'none' }));
    if (kind === 'slouch') scenario.set((s) => ({ ...s, slouchFault: 'none' }));
  }

  subscribe(l: (f: PostureFrame) => void) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  private tick() {
    const target = targetFor(this.pose.get());
    let motion = 0;
    for (const id of SENSOR_IDS) {
      const cur = this.current[id];
      const tgt = target[id];
      const dp = (tgt.pitch - cur.pitch) * 0.22;
      const dr = (tgt.roll - cur.roll) * 0.22;
      cur.pitch += dp;
      cur.roll += dr;
      motion = Math.max(motion, Math.abs(dp) * 10, Math.abs(dr) * 10);
    }
    if (this.jolt > 0) {
      motion = Math.max(motion, 12 + noise(4));
      this.jolt -= 1;
    }
    const shifted = scenario.get().shirtShifted;
    const tilt = {} as Angles;
    for (const id of SENSOR_IDS) {
      const wobble = this.jolt > 0 ? noise(6) : shifted ? noise(4) : noise(0.35);
      // A shirt that has ridden up tilts the upper pods forward: a reading that isn't the body.
      const drift = shifted && (id === 1 || id === 6) ? 9 : 0;
      tilt[id] = { pitch: this.current[id].pitch + wobble + drift, roll: this.current[id].roll + noise(0.3) };
    }
    motion += Math.abs(noise(0.4));
    const signal: PostureFrame['signal'] = shifted
      ? { confidence: 0.3, reason: 'shifted' }
      : motion > 6
        ? { confidence: 0.55, reason: 'moving' }
        : { confidence: 0.95, reason: 'ok' };
    const frame: PostureFrame = { t: Date.now(), tilt, motion, signal };
    this.latest = frame;
    this.listeners.forEach((l) => l(frame));
  }
}
