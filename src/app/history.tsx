import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Card } from '../components/Bits';
import { DayPair } from '../components/DayPair';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import {
  compareToUsual,
  feelNote,
  fmtDuration,
  gapCount,
  heaviestWindow,
  measuredMin,
  sampleFeelings,
  sampleWeek,
  weekPattern,
  type Day,
} from '../history/week';
import { app, dateKey, type Feel } from '../state/app';
import { useStore } from '../state/emitter';
import { color, font, radius } from '../theme/tokens';

const DAY_NAME = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short' });
const DAY_LONG = new Intl.DateTimeFormat('en', { weekday: 'long' });
const DAY_DATE = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });

/**
 * Look back: a week as patterns and words, with how the wearer felt beside what the shirt read.
 * There is no score, streak or grade. Gaps stay gaps.
 */
export default function History() {
  const state = useStore(app);
  const week = useMemo(() => sampleWeek(), []);
  const todayKey = dateKey();
  const feelings: Record<string, Feel> = { ...sampleFeelings(), ...state.journal.feelings };
  const live = state.journal.nudges;
  const nudgesOn = (d: Day) => d.nudges + live.filter((n) => dateKey(new Date(n.t)) === d.key).length;

  const read = week.reduce((m, d) => m + measuredMin(d), 0);
  const tense = week.filter((d) => feelings[d.key] === 'stiff' || feelings[d.key] === 'sore').length;
  const answered = week.filter((d) => feelings[d.key]).length;
  const mismatches = week.filter((d) => feelings[d.key] && feelNote(compareToUsual(d, week), feelings[d.key]).mismatch).length;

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
          Your week
        </Txt>
        <Txt v="lead">Patterns in words, not a score. For the detailed 15-minute data, go to Settings, then Detailed data.</Txt>
      </View>

      <View testID="week-pattern" style={{ backgroundColor: color.sage, borderRadius: radius.panel, padding: 18, gap: 10 }}>
        <Txt v="h2" style={{ fontSize: 20, lineHeight: 25 }}>
          {weekPattern(week)}
        </Txt>
        <View style={{ gap: 4 }}>
          <Txt v="labelSm" style={{ fontFamily: font.body400 }}>
            The shirt read {fmtDuration(read)} across {week.length} days.
          </Txt>
          <Txt v="labelSm" style={{ fontFamily: font.body400 }}>
            {answered === 0
              ? "You haven't said how your back felt yet this week."
              : `You felt stiff or sore on ${tense} of the ${answered} days you checked in.`}
            {mismatches > 0 ? ` On ${mismatches} ${mismatches === 1 ? 'day' : 'days'}, how you felt and what the shirt read didn't line up.` : ''}
          </Txt>
        </View>
      </View>

      {[...week].reverse().map((d) => {
        const feel = feelings[d.key];
        const note = feel ? feelNote(compareToUsual(d, week), feel) : null;
        const gaps = gapCount(d);
        const n = nudgesOn(d);
        return (
          <Card key={d.key} style={{ gap: 12, paddingVertical: 14 }} testID={`day-${d.key === todayKey ? 'today' : d.key}`}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Txt v="h2" style={{ fontSize: 17, lineHeight: 22 }}>
                {d.key === todayKey ? 'Today' : DAY_LONG.format(d.date)}
              </Txt>
              <Txt v="meta" style={{ fontFamily: font.body400 }}>
                {d.key === todayKey ? DAY_NAME.format(d.date) : DAY_DATE.format(d.date)}
              </Txt>
            </View>
            <DayPair
              feel={feel}
              window={heaviestWindow(d).label}
              readMin={measuredMin(d)}
              nudges={n}
              gaps={gaps}
              mismatch={note?.mismatch ? note.text : null}
              onCheckIn={d.key === todayKey ? () => router.navigate('/home') : undefined}
              noFeelHint="No check-in"
              fmtDuration={fmtDuration}
            />
          </Card>
        );
      })}
    </Screen>
  );
}
