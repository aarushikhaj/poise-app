import { router } from 'expo-router';
import { View } from 'react-native';
import { NumberNode, Toggle } from '../components/Bits';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { GetReadyScene } from '../illustrations/Scenes';
import { app } from '../state/app';
import { useStore } from '../state/emitter';
import { mock } from '../state/services';
import { color, radius } from '../theme/tokens';

/** Step 5 · Get ready (voice guidance) */
export default function Ready() {
  const { voiceOn, mode } = useStore(app);
  return (
    <Screen
      step={5}
      title={mode === 'quick' ? 'Quick recalibration' : 'Get ready to calibrate'}
      lead={
        mode === 'quick'
          ? 'About 30 seconds: stand at the wall, then sit at your desk. We’ll guide you by voice.'
          : "Looking down at your phone tips your head forward, so from here we'll guide you by voice."
      }
      onBack={mode === 'quick' ? () => (router.canGoBack() ? router.back() : router.replace('/home')) : undefined}
      footer={
        <Button
          label="I'm ready"
          onPress={() => {
            mock.ensureReady();
            router.push('/standing');
          }}
        />
      }
    >
      <View style={{ backgroundColor: color.poiseBlue, borderRadius: radius.panel, height: 190, alignItems: 'center', justifyContent: 'center' }}>
        <GetReadyScene />
      </View>
      <View style={{ gap: 12 }}>
        {['Prop your phone at eye level, about 6 ft away', 'Turn your sound up', 'Stand next to a clear wall'].map((t, i) => (
          <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <NumberNode n={i + 1} size={28} tone="steady" />
            <Txt v="body" style={{ flex: 1 }}>
              {t}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ backgroundColor: color.mist, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="speaker" />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="label">Voice guidance</Txt>
          <Txt v="meta" style={{ fontFamily: 'Inter_400Regular' }}>
            Spoken cues and countdowns
          </Txt>
        </View>
        <Toggle label="Voice guidance" value={voiceOn} onChange={(v) => app.set((s) => ({ ...s, voiceOn: v }))} />
      </View>
    </Screen>
  );
}
