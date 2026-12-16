import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Icon } from '../components/Icon';
import { Mark } from '../components/Logo';
import { Txt } from '../components/Txt';
import { DebugPanel } from '../debug/DebugPanel';
import { color, font } from '../theme/tokens';

const W = 390;
const H = 844;

/**
 * On a wide browser: the app sits in a 390×844 phone frame with the demo controls beside it.
 * On a phone (or native): the app is full screen and the controls open from a small tab.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const wide = Platform.OS === 'web' && width >= 820;

  if (!wide) {
    return (
      <View style={{ flex: 1, backgroundColor: color.beige }}>
        {children}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open demo controls"
          onPress={() => setOpen(true)}
          style={{ position: 'absolute', top: Platform.OS === 'web' ? 10 : 44, alignSelf: 'center', flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: color.sageMist, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12, opacity: 0.92 }}
        >
          <Icon name="bolt" size={14} />
          <Txt v="small" style={{ fontFamily: font.body600, color: color.sageInk }}>
            Demo controls
          </Txt>
        </Pressable>
        {open && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: color.beige, zIndex: 50 }}>
            <DebugPanel onClose={() => setOpen(false)} />
          </View>
        )}
      </View>
    );
  }

  const scale = Math.min(1, (height - 48) / (H + 24));
  return (
    <View style={{ flex: 1, backgroundColor: color.sageMist, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 40, padding: 24 }}>
      <View style={{ width: 230, gap: 14, display: width >= 1180 ? 'flex' : 'none' }}>
        <Mark height={44} gap={color.sageMist} />
        <Txt style={{ fontFamily: font.heading800, fontSize: 30, lineHeight: 34, color: color.deepTide }}>Poise setup, interactive prototype</Txt>
        <Txt v="lead">The full 10-step setup and calibration flow, with simulated sensors. Turn your sound on: steps 6 to 9 talk you through it.</Txt>
        <Txt v="small">Use the demo controls to trigger each sensor and calibration state.</Txt>
      </View>
      <View style={{ width: (W + 24) * scale, height: (H + 24) * scale }}>
        <View
          style={{
            width: W + 24,
            height: H + 24,
            padding: 12,
            borderRadius: 56,
            backgroundColor: color.deepTide,
            transform: [{ scale }],
            transformOrigin: 'top left',
            shadowColor: color.deepTide,
            shadowOpacity: 0.25,
            shadowRadius: 40,
            shadowOffset: { width: 0, height: 20 },
          }}
        >
          <View style={{ width: W, height: H, borderRadius: 44, overflow: 'hidden', backgroundColor: color.beige }}>{children}</View>
        </View>
      </View>
      <View style={{ width: 340, height: Math.min(H * scale + 24 * scale, height - 48), backgroundColor: color.linen, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: color.sand }}>
        <ScrollView>
          <DebugPanel />
        </ScrollView>
      </View>
    </View>
  );
}
