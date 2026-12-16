import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../state/emitter';
import { app } from '../state/app';
import { color, radius, space } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Step N of 10 in the full flow; quick recalibration renumbers 5→7 as 1→3. */
export function SetupHeader({ step, onBack }: { step: number; onBack?: () => void }) {
  const { mode } = useStore(app);
  const quick = mode === 'quick' && step >= 5 && step <= 7;
  const n = quick ? step - 4 : step;
  const total = quick ? 3 : 10;
  const label = quick ? `Recalibrate · ${n} of ${total}` : `Step ${n} of ${total}`;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
          hitSlop={6}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: color.sageMist,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Icon name="back" size={20} stroke={color.deepTide} width={2.2} />
        </Pressable>
        <Txt v="meta">{label}</Txt>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: total, now: n }}
        style={{ height: 6, backgroundColor: color.sand, borderRadius: radius.progress }}
      >
        <View style={{ width: `${(n / total) * 100}%`, height: 6, backgroundColor: color.deepSage, borderRadius: radius.progress }} />
      </View>
    </View>
  );
}

export function Screen({
  step,
  title,
  lead,
  far,
  children,
  footer,
  gap = space.section,
  onBack,
  bare,
}: {
  step?: number;
  title?: string;
  lead?: string;
  /** Hands-free layout (steps 6–9): bigger, centred title. */
  far?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  gap?: number;
  onBack?: () => void;
  /** No padding (Welcome draws its own full-bleed hero). */
  bare?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.beige }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: bare ? 0 : Math.max(space.screenTop, insets.top + 12),
          paddingBottom: Math.max(space.screenBottom, insets.bottom + 10),
          paddingHorizontal: bare ? 0 : space.screenX,
          gap,
        }}
        showsVerticalScrollIndicator={false}
      >
        {step != null && <SetupHeader step={step} onBack={onBack} />}
        {(title || lead) && (
          <View style={{ gap: far ? 10 : 6 }}>
            {title && (
              <Txt v={far ? 'h1Far' : 'h1'} accessibilityRole="header">
                {title}
              </Txt>
            )}
            {lead && <Txt v={far ? 'leadFar' : 'lead'}>{lead}</Txt>}
          </View>
        )}
        {children}
        {footer && <View style={{ marginTop: 'auto', paddingTop: 8, gap: 14 }}>{footer}</View>}
      </ScrollView>
    </View>
  );
}
