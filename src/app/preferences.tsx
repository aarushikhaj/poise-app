import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Card, Toggle } from '../components/Bits';
import { Button } from '../components/Button';
import { Label, Segmented, StepSlider } from '../components/Controls';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { fmtHour } from '../calibration/alerts';
import type { Sensitivity } from '../calibration/checks';
import { app, updatePrefs, type AlertType } from '../state/app';
import { useStore } from '../state/emitter';
import { hush, say } from '../state/voice';
import { color, radius } from '../theme/tokens';

const DELAYS = [30, 45, 60, 90, 120, 180, 240, 300];
export const fmtDelay = (s: number) => (s < 60 ? `${s} sec` : `${s / 60} min`);
const SENS_HINT: Record<Sensitivity, string> = {
  gentle: 'Only a clear, deep slouch.',
  medium: 'A noticeable slouch. Good for most people.',
  strict: 'Any real drift from upright.',
};

/** Step 10 · Alert preferences (also opened from Home to edit). */
export default function Preferences() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const editing = from === 'home';
  const { prefs } = useStore(app);
  const delayIdx = Math.max(0, DELAYS.indexOf(prefs.delaySec));
  return (
    <Screen
      step={editing ? undefined : 10}
      title={editing ? undefined : 'How should we nudge you?'}
      gap={18}
      footer={
        editing ? (
          <Button label="Done" onPress={() => router.back()} />
        ) : (
          <Button
            label="Finish setup"
            onPress={() => {
              hush();
              app.set((s) => ({ ...s, setupComplete: true, mode: 'full' }));
              say('You’re all set. We’ll nudge you when you slouch.');
              router.replace('/home');
            }}
          />
        )
      }
    >
      {editing && (
        <View style={{ gap: 18 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={6} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.sageMist, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="back" size={20} stroke={color.deepTide} width={2.2} />
          </Pressable>
          <Txt v="h1" accessibilityRole="header">
            Settings
          </Txt>
        </View>
      )}
      <View style={{ gap: 10 }}>
        <Label>Alert type</Label>
        <Segmented<AlertType>
          label="Alert type"
          value={prefs.alertType}
          onChange={(v) => updatePrefs({ alertType: v })}
          options={[
            { value: 'vibration', label: 'Vibration' },
            { value: 'notification', label: 'Notification' },
            { value: 'both', label: 'Both' },
          ]}
        />
      </View>
      <View style={{ gap: 4 }}>
        <Label right={fmtDelay(prefs.delaySec)}>Alert after slouching for</Label>
        <StepSlider label="Alert after slouching for" stops={DELAYS} index={delayIdx} onChange={(i) => updatePrefs({ delaySec: DELAYS[i] })} format={fmtDelay} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt v="small">30 sec</Txt>
          <Txt v="small">5 min</Txt>
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Label>Sensitivity</Label>
        <Segmented<Sensitivity>
          label="Sensitivity"
          value={prefs.sensitivity}
          onChange={(v) => updatePrefs({ sensitivity: v })}
          options={[
            { value: 'gentle', label: 'Gentle' },
            { value: 'medium', label: 'Medium' },
            { value: 'strict', label: 'Strict' },
          ]}
        />
        <Txt v="small">{SENS_HINT[prefs.sensitivity]}</Txt>
      </View>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
        <Icon name="moon" />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="label">Quiet hours</Txt>
          <Txt v="meta" style={{ fontFamily: 'Inter_400Regular' }}>
            {fmtHour(prefs.quietStart)} – {fmtHour(prefs.quietEnd)}
          </Txt>
        </View>
        <Toggle label="Quiet hours" value={prefs.quietHours} onChange={(v) => updatePrefs({ quietHours: v })} />
      </Card>
      {editing ? (
        <View style={{ gap: 10 }}>
          <Label>Your data</Label>
          <Pressable
            testID="open-data"
            accessibilityRole="button"
            accessibilityHint="Day-by-day graphs and a CSV export"
            onPress={() => router.push('/data')}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 14,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: color.sand,
              backgroundColor: hovered ? color.sageMist : color.linen,
            })}
          >
            <Icon name="chart" />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="label">Detailed data</Txt>
              <Txt v="small">Day-by-day graphs, and export as CSV</Txt>
            </View>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="back" size={18} stroke={color.deepTide} />
            </View>
          </Pressable>
        </View>
      ) : (
        <Txt v="small">You can change these any time in Settings.</Txt>
      )}
    </Screen>
  );
}
