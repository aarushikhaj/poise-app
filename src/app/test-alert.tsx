import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { InfoNote, VoiceCaption } from '../components/Bits';
import { Button } from '../components/Button';
import { StatusLine } from '../components/FarView';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { BuzzRings } from '../illustrations/Scenes';
import { alertModel } from '../calibration/alerts';
import { postureScore } from '../calibration/checks';
import { speakMs } from '../calibration/useCapture';
import { app } from '../state/app';
import { mock, sensors } from '../state/services';
import { hush, say } from '../state/voice';

type Phase = 'intro' | 'waiting' | 'buzzed' | 'retry';

/** Step 9 · Test the alert: slouch, sensor 1 buzzes, did you feel it? */
export default function TestAlert() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [tries, setTries] = useState(0);
  const run = useRef(0);

  const start = async (first: boolean) => {
    const id = ++run.current;
    const alive = () => run.current === id;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    setPhase('intro');
    mock.user.setPose('sitting');
    const line = first ? 'Let’s test it. Slouch now. You should feel a buzz on your upper back.' : 'Sit tall for a moment. Now slouch again.';
    say(line);
    await wait(speakMs(line) - 600);
    if (!alive()) return;
    setPhase('waiting');
    mock.user.setPose('slouch'); // demo: the wearer slouches
    const { point } = alertModel(app.get());
    let over = 0;
    while (alive()) {
      await wait(100);
      const f = sensors.getLatestFrame();
      over = f && postureScore(f.tilt) > point ? over + 100 : 0;
      if (over >= 600) break;
    }
    if (!alive()) return;
    sensors.vibrate(1, 'alert');
    setPhase('buzzed');
    say('Buzz! Did you feel it?');
  };

  useEffect(() => {
    start(true);
    return () => {
      run.current++;
    };
  }, []);

  return (
    <Screen
      step={9}
      far
      title="Let's test it"
      lead="Slouch now. You should feel a buzz on your upper back."
      gap={16}
      onBack={() => {
        run.current++;
        hush();
        router.back();
      }}
      footer={
        phase === 'buzzed' ? (
          <>
            <Button
              label="Yes, I felt it"
              onPress={() => {
                hush();
                mock.user.setPose('sitting');
                say('Great. Last step: choose how we nudge you.');
                router.push('/preferences');
              }}
            />
            <Button
              kind="secondary"
              label="No, try again"
              onPress={() => {
                setTries((t) => t + 1);
                setPhase('retry');
                const tip = 'No problem. Pull the shirt snug so the upper back sensor sits flat against you.';
                say(tip);
                setTimeout(() => start(false), speakMs(tip));
              }}
            />
          </>
        ) : undefined
      }
    >
      <View style={{ paddingVertical: 6 }}>
        <BuzzRings active={phase === 'buzzed'} size={220} />
      </View>
      {phase === 'buzzed' ? (
        <View style={{ gap: 8, alignItems: 'center' }}>
          <Txt v="meta">Sensor 1 · upper back vibrated</Txt>
          <StatusLine text="Did you feel it?" />
        </View>
      ) : (
        <StatusLine text={phase === 'waiting' ? 'Waiting for your slouch…' : phase === 'retry' ? 'Let’s try that again' : 'Get ready to slouch'} />
      )}
      {phase === 'retry' && <InfoNote tone="strong">Pull the shirt snug so the upper back sensor sits flat against you.</InfoNote>}
      {tries >= 2 && phase === 'buzzed' && <InfoNote>Still faint? You can switch alerts to phone notifications on the next screen.</InfoNote>}
      <VoiceCaption />
    </Screen>
  );
}
