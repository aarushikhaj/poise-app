import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { InfoNote, VoiceCaption } from '../components/Bits';
import { CaptureFooter } from '../components/CaptureFooter';
import { Checklist, CountdownRing, StatusLine } from '../components/FarView';
import { Screen } from '../components/Screen';
import { checkStanding } from '../calibration/checks';
import { useCapture } from '../calibration/useCapture';
import { updateCalibration } from '../state/app';
import { hush } from '../state/voice';

const STANDING_ITEMS = ['Heels', 'Hips', 'Shoulders', 'Back of head'];

/** Step 6 · Standing capture (hands-free) */
export default function Standing() {
  const cap = useCapture({
    kind: 'standing',
    pose: 'wall',
    intro: 'Stand tall with your back against the wall. Check that these touch it.',
    items: STANDING_ITEMS,
    check: checkStanding,
    onCaptured: (s) => updateCalibration({ standing: s }),
    successLine: 'Got it. That’s your standing baseline. Next, take a seat at your desk.',
  });
  const next = useCallback(() => {
    hush();
    router.push('/sitting');
  }, []);
  const status =
    cap.ui.kind === 'count' ? 'Hold still…' : cap.ui.kind === 'done' ? 'Captured' : cap.ui.kind === 'moved' ? 'Starting the count again' : cap.ui.kind === 'failed' ? cap.failure?.title ?? '' : cap.ui.kind === 'checking' ? 'Checking your posture' : cap.ui.kind === 'settle' && cap.ui.listening ? 'Listen in' : 'Get into position';
  return (
    <Screen
      step={6}
      far
      title="Stand tall against the wall"
      gap={16}
      onBack={() => {
        cap.cancel();
        hush();
        router.back();
      }}
      footer={cap.ui.kind !== 'done' ? undefined : <CaptureFooter done onNext={next} onRedo={cap.redo} />}
    >
      <Checklist items={STANDING_ITEMS} active={cap.activeItem} done={cap.ui.kind === 'done'} />
      <View style={{ gap: 12, paddingTop: 4 }}>
        <CountdownRing ui={cap.ui} size={220} />
        <StatusLine text={status} />
      </View>
      {cap.failure && cap.ui.kind === 'failed' && <InfoNote tone="strong">{cap.failure.fix}</InfoNote>}
      {cap.ui.kind !== 'failed' && <VoiceCaption />}
    </Screen>
  );
}
