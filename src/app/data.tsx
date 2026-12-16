import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { Card, Pill } from '../components/Bits';
import { Button } from '../components/Button';
import { DayStrip, DayStripKey } from '../components/DayStrip';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { FEEL_LABEL, fmtDuration, gapCount, measuredMin, sampleFeelings, sampleWeek, slouchMin, weekCsv } from '../history/week';
import { app, dateKey, type Feel } from '../state/app';
import { useStore } from '../state/emitter';
import { color } from '../theme/tokens';

const DAY_NAME = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'short' });

/** Settings → Detailed data: the 15-minute graphs, kept out of the way, and an export. */
export default function DetailedData() {
  const state = useStore(app);
  const week = useMemo(() => sampleWeek(), []);
  const todayKey = dateKey();
  const feelings: Record<string, Feel> = { ...sampleFeelings(), ...state.journal.feelings };
  const [exported, setExported] = useState<string | null>(null);

  const exportCsv = async () => {
    const csv = weekCsv(week, feelings);
    const name = `poise-${week[0].key}-to-${week[week.length - 1].key}.csv`;
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExported(`Downloaded ${name}.`);
    } else {
      await Share.share({ title: name, message: csv });
      setExported('Shared.');
    }
  };

  return (
    <Screen gap={18}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          hitSlop={6}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.sageMist, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="back" size={20} stroke={color.deepTide} width={2.2} />
        </Pressable>
        <Txt v="meta">Sample data</Txt>
      </View>
      <View style={{ gap: 6 }}>
        <Txt v="h1" accessibilityRole="header">
          Detailed data
        </Txt>
        <Txt v="lead">The last 7 days in 15-minute blocks, 9 AM to 5 PM. This is what the shirt read, not a measure of how you're doing.</Txt>
      </View>
      <View style={{ gap: 6 }}>
        <Button testID="export-csv" label="Export as CSV" onPress={exportCsv} />
        {exported && (
          <Txt v="small" accessibilityLiveRegion="polite" testID="exported">
            {exported}
          </Txt>
        )}
      </View>
      <DayStripKey />

      {[...week].reverse().map((d) => {
        const feel = feelings[d.key];
        const gaps = gapCount(d);
        return (
          <Card key={d.key} style={{ gap: 10, paddingVertical: 14 }} testID={`data-${d.key === todayKey ? 'today' : d.key}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Txt v="label">{d.key === todayKey ? 'Today' : DAY_NAME.format(d.date)}</Txt>
              {feel ? <Pill label={`Felt ${FEEL_LABEL[feel].toLowerCase()}`} tone="brand" /> : <Pill label="No check-in" tone="quiet" />}
            </View>
            <DayStrip day={d} height={44} />
            <Txt v="small">
              Read {fmtDuration(measuredMin(d))} · past the alert point {fmtDuration(slouchMin(d))} · {gaps} {gaps === 1 ? 'gap' : 'gaps'} with no reading
            </Txt>
          </Card>
        );
      })}
    </Screen>
  );
}
