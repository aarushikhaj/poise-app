import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Card, Pill } from '../components/Bits';
import { DayStrip, DayStripKey } from '../components/DayStrip';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import {
  FEEL_LABEL,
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
        <Txt v="lead">Patterns, not a score. Gaps are times the shirt was off or unsure, and they stay empty.</Txt>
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
        <DayStripKey onSage />
      </View>

      {[...week].reverse().map((d) => {
        const feel = feelings[d.key];
        const note = feel ? feelNote(compareToUsual(d, week), feel) : null;
        const gaps = gapCount(d);
        const n = nudgesOn(d);
        return (
          <Card key={d.key} style={{ gap: 10, paddingVertical: 14 }} testID={`day-${d.key === todayKey ? 'today' : d.key}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Txt v="label">{d.key === todayKey ? 'Today' : DAY_NAME.format(d.date)}</Txt>
              {feel ? <Pill label={`Felt ${FEEL_LABEL[feel].toLowerCase()}`} tone="brand" /> : <Pill label="No check-in" tone="quiet" />}
            </View>
            <DayStrip day={d} height={32} axis={false} />
            <Txt v="small">
              Read {fmtDuration(measuredMin(d))} · most around {heaviestWindow(d).label} · {n} {n === 1 ? 'nudge' : 'nudges'}
              {gaps ? ` · ${gaps} ${gaps === 1 ? 'gap' : 'gaps'}` : ''}
            </Txt>
            {note && (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: note.mismatch ? color.sageMist : 'transparent', borderRadius: 12, padding: note.mismatch ? 10 : 0 }}>
                {note.mismatch && <Icon name="info" size={16} stroke={color.deepSage} />}
                <Txt v="note" style={{ flex: 1 }}>
                  {note.text}
                </Txt>
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
