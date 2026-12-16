import { Pressable, View } from 'react-native';
import { FEEL_LABEL } from '../history/week';
import type { Feel } from '../state/app';
import { color, font, radius } from '../theme/tokens';
import { FeelGlyph } from './FeelGlyph';
import { Txt } from './Txt';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * One day as two voices side by side: how the wearer felt, and what the shirt read.
 * Neither is the verdict. When they disagree, a ≠ sits between them and the note says so in words.
 * No chart: the detailed 15-minute view lives in Settings.
 */
export function DayPair({
  feel,
  window,
  readMin,
  nudges,
  gaps,
  mismatch,
  onCheckIn,
  noFeelHint = 'Not yet',
  fmtDuration,
}: {
  feel?: Feel;
  window: string;
  readMin: number;
  nudges: number;
  gaps: number;
  mismatch?: string | null;
  onCheckIn?: () => void;
  noFeelHint?: string;
  fmtDuration: (m: number) => string;
}) {
  const label = `You felt ${feel ? FEEL_LABEL[feel].toLowerCase() : 'not answered'}. The shirt read slouching most ${window}, ${fmtDuration(readMin)} read, ${plural(nudges, 'nudge')}, ${plural(gaps, 'gap')}.${mismatch ? " These didn't line up." : ''}`;

  const felt = feel ? (
    <View style={{ width: 100, backgroundColor: color.sageMist, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 2 }}>
      <FeelGlyph feel={feel} size={40} ink={color.deepTide} />
      <Txt v="overline" style={{ color: color.sageInk, fontSize: 10 }}>
        You felt
      </Txt>
      <Txt v="h2" style={{ fontSize: 18, lineHeight: 22 }}>
        {FEEL_LABEL[feel]}
      </Txt>
    </View>
  ) : (
    <Pressable
      disabled={!onCheckIn}
      onPress={onCheckIn}
      accessibilityRole={onCheckIn ? 'button' : undefined}
      accessibilityLabel={onCheckIn ? "How's your back? Check in" : undefined}
      style={{ width: 100, minHeight: 96, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.deepSage, padding: 8, alignItems: 'center', justifyContent: 'center', gap: 4 }}
    >
      <Txt v="overline" style={{ color: color.sageInk, fontSize: 10 }}>
        You felt
      </Txt>
      <Txt v="labelSm" style={{ fontFamily: font.heading800, textAlign: 'center' }}>
        How's your back?
      </Txt>
      <Txt v="small" style={{ color: color.deepSage, fontFamily: font.body600 }}>
        {onCheckIn ? 'Check in' : noFeelHint}
      </Txt>
    </Pressable>
  );

  return (
    <View style={{ gap: 12 }}>
      <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {felt}
        {mismatch ? (
          <View testID="mismatch-badge" style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: color.deepTide, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="label" style={{ fontFamily: font.heading800, fontSize: 17, lineHeight: 20 }}>
              ≠
            </Txt>
          </View>
        ) : (
          <View style={{ width: 28 }} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="overline" style={{ fontSize: 10 }}>
            The shirt read
          </Txt>
          <Txt v="meta">Slouched most</Txt>
          <Txt v="h2" style={{ fontSize: 21, lineHeight: 25 }} numberOfLines={1} adjustsFontSizeToFit>
            {window}
          </Txt>
          <Txt v="meta" style={{ fontFamily: font.body400 }}>
            {fmtDuration(readMin)} read
          </Txt>
          <Txt v="meta" style={{ fontFamily: font.body400 }}>
            {plural(nudges, 'nudge')} · {plural(gaps, 'gap')}
          </Txt>
        </View>
      </View>
      {mismatch && (
        <View style={{ backgroundColor: color.sageMist, borderRadius: radius.button, padding: 12 }}>
          <Txt v="note" style={{ fontSize: 14, lineHeight: 20 }}>
            <Txt v="note" style={{ fontSize: 14, fontFamily: font.body600 }}>
              Didn't line up.{' '}
            </Txt>
            {mismatch}
          </Txt>
        </View>
      )}
    </View>
  );
}
