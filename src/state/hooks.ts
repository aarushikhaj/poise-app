import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PostureFrame, SensorId } from '../sensors/types';
import { sensors } from './services';

export function useSensors() {
  return useSyncExternalStore(
    (l) => sensors.subscribeSensors(l),
    () => sensors.getSensors(),
    () => sensors.getSensors(),
  );
}

/** Latest posture frame, re-rendering at most every `everyMs`. */
export function usePostureFrame(everyMs = 250) {
  const [frame, setFrame] = useState<PostureFrame | null>(sensors.getLatestFrame());
  useEffect(() => {
    let last = 0;
    return sensors.subscribePosture((f) => {
      if (f.t - last >= everyMs) {
        last = f.t;
        setFrame(f);
      }
    });
  }, [everyMs]);
  return frame;
}

/** Briefly true for a sensor after it vibrates, to animate it on screen. */
export function useBuzzing(durationMs = 900) {
  const [buzzing, setBuzzing] = useState<SensorId | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () =>
      sensors.subscribeVibrations((id) => {
        setBuzzing(id);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setBuzzing(null), durationMs);
      }),
    [durationMs],
  );
  return buzzing;
}
