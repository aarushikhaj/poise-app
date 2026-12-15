import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tile } from '../components/Bits';
import { Button } from '../components/Button';
import { Lockup } from '../components/Logo';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { WelcomeShirt } from '../illustrations/Scenes';
import { app } from '../state/app';
import { useStore } from '../state/emitter';
import { mock } from '../state/services';
import { color, radius } from '../theme/tokens';

/** Step 1 · Welcome */
export default function Welcome() {
  const { setupComplete } = useStore(app);
  const insets = useSafeAreaInsets();
  if (setupComplete) return <Redirect href="/home" />;
  return (
    <Screen bare gap={0}>
      <View
        style={{
          backgroundColor: color.poiseBlue,
          borderBottomLeftRadius: radius.hero,
          borderBottomRightRadius: radius.hero,
          paddingTop: Math.max(60, insets.top + 20),
          paddingBottom: 28,
          paddingHorizontal: 24,
          alignItems: 'center',
          gap: 18,
        }}
      >
        <Lockup />
        <WelcomeShirt />
      </View>
      <View style={{ flex: 1, paddingTop: 26, paddingHorizontal: 24, gap: 18 }}>
        <View style={{ gap: 6 }}>
          <Txt v="h1" accessibilityRole="header">
            Let's set up your Poise
          </Txt>
          <Txt v="lead">About 5 minutes. Here's what you'll need:</Txt>
        </View>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tile icon="battery" label="6 charged sensors" />
            <Tile icon="shirt" label="Your Poise shirt" />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tile icon="wall" label="A clear wall" />
            <Tile icon="chair" label="Your desk chair" />
          </View>
        </View>
        <View style={{ marginTop: 'auto', gap: 14, paddingTop: 12 }}>
          <Button
            label="Get started"
            onPress={() => {
              app.set((s) => ({ ...s, mode: 'full' }));
              mock.reset();
              router.push('/pair');
            }}
          />
          <Button
            kind="text"
            label="Already set up? Recalibrate"
            accessibilityHint="Skips pairing and goes to a 30 second recalibration"
            onPress={() => {
              app.set((s) => ({ ...s, mode: 'quick' }));
              mock.ensureReady();
              router.push('/ready');
            }}
          />
        </View>
      </View>
    </Screen>
  );
}
