import { View } from 'react-native';
import { BLOCKS, GAP_BELOW, START_HOUR, fmtClock, gapCount, heaviestWindow, type Day } from '../history/week';
import { color } from '../theme/tokens';
import { Txt } from './Txt';

/**
 * One day, 9 AM–5 PM, in 15-minute columns. Column height is the share of that time spent
 * past the alert point. Time the shirt couldn't read is a dashed, empty column: a gap, not a guess.
 */
export function DayStrip({ day, height = 44, onSage, axis = true }: { day: Day; height?: number; onSage?: boolean; axis?: boolean }) {
  const gaps = gapCount(day);
  const label = `Time past your alert point, ${fmtClock(START_HOUR)} to ${fmtClock(START_HOUR + BLOCKS / 4)}. Most around ${heaviestWindow(day).label}.${gaps ? ` ${gaps} ${gaps === 1 ? 'stretch' : 'stretches'} with no reading.` : ''}`;
  return (
    <View style={{ gap: 6 }}>
      <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height }}>
        {day.blocks.map((b, i) =>
          b.measured < GAP_BELOW ? (
            <View key={i} style={{ flex: 1, height: '100%', borderRadius: 2, borderWidth: 1, borderStyle: 'dashed', borderColor: onSage ? color.deepTide : color.slate, opacity: 0.55 }} />
          ) : (
            <View key={i} style={{ flex: 1, height: '100%', borderRadius: 2, backgroundColor: onSage ? color.sageMist : color.sand, justifyContent: 'flex-end', overflow: 'hidden' }}>
              <View style={{ height: `${Math.max(6, b.slouch * 100)}%`, backgroundColor: color.deepTide }} />
            </View>
          ),
        )}
      </View>
      {axis && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {[START_HOUR, 12, START_HOUR + BLOCKS / 4].map((h) => (
            <Txt key={h} v="small" style={{ color: onSage ? color.deepTide : color.slate }}>
              {fmtClock(h)}
            </Txt>
          ))}
        </View>
      )}
    </View>
  );
}

/** Key for DayStrip. Shape, not colour alone, tells the two apart. */
export function DayStripKey({ onSage }: { onSage?: boolean }) {
  const ink = onSage ? color.deepTide : color.slate;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 12, borderRadius: 2, backgroundColor: onSage ? color.sageMist : color.sand, justifyContent: 'flex-end', overflow: 'hidden' }}>
          <View style={{ height: 7, backgroundColor: color.deepTide }} />
        </View>
        <Txt v="small" style={{ color: ink }}>Time past your alert point</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 12, borderRadius: 2, borderWidth: 1, borderStyle: 'dashed', borderColor: ink }} />
        <Txt v="small" style={{ color: ink }}>No reading</Txt>
      </View>
    </View>
  );
}
