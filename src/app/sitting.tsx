import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { InfoNote, VoiceCaption } from '../components/Bits';
import { CaptureFooter } from '../components/CaptureFooter';
import { Checklist, CountdownRing, StatusLine } from '../components/FarView';
import { Screen } from '../components/Screen';
import { checkSitting } from '../calibration/checks';
import { useCapture } from '../calibration/useCapture';
import { app, updateCalibration } from '../state/app';
import { useStore } from '../state/emitter';
import { hush, say } from '../state/voice';

const ITEMS = ['Feet flat', 'Hips back', 'Shoulders relaxed', 'Eyes level'];

/** Step 7 · Sitting capture (hands-free). Checked against the standing baseline. */
export default function Sitting() {
  const { mode } = useStore(app);
  const quick = mode === 'quick';
  const cap = useCapture({
    kind: 'sitting',
    pose: 'sitting',
    intro: 'Now sit at your desk the way you’d like to sit. Check these.',
    items: ITEMS,
    check: (s) => checkSitting(s, app.get().calibration.standing),
    onCaptured: (s) => updateCalibration({ sitting: s }),
    successLine: quick ? 'Got it. You’re recalibrated.' : 'Got it. Nice work. This is the posture we’ll compare you to while you sit.',
  });
  const next = useCallback(() => {
    hush();
    if (app.get().mode === 'quick') {
      app.set((s) => ({ ...s, mode: 'full', setupComplete: true }));
      router.replace({ pathname: '/home', params: { recalibrated: '1' } });
    } else {
      say('Last capture. Stay seated.');
      router.push('/slouch');
    }
  }, []);
  const status =
    cap.ui.kind === 'count' ? 'Hold still…' : cap.ui.kind === 'done' ? 'Captured' : cap.ui.kind === 'moved' ? 'Starting the count again' : cap.ui.kind === 'failed' ? cap.failure?.title ?? '' : cap.ui.kind === 'checking' ? 'Comparing with standing' : cap.ui.kind === 'settle' && cap.ui.listening ? 'Listen in' : 'Get settled, then hold still';
  return (
    <Screen
      step={7}
      far
      title="Sit at your desk the way you'd like to"
      gap={16}
      onBack={() => {
        cap.cancel();
        hush();
        router.back();
      }}
      footer={cap.ui.kind !== 'done' ? undefined : <CaptureFooter done onNext={next} onRedo={cap.redo} nextLabel={quick ? 'Done' : 'Next'} />}
    >
      <Checklist items={ITEMS} active={cap.activeItem} done={cap.ui.kind === 'done'} />
      <View style={{ gap: 12, paddingTop: 4 }}>
        <CountdownRing ui={cap.ui} size={210} />
        <StatusLine text={status} />
      </View>
      {cap.failure && cap.ui.kind === 'failed' && <InfoNote tone="strong">{cap.failure.fix}</InfoNote>}
      {cap.ui.kind !== 'failed' && <VoiceCaption />}
    </Screen>
  );
}
