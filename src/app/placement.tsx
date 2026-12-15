import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { PlacementRow } from '../components/Sensors';
import { scenario } from '../sensors/mock/scenario';
import { useBuzzing, useSensors } from '../state/hooks';
import { mock, sensors } from '../state/services';

/** Step 4 · Placement check */
export default function Placement() {
  const all = useSensors();
  const buzzing = useBuzzing();
  const [checking, setChecking] = useState(true);
  const ok = all.every((s) => s.worn && s.orientation === 'up');

  const check = async () => {
    setChecking(true);
    await sensors.refreshPlacement();
    setChecking(false);
  };
  useEffect(() => {
    check();
  }, []);

  return (
    <Screen
      step={4}
      title="Check placement"
      lead="Tap a sensor to make it buzz, so you can find it on your shirt."
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            kind="secondary"
            label={checking ? 'Checking…' : 'Check again'}
            disabled={checking}
            style={{ flex: 1 }}
            onPress={() => {
              // Demo: by the time they tap this, the wearer has flipped/re-seated the pods.
              scenario.set((s) => ({ ...s, upsideDown: [] }));
              mock.reseatPods();
              check();
            }}
          />
          <Button label="Continue" style={{ flex: 1 }} disabled={checking || !ok} onPress={() => router.push('/ready')} />
        </View>
      }
    >
      <View style={{ gap: 8 }}>
        {all.map((s) => (
          <PlacementRow key={s.id} s={s} checking={checking} buzzing={buzzing === s.id} onPress={() => sensors.vibrate(s.id)} />
        ))}
      </View>
    </Screen>
  );
}
