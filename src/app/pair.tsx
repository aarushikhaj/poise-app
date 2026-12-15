import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { InfoNote, NumberNode, StatusBanner } from '../components/Bits';
import { Button } from '../components/Button';
import { Sheet } from '../components/Controls';
import { Screen } from '../components/Screen';
import { SensorCard } from '../components/Sensors';
import { Txt } from '../components/Txt';
import { LOW_BATTERY } from '../sensors/types';
import { useSensors } from '../state/hooks';
import { mock, sensors } from '../state/services';

const list = (ids: number[]) => (ids.length === 1 ? `${ids[0]}` : `${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`);

/** Step 2 · Pair sensors */
export default function Pair() {
  const all = useSensors();
  const [help, setHelp] = useState(false);
  const [slow, setSlow] = useState(false);
  const found = all.filter((s) => s.connected);
  const missing = all.filter((s) => !s.connected).map((s) => s.id);
  const low = found.filter((s) => s.battery < LOW_BATTERY).map((s) => s.id);
  const done = missing.length === 0;

  useEffect(() => {
    sensors.startPairing();
    return () => sensors.stopPairing();
  }, []);

  // If someone is still missing after a while, surface help instead of waiting forever.
  useEffect(() => {
    setSlow(false);
    if (done) return;
    const t = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(t);
  }, [done, found.length]);

  return (
    <View style={{ flex: 1 }}>
      <Screen
        step={2}
        title="Pair your sensors"
        lead="Hold the button on each sensor for 2 seconds. We'll find them all at once."
        gap={16}
        footer={
          <>
            <Button label="Continue" disabled={!done} onPress={() => router.push('/shirt')} accessibilityHint={done ? undefined : 'Available once all 6 sensors are found'} />
            <Button kind="text" label="A sensor isn't showing up?" onPress={() => setHelp(true)} />
          </>
        }
      >
        <StatusBanner
          value={found.length / 6}
          title={done ? 'All 6 found' : `${found.length} of 6 found`}
          sub={done ? 'Your sensors are paired.' : `Still looking for ${missing.length} more…`}
        />
        <View style={{ gap: 10 }}>
          {[0, 2, 4].map((i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
              <SensorCard s={all[i]} />
              <SensorCard s={all[i + 1]} />
            </View>
          ))}
        </View>
        {slow && !done && (
          <InfoNote tone="strong" icon="help">
            <Txt v="note">
              Sensor {list(missing)} still isn't showing up. Hold its button until the light blinks, or get help.
            </Txt>
            <Button kind="text" label="Get help" onPress={() => setHelp(true)} style={{ alignSelf: 'flex-start', paddingVertical: 2 }} />
          </InfoNote>
        )}
        {low.length > 0 && (
          <InfoNote>
            {`Sensor${low.length > 1 ? 's' : ''} ${list(low)} ${low.length > 1 ? 'are' : 'is'} low. Top ${low.length > 1 ? 'them' : 'it'} up before your first full day.`}
          </InfoNote>
        )}
      </Screen>
      <Sheet visible={help} onClose={() => setHelp(false)} title={missing.length ? `Can't find sensor ${list(missing)}?` : 'Sensor not showing up?'}>
        <Txt v="lead">Try these, in order. Most sensors turn up after step 1.</Txt>
        {[
          'Hold its button for 5 seconds, until the light blinks twice.',
          'No light at all? Put it on the charging dock for 10 minutes.',
          'Bring it within arm’s reach of your phone.',
          'Still nothing? Turn Bluetooth off and on again.',
        ].map((t, i) => (
          <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <NumberNode n={i + 1} size={28} tone="steady" />
            <Txt v="body" style={{ flex: 1 }}>
              {t}
            </Txt>
          </View>
        ))}
        <Button
          label="Search again"
          onPress={() => {
            setHelp(false);
            mock.followTroubleshooting();
          }}
        />
        <Button kind="text" label="Close" onPress={() => setHelp(false)} />
      </Sheet>
    </View>
  );
}

