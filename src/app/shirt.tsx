import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { InfoNote, Pill } from '../components/Bits';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { BodyMap } from '../illustrations/Scenes';
import { SENSOR_INFO } from '../sensors/types';
import { useBuzzing, useSensors } from '../state/hooks';
import { mock, sensors } from '../state/services';
import { color, radius } from '../theme/tokens';

/** Step 3 · Put on shirt */
export default function Shirt() {
  const all = useSensors();
  const buzzing = useBuzzing();
  const [stuck, setStuck] = useState(false);
  const waiting = all.filter((s) => !s.worn);
  const done = waiting.length === 0;

  useEffect(() => {
    mock.putOnShirt();
  }, []);
  useEffect(() => {
    setStuck(false);
    if (done) return;
    const t = setTimeout(() => setStuck(true), 10000);
    return () => clearTimeout(t);
  }, [done, waiting.length]);

  const names = waiting.map((s) => SENSOR_INFO[s.id].short).join(', ');
  return (
    <Screen
      step={3}
      title="Put on your shirt"
      lead="Each sensor lights up when it's detected on your body."
      footer={<Button label="Continue" disabled={!done} onPress={() => router.push('/placement')} accessibilityHint={done ? undefined : 'Available once all 6 sensors are detected on your body'} />}
    >
      <View style={{ backgroundColor: color.sageMist, borderRadius: radius.panel, paddingTop: 20, paddingBottom: 16, paddingHorizontal: 12 }}>
        <BodyMap sensors={all} buzzing={buzzing} />
      </View>
      <View style={{ flexDirection: 'row', gap: 20, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color.deepTide }} />
          <Txt v="meta" style={{ fontFamily: 'Inter_400Regular' }}>Detected</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: color.deepTide }} />
          <Txt v="meta" style={{ fontFamily: 'Inter_400Regular' }}>Waiting</Txt>
        </View>
      </View>
      <View accessibilityLiveRegion="polite" style={{ alignSelf: 'center' }}>
        <Pill
          tone="brand"
          label={done ? 'All 6 detected' : `${6 - waiting.length} of 6 · waiting for ${names}`}
          style={{ paddingVertical: 10, paddingHorizontal: 18 }}
        />
      </View>
      {stuck && !done && (
        <InfoNote tone="strong" icon="help">
          <Txt v="note">
            We can't feel your {names} sensor yet. Pull the shirt snug and press the pod into its pocket. Tap below to make it buzz so you can find it.
          </Txt>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Button kind="text" label="Buzz it" onPress={() => waiting.forEach((s) => sensors.vibrate(s.id))} style={{ alignSelf: 'flex-start', paddingVertical: 2 }} />
            <Button kind="text" label="I've adjusted it" onPress={() => mock.reseatPods()} style={{ alignSelf: 'flex-start', paddingVertical: 2 }} />
          </View>
        </InfoNote>
      )}
    </Screen>
  );
}
