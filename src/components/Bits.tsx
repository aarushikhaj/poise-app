import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useStore } from '../state/emitter';
import { caption } from '../state/voice';
import { color, font, radius } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export function InfoNote({ children, icon = 'info', tone = 'mist' }: { children: ReactNode; icon?: IconName; tone?: 'mist' | 'strong' }) {
  const strong = tone === 'strong';
  return (
    <View
      accessibilityRole={strong ? 'alert' : undefined}
      style={{
        backgroundColor: strong ? color.linen : color.sageMist,
        borderWidth: strong ? 2 : 0,
        borderColor: color.deepTide,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 14,
        flexDirection: 'row',
        gap: 10,
        alignItems: 'flex-start',
      }}
    >
      <View style={{ paddingTop: 1 }}>
        <Icon name={icon} size={18} stroke={strong ? color.deepTide : color.deepSage} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>{typeof children === 'string' ? <Txt v="note">{children}</Txt> : children}</View>
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(x, { toValue: value ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [value, x]);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      hitSlop={8}
      style={{
        width: 52,
        height: 30,
        borderRadius: 15,
        backgroundColor: value ? color.deepSage : color.sandSoft,
        padding: 3,
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: color.white,
          transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }],
        }}
      />
    </Pressable>
  );
}

export function Pill({ label, tone = 'good', style }: { label: string; tone?: 'good' | 'fix' | 'brand' | 'quiet'; style?: StyleProp<ViewStyle> }) {
  const bg = { good: color.sageMist, fix: color.deepTide, brand: color.sage, quiet: color.linen }[tone];
  const fg = { good: color.sageInk, fix: color.white, brand: color.deepTide, quiet: color.slate }[tone];
  return (
    <View
      style={[
        { backgroundColor: bg, borderRadius: radius.pill, paddingVertical: 5, paddingHorizontal: 11 },
        tone === 'quiet' && { borderWidth: 1, borderStyle: 'dashed', borderColor: color.slate, paddingVertical: 4, paddingHorizontal: 10 },
        style,
      ]}
    >
      <Txt v="small" style={{ fontFamily: font.body600, color: fg }}>
        {label}
      </Txt>
    </View>
  );
}

/** Navy arc on a mist track, as in the pairing banner. */
export function ProgressRing({ value, size = 52, stroke = 6, track = color.sageMist, ink = color.deepTide }: { value: number; size?: number; stroke?: number; track?: string; ink?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      {value > 0 && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={ink}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * Math.min(1, value)} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </Svg>
  );
}

export function StatusBanner({ value, title, sub }: { value: number; title: string; sub: string }) {
  return (
    <View
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
      style={{ backgroundColor: color.sage, borderRadius: radius.banner, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}
    >
      <ProgressRing value={value} />
      <View style={{ gap: 2, flex: 1 }}>
        <Txt v="h2">{title}</Txt>
        <Txt v="labelSm" style={{ fontFamily: font.body400 }}>
          {sub}
        </Txt>
      </View>
    </View>
  );
}

/** A 22px Steady Blue circle with a white check. */
export function CheckBadge({ size = 22 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.deepSage, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="check" size={size * 0.55} stroke={color.white} width={3.5} />
    </View>
  );
}

/** Navy circle with a white number. */
export function NumberNode({ n, size = 30, tone = 'navy' }: { n: number | string; size?: number; tone?: 'navy' | 'steady' }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tone === 'navy' ? color.deepTide : color.deepSage,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt style={{ fontFamily: font.heading800, fontSize: 13, color: color.white }}>{n}</Txt>
    </View>
  );
}

/** Tile on the Welcome grid. */
export function Tile({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.sageMist, borderRadius: radius.card, padding: 14, gap: 8, minHeight: 74 }}>
      <Icon name={icon} />
      <Txt v="labelSm">{label}</Txt>
    </View>
  );
}

/** The latest spoken line. Hands-free screens show it so the demo works with the sound off. */
export function VoiceCaption() {
  const c = useStore(caption);
  if (!c) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', gap: 10, alignItems: 'center', alignSelf: 'center', backgroundColor: color.sageMist, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, maxWidth: '100%' }}
    >
      <Icon name="speaker" size={18} />
      <Txt v="note" style={{ flexShrink: 1, color: color.deepTide }} numberOfLines={3}>
        “{c.text}”
      </Txt>
    </View>
  );
}

/** White row card (placement rows, settings rows). */
export function Card({ children, emphasis, style, testID }: { children: ReactNode; emphasis?: boolean; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: color.linen,
          borderWidth: emphasis ? 2 : 1,
          borderColor: emphasis ? color.deepTide : color.sand,
          borderRadius: radius.card,
          paddingVertical: emphasis ? 10 : 11,
          paddingHorizontal: emphasis ? 13 : 14,
          shadowColor: color.deepTide,
          shadowOpacity: 0.06,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 1 },
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
