import type { SensorService } from '../SensorService';
import { SENSOR_IDS, type PostureFrame, type SensorId, type SensorStatus } from '../types';
import { MockUser } from './MockUser';
import { scenario, type DemoScenario } from './scenario';

const FIND_AT: Record<SensorId, number> = { 1: 700, 2: 1300, 3: 1900, 4: 2500, 5: 4300, 6: 5600 };
const WEAR_AT: Record<SensorId, number> = { 6: 800, 1: 1400, 2: 1900, 3: 2400, 4: 3000, 5: 3500 };
const LATE_WEAR = 6500;
const BATTERY: Record<SensorId, number> = { 1: 90, 2: 75, 3: 62, 4: 80, 5: 70, 6: 85 };

/**
 * Simulates the six P01 pods: pairing over a few seconds, a low battery, a pod that's
 * late onto the body, a pod that's upside down, live posture and vibration.
 * The DemoScenario store (debug panel) decides which of those happen.
 */
export class MockSensorService implements SensorService {
  readonly user = new MockUser();
  private sensors: SensorStatus[] = SENSOR_IDS.map((id) => ({
    id,
    connected: false,
    battery: BATTERY[id],
    worn: false,
    orientation: 'up',
  }));
  private listeners = new Set<(s: SensorStatus[]) => void>();
  private vibrationListeners = new Set<(id: SensorId, p: 'tap' | 'alert') => void>();
  private timers: ReturnType<typeof setTimeout>[] = [];
  private wearing = false;

  constructor() {
    this.user.start();
    this.applyScenario(scenario.get());
    scenario.subscribe(() => this.applyScenario(scenario.get()));
  }

  // ---- status ----
  getSensors() {
    return this.sensors;
  }
  subscribeSensors(l: (s: SensorStatus[]) => void) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }
  private update(id: SensorId, patch: Partial<SensorStatus>) {
    this.sensors = this.sensors.map((s) => (s.id === id ? { ...s, ...patch } : s));
    this.listeners.forEach((l) => l(this.sensors));
  }

  /** Battery and orientation follow the scenario live, so debug toggles show up at once. */
  private applyScenario(sc: DemoScenario) {
    for (const id of SENSOR_IDS) {
      const battery = sc.lowBattery === id ? 15 : BATTERY[id];
      const orientation = sc.upsideDown.includes(id) ? 'upsideDown' : 'up';
      const s = this.sensors.find((x) => x.id === id)!;
      const patch: Partial<SensorStatus> = {};
      if (s.battery !== battery) patch.battery = battery;
      if (s.orientation !== orientation) patch.orientation = orientation;
      if (sc.neverFound === id && s.connected) patch.connected = false;
      if (sc.neverOnBody === id && s.worn) patch.worn = false;
      if (sc.neverOnBody !== id && this.wearing && s.connected && !s.worn) patch.worn = true;
      if (Object.keys(patch).length) this.update(id, patch);
    }
  }

  private later(ms: number, fn: () => void) {
    this.timers.push(setTimeout(fn, ms));
  }
  private clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  // ---- pairing ----
  startPairing() {
    this.clearTimers();
    for (const id of SENSOR_IDS) {
      if (this.sensors.find((s) => s.id === id)!.connected) continue;
      this.later(FIND_AT[id], () => {
        if (scenario.get().neverFound === id) return;
        this.update(id, { connected: true });
      });
    }
  }
  stopPairing() {
    this.clearTimers();
  }

  // ---- shirt ----
  /** Demo only: the wearer puts the shirt on, so pods report body contact one by one. */
  putOnShirt() {
    this.wearing = true;
    for (const id of SENSOR_IDS) {
      if (this.sensors.find((s) => s.id === id)!.worn) continue;
      const at = scenario.get().lateOnBody === id ? LATE_WEAR : WEAR_AT[id];
      this.later(at, () => {
        const sc = scenario.get();
        const s = this.sensors.find((x) => x.id === id)!;
        if (sc.neverOnBody === id || !s.connected) return;
        this.update(id, { worn: true });
      });
    }
  }

  /** Demo only: the wearer followed the troubleshooting steps for a missing pod. */
  followTroubleshooting() {
    const sc = scenario.get();
    if (sc.neverFound) scenario.set({ ...sc, neverFound: null });
    this.startPairing();
  }

  /** Demo only: the wearer re-seated pods that were reported as not on the body. */
  reseatPods() {
    const sc = scenario.get();
    if (sc.neverOnBody) scenario.set({ ...sc, neverOnBody: null });
  }

  /** Demo only: skip straight to "paired, worn, placed" (quick recalibration, Home, step jumps). */
  ensureReady() {
    this.clearTimers();
    this.wearing = true;
    const sc = scenario.get();
    scenario.set({ ...sc, neverFound: null, neverOnBody: null, upsideDown: [] });
    for (const id of SENSOR_IDS) this.update(id, { connected: true, worn: true });
  }

  /** Demo only: all pods paired but the shirt isn't on yet (jumping to step 3). */
  connectAll() {
    this.clearTimers();
    this.wearing = false;
    for (const id of SENSOR_IDS) this.update(id, { connected: true, worn: false });
  }

  /** Demo only: reset to a fresh, unpaired kit. */
  reset() {
    this.clearTimers();
    this.wearing = false;
    for (const id of SENSOR_IDS) this.update(id, { connected: false, worn: false });
    this.user.setPose('idle');
  }

  async refreshPlacement() {
    await new Promise((r) => setTimeout(r, 1100));
    this.applyScenario(scenario.get());
  }

  // ---- vibration ----
  vibrate(id: SensorId, pattern: 'tap' | 'alert' = 'tap') {
    this.vibrationListeners.forEach((l) => l(id, pattern));
  }
  subscribeVibrations(l: (id: SensorId, p: 'tap' | 'alert') => void) {
    this.vibrationListeners.add(l);
    return () => {
      this.vibrationListeners.delete(l);
    };
  }

  // ---- posture ----
  getLatestFrame(): PostureFrame | null {
    return this.user.latest;
  }
  subscribePosture(l: (f: PostureFrame) => void) {
    return this.user.subscribe(l);
  }
}
