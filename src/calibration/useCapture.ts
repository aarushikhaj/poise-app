import { useCallback, useEffect, useRef, useState } from 'react';
import type { CaptureUi } from '../components/FarView';
import type { Pose } from '../sensors/mock/MockUser';
import type { PostureFrame } from '../sensors/types';
import { mock, sensors } from '../state/services';
import { say } from '../state/voice';
import { averageFrames, type CheckResult, type Snapshot } from './checks';

const STILL = 3; // motion below this counts as still
const MOVED = 5; // motion above this during the count restarts it
const NUMBERS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five'];

/** Rough time to finish speaking a line, so steps don't talk over themselves. */
export const speakMs = (text: string) => 500 + text.length * 62;

export type CaptureKind = 'standing' | 'sitting' | 'slouch';

export interface CaptureOptions {
  kind: CaptureKind;
  /** What the simulated wearer does in this step. */
  pose: Pose;
  intro: string;
  items: string[];
  seconds?: number;
  check: (s: Snapshot) => CheckResult;
  onCaptured: (s: Snapshot) => void;
  successLine: string;
  /** Wait for a tap before starting (slouch step asks the user to start). */
  manualStart?: boolean;
}

/**
 * Hands-free capture: read the checklist aloud, wait for stillness, count down,
 * restart if the wearer moves, then run the calibration check.
 */
export function useCapture(o: CaptureOptions) {
  const [ui, setUi] = useState<CaptureUi>({ kind: 'settle', listening: true });
  const [active, setActive] = useState(-1);
  const [failure, setFailure] = useState<Extract<CheckResult, { ok: false }> | null>(null);
  const [captured, setCaptured] = useState<Snapshot | null>(null);
  const [restarts, setRestarts] = useState(0);
  const run = useRef(0);
  const opts = useRef(o);
  opts.current = o;

  const start = useCallback(async (withIntro: boolean) => {
    const id = ++run.current;
    const alive = () => run.current === id;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const { kind, pose, intro, items, seconds = 3, check, onCaptured, successLine } = opts.current;
    setFailure(null);
    setCaptured(null);

    if (withIntro) {
      setActive(-1);
      mock.user.setPose('idle');
      setUi({ kind: 'settle', listening: true });
      say(intro);
      await wait(speakMs(intro));
      for (let i = 0; i < items.length; i++) {
        if (!alive()) return;
        setActive(i);
        say(items[i] + '.');
        await wait(speakMs(items[i]) + 250);
      }
      if (!alive()) return;
      setActive(items.length);
    }
    // In the demo, the simulated wearer now gets into position (this reads as movement).
    mock.user.setPose(pose);

    // eslint-disable-next-line no-constant-condition
    while (true) {
      if (!alive()) return;
      setUi({ kind: 'settle', listening: false });
      // Wait for stillness.
      let stillFor = 0;
      while (stillFor < 800) {
        await wait(100);
        if (!alive()) return;
        const f = sensors.getLatestFrame();
        stillFor = f && f.motion < STILL ? stillFor + 100 : 0;
      }
      // Count down, collecting frames; restart if they move.
      const frames: PostureFrame[] = [];
      let moved = false;
      const unsub = sensors.subscribePosture((f) => {
        frames.push(f);
        if (f.motion > MOVED) moved = true;
      });
      for (let s = seconds; s > 0 && !moved; s--) {
        if (!alive()) return unsub();
        setUi({ kind: 'count', secondsLeft: s, progress: (seconds - s) / seconds });
        say(s === seconds ? `Hold still. ${NUMBERS[s] ?? s}` : NUMBERS[s] ?? String(s));
        for (let t = 0; t < 10 && !moved; t++) {
          await wait(100);
          if (!alive()) return unsub();
          setUi({ kind: 'count', secondsLeft: s, progress: (seconds - s + (t + 1) / 10) / seconds });
        }
      }
      unsub();
      if (!alive()) return;
      if (moved) {
        setRestarts((n) => n + 1);
        setUi({ kind: 'moved' });
        const line = 'You moved, so let’s start the count again.';
        say(line);
        await wait(speakMs(line));
        continue;
      }
      setUi({ kind: 'checking' });
      await wait(600);
      if (!alive()) return;
      const snap = averageFrames(frames.slice(-20));
      const result = check(snap);
      if (result.ok) {
        setCaptured(snap);
        setUi({ kind: 'done' });
        say(successLine);
        onCaptured(snap);
        return;
      }
      setFailure(result);
      setUi({ kind: 'failed' });
      const line = `${result.title}. ${result.fix}`;
      say(line);
      if (result.redo !== 'same') return; // the screen decides (e.g. redo sitting)
      await wait(speakMs(line) + 600);
      if (!alive()) return;
      // Demo: the wearer follows the fix.
      mock.user.followFix(kind);
      say('Let’s try again.');
      await wait(1400);
    }
  }, []);

  useEffect(() => {
    if (!opts.current.manualStart) start(true);
    return () => {
      run.current++;
    };
  }, [start]);

  return {
    ui,
    activeItem: active,
    failure,
    captured,
    restarts,
    /** Redo from the stillness check, skipping the checklist. */
    redo: () => start(false),
    /** Start from the top (manual-start screens). */
    begin: () => start(true),
    cancel: () => {
      run.current++;
    },
  };
}
