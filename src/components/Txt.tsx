import { Text, type TextProps, type TextStyle } from 'react-native';
import { color, font } from '../theme/tokens';

const variants = {
  h1: { fontFamily: font.heading800, fontSize: 28, lineHeight: 32, color: color.deepTide },
  /** Hands-free screens: readable from about 6 ft. */
  h1Far: { fontFamily: font.heading800, fontSize: 34, lineHeight: 38, color: color.deepTide, textAlign: 'center' },
  h2: { fontFamily: font.heading800, fontSize: 22, lineHeight: 27, color: color.deepTide },
  wordmark: { fontFamily: font.heading700, fontSize: 18, letterSpacing: 3.2, color: color.deepTide },
  body: { fontFamily: font.body400, fontSize: 15, lineHeight: 22, color: color.deepTide },
  lead: { fontFamily: font.body400, fontSize: 15, lineHeight: 22, color: color.slate },
  leadFar: { fontFamily: font.body500, fontSize: 19, lineHeight: 26, color: color.slate, textAlign: 'center' },
  label: { fontFamily: font.body600, fontSize: 15, lineHeight: 20, color: color.deepTide },
  labelSm: { fontFamily: font.body600, fontSize: 14, lineHeight: 19, color: color.deepTide },
  button: { fontFamily: font.body600, fontSize: 16, lineHeight: 20 },
  meta: { fontFamily: font.body600, fontSize: 13, lineHeight: 18, color: color.slate },
  note: { fontFamily: font.body400, fontSize: 13, lineHeight: 19, color: color.deepTide },
  small: { fontFamily: font.body400, fontSize: 12, lineHeight: 16, color: color.slate },
  overline: {
    fontFamily: font.body700,
    fontSize: 12,
    letterSpacing: 1.44,
    textTransform: 'uppercase',
    color: color.slate,
  },
} satisfies Record<string, TextStyle>;

export type TxtVariant = keyof typeof variants;

export function Txt({ v = 'body', style, ...rest }: TextProps & { v?: TxtVariant }) {
  return <Text {...rest} style={[variants[v], style]} />;
}
