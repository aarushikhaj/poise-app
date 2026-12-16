import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { color, font, radius } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

export type CaptureUi =
  | { kind: 'settle'; listening: boolean }
  | { kind: 'count'; secondsLeft: number; progress: number }
  | { kind: 'moved' }
  | { kind: 'checking' }
  | { kind: 'done' }
  | { kind: 'failed' };

/** Big countdown ring, readable from about 6 ft. */
export function CountdownRing({ ui, size = 236 }: { ui: CaptureUi; size?: number }) {
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = ui.kind === 'count' ? ui.progress : ui.kind === 'done' || ui.kind === 'checking' ? 1 : 0;
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (ui.kind !== 'done') return;
    pop.setValue(0.85);
    Animated.spring(pop, { toValue: 1, useNativeDriver: false, friction: 4 }).start();
  }, [ui.kind, pop]);
  const label =
    ui.kind === 'count' ? `Hold still, ${ui.secondsLeft}` : ui.kind === 'done' ? 'Captured' : ui.kind === 'moved' ? 'You moved. Restarting the count' : ui.kind === 'failed' ? 'Needs a fix' : ui.kind === 'checking' ? 'Checking' : ui.listening ? 'Listening' : 'Getting ready';
  return (
    <Animated.View accessible accessibilityLabel={label} accessibilityLiveRegion="assertive" style={{ alignSelf: 'center', width: size, height: size, transform: [{ scale: pop }] }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill={ui.kind === 'done' ? color.sage : color.linen} stroke={color.sageMist} strokeWidth={stroke} />
        {progress > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={ui.kind === 'done' ? color.deepTide : color.deepSage}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c * progress} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
        {ui.kind === 'moved' && <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color.deepTide} strokeWidth={3} strokeDasharray="6 8" />}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        {ui.kind === 'count' && (
          <>
            <Txt style={{ fontFamily: font.heading800, fontSize: Math.round(size * 0.5), lineHeight: Math.round(size * 0.53), color: color.deepTide }}>{ui.secondsLeft}</Txt>
            <Txt v="leadFar" style={{ marginTop: -6 }}>
              seconds
            </Txt>
          </>
        )}
        {ui.kind === 'done' && (
          <Svg width={96} height={96} viewBox="0 0 24 24">
            <Path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={color.deepTide} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        )}
        {ui.kind === 'moved' && <Txt style={{ fontFamily: font.heading800, fontSize: Math.round(size * 0.13), lineHeight: Math.round(size * 0.16), color: color.deepTide, textAlign: 'center' }}>{'You\nmoved'}</Txt>}
        {ui.kind === 'checking' && <Txt style={{ fontFamily: font.heading800, fontSize: Math.round(size * 0.11), color: color.deepTide }}>Checking…</Txt>}
        {ui.kind === 'failed' && (
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Icon name="refresh" size={Math.round(size * 0.24)} stroke={color.deepTide} width={2.2} />
            <Txt style={{ fontFamily: font.heading800, fontSize: Math.round(size * 0.1), color: color.deepTide }}>Let's adjust</Txt>
          </View>
        )}
        {ui.kind === 'settle' &&
          (ui.listening ? (
            <Icon name="speaker" size={Math.round(size * 0.3)} stroke={color.deepSage} width={1.8} />
          ) : (
            <Txt style={{ fontFamily: font.heading800, fontSize: Math.round(size * 0.13), color: color.deepTide }}>Ready</Txt>
          ))}
      </View>
    </Animated.View>
  );
}

/** 2×2 checklist; the item being read aloud is highlighted. */
export function Checklist({ items, active, done }: { items: string[]; active: number; done: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {items.map((it, i) => {
        const on = done || i <= active;
        const current = !done && i === active;
        return (
          <View
            key={it}
            accessible
            accessibilityLabel={`${it}${on ? ', checked' : ''}`}
            style={{
              flexBasis: '47%',
              flexGrow: 1,
              minHeight: 54,
              borderRadius: radius.card,
              backgroundColor: current ? color.sage : on ? color.sageMist : color.linen,
              borderWidth: on ? 0 : 1.5,
              borderColor: color.sandSoft,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              paddingHorizontal: 10,
              paddingVertical: 8,
            }}
          >
            {on && <Icon name="check" size={20} stroke={color.deepTide} width={2.6} />}
            <Txt style={{ fontFamily: font.body600, fontSize: 18, lineHeight: 22, color: color.deepTide, flexShrink: 1, textAlign: 'center' }}>{it}</Txt>
          </View>
        );
      })}
    </View>
  );
}

/** Upright → Alert point → Slouched, with an optional live marker. */
/** `unsure`: the reading can't be trusted right now, so the bar greys out and the live marker goes. */
export function RangeBar({ alertFrac, liveFrac, rangeDeg, unsure }: { alertFrac: number; liveFrac?: number | null; rangeDeg?: number; unsure?: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel={`Your range${rangeDeg ? `, ${Math.round(rangeDeg)} degrees` : ''}. Alert point at ${Math.round(alertFrac * 100)} percent of the way to slouched.`}
      style={{ gap: 8 }}
    >
      <View style={{ height: 40, justifyContent: 'center', opacity: unsure ? 0.35 : 1 }}>
        <View style={{ height: 14, borderRadius: 7, backgroundColor: color.sageMist, overflow: 'hidden', flexDirection: 'row' }}>
          <View style={{ width: `${alertFrac * 100}%`, backgroundColor: color.sage }} />
          <View style={{ flex: 1, backgroundColor: color.deepTide }} />
        </View>
        <View style={{ position: 'absolute', left: `${alertFrac * 100}%`, marginLeft: -2, top: 4, width: 4, height: 32, borderRadius: 2, backgroundColor: color.deepSage }} />
        {liveFrac != null && !unsure && (
          <View
            style={{
              position: 'absolute',
              left: `${Math.max(0, Math.min(1, liveFrac)) * 100}%`,
              marginLeft: -11,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: color.white,
              borderWidth: 4,
              borderColor: color.deepTide,
            }}
          />
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt v="meta">Upright</Txt>
        <Txt v="meta" style={{ color: color.deepSage }}>
          Alert point
        </Txt>
        <Txt v="meta">Slouched</Txt>
      </View>
    </View>
  );
}

/** Big status line under the countdown ring. */
export function StatusLine({ text }: { text: string }) {
  return (
    <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.heading800, fontSize: 26, lineHeight: 32, color: color.deepTide, textAlign: 'center' }}>
      {text}
    </Txt>
  );
}
