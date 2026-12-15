import Svg, { Path, Rect } from 'react-native-svg';
import { color } from '../theme/tokens';

/** Upside-down pod → flipped pod with arrow pointing up. */
export function FlipDiagram() {
  return (
    <Svg width={64} height={48} viewBox="0 0 64 48" accessibilityElementsHidden importantForAccessibility="no">
      <Rect x={4} y={10} width={22} height={28} rx={5} fill={color.poiseBlue} stroke={color.deepTide} strokeWidth={2} />
      <Path d="M15 31V17M10 22l5-5 5 5" fill="none" stroke={color.deepTide} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" transform="rotate(180 15 24)" />
      <Path d="M30 18 Q36 10 42 18" fill="none" stroke={color.steadyBlue} strokeWidth={2} strokeLinecap="round" />
      <Path d="M39 15l3 3-4 1" fill="none" stroke={color.steadyBlue} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={38} y={10} width={22} height={28} rx={5} fill={color.poiseBlue} stroke={color.deepTide} strokeWidth={2} />
      <Path d="M49 31V17M44 22l5-5 5 5" fill="none" stroke={color.deepTide} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
