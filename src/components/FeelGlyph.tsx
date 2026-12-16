import Svg, { Circle, Path } from 'react-native-svg';
import type { Feel } from '../state/app';

/**
 * A small upper-body figure for each answer to "How's your back today?".
 * Shape carries the meaning (relaxed, level, hunched, a sore spot), so colour is never the only cue.
 */
export function FeelGlyph({ feel, size = 48, ink }: { feel: Feel; size?: number; ink: string }) {
  const p = { fill: 'none', stroke: ink, strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={24} cy={9} r={5} {...p} />
      {feel === 'easy' && (
        <>
          <Path d="M12 22 Q24 16 36 22" {...p} />
          <Path d="M24 17 C25.5 25 22.5 33 24 43" {...p} />
          <Path d="M6 30 q3 -3 6 0 M36 30 q3 -3 6 0" {...p} strokeWidth={2} />
        </>
      )}
      {feel === 'okay' && (
        <>
          <Path d="M12 19 L36 19" {...p} />
          <Path d="M24 17 C25 25 23 33 24 43" {...p} />
        </>
      )}
      {feel === 'stiff' && (
        <>
          <Path d="M11 15 L24 19 L37 15" {...p} />
          <Path d="M24 19 L24 43" {...p} />
          <Path d="M7 10 l3 3 M41 10 l-3 3 M6 17 h3 M42 17 h-3" {...p} strokeWidth={2} />
        </>
      )}
      {feel === 'sore' && (
        <>
          <Path d="M12 20 Q24 17 36 20" {...p} />
          <Path d="M24 17 C26 25 22 31 24 43" {...p} />
          <Circle cx={24} cy={34} r={3.2} fill={ink} />
          <Path d="M16 34 h-3 M32 34 h3 M18 28 l-2 -2 M30 28 l2 -2 M18 40 l-2 2 M30 40 l2 2" {...p} strokeWidth={2} />
        </>
      )}
    </Svg>
  );
}
