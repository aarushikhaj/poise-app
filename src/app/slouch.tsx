import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { InfoNote, VoiceCaption } from '../components/Bits';
import { Button } from '../components/Button';
import { CaptureFooter } from '../components/CaptureFooter';
import { Label } from '../components/Controls';
import { CountdownRing, RangeBar, StatusLine } from '../components/FarView';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { SeatedScene } from '../illustrations/Scenes';
import { checkSlouch, SENSITIVITY_FRACTION, slouchRange } from '../calibration/checks';
import { useCapture } from '../calibration/useCapture';
import { app, updateCalibration } from '../state/app';
import { useStore } from '../state/emitter';
import { mock } from '../state/services';
import { hush } from '../state/voice';
import { color, radius } from '../theme/tokens';

const SENS_LABEL = { gentle: 'Gentle', medium: 'Medium', strict: 'Strict' } as const;

/** Step 8 · Slouch capture (required). It doubles as a check on the sitting baseline. */
export default function Slouch() {
  const { prefs } = useStore(app);
  const cap = useCapture({
    kind: 'slouch',
    pose: 'slouch',
    intro: 'Now slouch on purpose, the way you do when you’re tired. This shows us your full range.',
    items: [],
    check: (s) => checkSlouch(s, app.get().calibration.sitting),
    onCaptured: (s) => updateCalibration({ slouch: s }),
    successLine: 'Got it. Now we know your range. Sit tall again.',
  });
  const next = useCallback(() => {
    hush();
    router.push('/test-alert');
  }, []);
  const ring = ['count', 'moved', 'checking', 'failed'].includes(cap.ui.kind);
  const range = cap.captured ? slouchRange(cap.captured, app.get().calibration.sitting) : null;
  const baselineSuspect = cap.ui.kind === 'failed' && cap.failure?.redo === 'sitting';
  const status =
    cap.ui.kind === 'count' ? 'Hold the slouch…' : cap.ui.kind === 'done' ? 'Range captured' : cap.ui.kind === 'moved' ? 'Starting the count again' : cap.ui.kind === 'failed' ? cap.failure?.title ?? '' : cap.ui.kind === 'checking' ? 'Measuring your range' : cap.ui.kind === 'settle' && cap.ui.listening ? 'Listen in' : 'Slouch, then hold it';
  return (
    <Screen
      step={8}
      far
      title="Now slouch on purpose"
      lead="This shows us your full range, so alerts fire at the right point."
      gap={16}
      onBack={() => {
        cap.cancel();
        hush();
        router.back();
      }}
      footer={
        baselineSuspect ? (
          <>
            <Button
              label="Redo sitting posture"
              onPress={() => {
                hush();
                mock.user.followFix('slouch');
                router.push({ pathname: '/sitting', params: { redo: String(Date.now()) } });
              }}
            />
            <Button
              kind="text"
              label="Slouch again instead"
              onPress={() => {
                mock.user.followFix('slouch');
                cap.redo();
              }}
            />
          </>
        ) : cap.ui.kind !== 'done' ? undefined : (
          <CaptureFooter done onNext={next} onRedo={cap.redo} seconds={6} />
        )
      }
    >
      <View style={{ backgroundColor: color.poiseBlue, borderRadius: radius.panel, height: 210, alignItems: 'center', justifyContent: 'center' }}>
        {ring ? <CountdownRing ui={cap.ui} size={186} /> : <SeatedScene pose="slouch" width={300} height={170} />}
      </View>
      <StatusLine text={status} />
      {cap.failure && cap.ui.kind === 'failed' && <InfoNote tone="strong">{cap.failure.fix}</InfoNote>}
      {cap.ui.kind === 'done' && range != null && (
        <View style={{ gap: 6 }}>
          <Label right={`${Math.round(range)}°`}>Your range</Label>
          <RangeBar alertFrac={SENSITIVITY_FRACTION[prefs.sensitivity]} rangeDeg={range} />
          <Txt v="small">
            Alerts start {Math.round(SENSITIVITY_FRACTION[prefs.sensitivity] * 100)}% of the way to your slouch ({SENS_LABEL[prefs.sensitivity]}). You can change this in step 10.
          </Txt>
        </View>
      )}
      {cap.ui.kind !== 'done' && cap.ui.kind !== 'failed' && <VoiceCaption />}
    </Screen>
  );
}
