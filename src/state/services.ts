import { MockSensorService } from '../sensors/mock/MockSensorService';
import type { SensorService } from '../sensors/SensorService';

/** The one sensor service. Swap MockSensorService for a BLE implementation when hardware is ready. */
export const mock = new MockSensorService();
export const sensors: SensorService = mock;
