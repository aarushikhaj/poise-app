import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color } from '../theme/tokens';

/** 2px line icons (Lucide-like), drawn from the reference screens. */
export type IconName =
  | 'battery' | 'shirt' | 'wall' | 'chair' | 'info' | 'speaker' | 'back' | 'check'
  | 'close' | 'bluetooth' | 'refresh' | 'settings' | 'vibrate' | 'bell' | 'moon' | 'bolt' | 'help' | 'chart';

export function Icon({ name, size = 22, stroke = color.deepSage, width = 2 }: { name: IconName; size?: number; stroke?: string; width?: number }) {
  const p = { fill: 'none', stroke, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }} accessibilityElementsHidden importantForAccessibility="no">
      {name === 'battery' && (<><Rect x={3} y={7} width={16} height={10} rx={2} {...p} /><Path d="M22 11v2M7 10v4M11 10v4" {...p} /></>)}
      {name === 'shirt' && <Path d="M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-7 2-8 0z" {...p} />}
      {name === 'wall' && <Path d="M4 3v18M4 7h6M4 12h6M4 17h6M14 5v14" {...p} />}
      {name === 'chair' && <Path d="M7 3v9h10M7 12v9M17 12v9M7 3h3" {...p} />}
      {name === 'info' && (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 11v5M12 8h.01" {...p} /></>)}
      {name === 'help' && (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" {...p} /></>)}
      {name === 'speaker' && <Path d="M4 10v4h4l5 4V6L8 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" {...p} />}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...p} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...p} />}
      {name === 'bluetooth' && <Path d="M7 7l10 10-5 4V3l5 4L7 17" {...p} />}
      {name === 'refresh' && <Path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" {...p} />}
      {name === 'settings' && (<><Circle cx={12} cy={12} r={3} {...p} /><Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" {...p} /></>)}
      {name === 'vibrate' && (<><Rect x={8} y={4} width={8} height={16} rx={2} {...p} /><Path d="M4 8v8M20 8v8M1.5 10v4M22.5 10v4" {...p} /></>)}
      {name === 'bell' && <Path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" {...p} />}
      {name === 'moon' && <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" {...p} />}
      {name === 'chart' && <Path d="M4 20h16M7 16v-5M12 16V7M17 16v-3" {...p} />}
      {name === 'bolt' && <Path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" {...p} />}
    </Svg>
  );
}
