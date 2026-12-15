import type { PostureFrame, SensorId, SensorStatus } from './types';

/**
 * All hardware access goes through this interface. The app ships MockSensorService today;
 * a react-native-ble-plx implementation can replace it once the P01 protocol exists.
 */
export interface SensorService {
  getSensors(): SensorStatus[];
  subscribeSensors(listener: (sensors: SensorStatus[]) => void): () => void;

  /** Start listening for sensors in pairing mode. Found sensors appear via subscribeSensors. */
  startPairing(): void;
  stopPairing(): void;

  /** Ask every sensor to re-report wear + orientation. Resolves once fresh status is in. */
  refreshPlacement(): Promise<void>;

  /** Make one sensor vibrate. */
  vibrate(id: SensorId, pattern?: 'tap' | 'alert'): void;
  subscribeVibrations(listener: (id: SensorId, pattern: 'tap' | 'alert') => void): () => void;

  /** Live posture frames (about 10 Hz). */
  getLatestFrame(): PostureFrame | null;
  subscribePosture(listener: (frame: PostureFrame) => void): () => void;
}
