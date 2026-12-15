import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { color } from '../theme/tokens';
import { Txt } from './Txt';

/**
 * The Poise "P": arc, bowl+stem, three sensor nodes with a gap ring.
 * The gap is drawn in the background colour (the SVG mask version lives in docs/assets).
 */
export function Mark({ height = 30, ink = color.deepTide, gap = color.poiseBlue }: { height?: number; ink?: string; gap?: string }) {
  const width = (height * 495) / 680;
  return (
    <Svg width={width} height={height} viewBox="35 45 495 680" accessibilityElementsHidden importantForAccessibility="no">
      <G fill="none" stroke={ink} strokeWidth={60}>
        <Path d="M136 148 Q300 20 462 150" />
        <Path d="M462 150 C518 222 515 405 300 436 C210 452 140 455 102 490" />
        <Path d="M102 160 V685" strokeLinecap="round" />
      </G>
      <G fill={ink} stroke={gap} strokeWidth={12}>
        <Circle cx={136} cy={148} r={50} />
        <Circle cx={462} cy={150} r={50} />
        <Circle cx={102} cy={512} r={50} />
      </G>
    </Svg>
  );
}

export function Lockup({ gap = color.poiseBlue }: { gap?: string }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Poise" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Mark height={30} gap={gap} />
      <Txt v="wordmark">POISE</Txt>
    </View>
  );
}
