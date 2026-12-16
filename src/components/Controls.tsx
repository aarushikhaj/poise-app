import { useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, View, type LayoutChangeEvent } from 'react-native';
import { color, radius } from '../theme/tokens';
import { Txt } from './Txt';

/** Segmented choice: mist track, Deep Tide selected segment. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: color.sageMist, borderRadius: 14, padding: 4, gap: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 44, borderRadius: 11, backgroundColor: on ? color.deepTide : 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}
          >
            <Txt v="labelSm" style={{ color: on ? color.white : color.deepTide }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Slider over fixed stops. Works with drag, tap, and screen-reader increment/decrement. */
export function StepSlider({ stops, index, onChange, format, label }: { stops: number[]; index: number; onChange: (i: number) => void; format: (v: number) => string; label: string }) {
  const [w, setW] = useState(0);
  const wRef = useRef(0);
  const idx = useRef(index);
  idx.current = index;
  const pick = (x: number) => {
    if (!wRef.current) return;
    const i = Math.round(Math.max(0, Math.min(1, x / wRef.current)) * (stops.length - 1));
    if (i !== idx.current) onChange(i);
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => pick(e.nativeEvent.locationX),
      onPanResponderMove: (e) => pick(e.nativeEvent.locationX),
    }),
  ).current;
  const frac = index / (stops.length - 1);
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(stops[index]) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment') onChange(Math.min(stops.length - 1, index + 1));
        if (e.nativeEvent.actionName === 'decrement') onChange(Math.max(0, index - 1));
      }}
      // Keyboard support on web.
      {...({ tabIndex: 0, onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(Math.min(stops.length - 1, index + 1)); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(Math.max(0, index - 1)); }
      } } as object)}
    >
      <View
        onLayout={(e: LayoutChangeEvent) => {
          wRef.current = e.nativeEvent.layout.width;
          setW(e.nativeEvent.layout.width);
        }}
        {...pan.panHandlers}
        style={{ height: 44, justifyContent: 'center' }}
      >
        <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: color.sand }}>
          <View style={{ width: `${frac * 100}%`, height: 6, borderRadius: 3, backgroundColor: color.deepSage }} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          {stops.map((_, i) => (
            <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: i <= index ? color.white : color.sandSoft, opacity: i === 0 || i === stops.length - 1 ? 0 : 1 }} />
          ))}
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Math.max(0, frac * w - 14),
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: color.white,
            borderWidth: 2.5,
            borderColor: color.deepSage,
            shadowColor: color.deepTide,
            shadowOpacity: 0.12,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 1 },
          }}
        />
      </View>
    </View>
  );
}

/** Bottom sheet drawn inside the app frame. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!visible) return null;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 20 }}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(29,53,80,0.35)' }} />
      <View
        accessibilityViewIsModal
        style={{ backgroundColor: color.beige, borderTopLeftRadius: radius.panel, borderTopRightRadius: radius.panel, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 28, gap: 16, maxHeight: '88%' }}
      >
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.sandSoft }} />
        <Txt v="h2" accessibilityRole="header">
          {title}
        </Txt>
        {children}
      </View>
    </View>
  );
}

export function Label({ children, right }: { children: string; right?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Txt v="overline">{children}</Txt>
      {right && <Txt v="labelSm">{right}</Txt>}
    </View>
  );
}

export { radius };
