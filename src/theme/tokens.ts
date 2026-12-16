// Values from docs/design-tokens.json. Keep in sync with DESIGN.md.
export const color = {
  /** Brand colour: hero panels, banners, illustration fills, app icon. Never text. */
  sage: '#A9BFA4',
  /** Soft fills: tiles, info notes, back button, "Good" pills. */
  sageMist: '#E4EBDF',
  /** All main text, primary buttons, sensor nodes, strong emphasis. */
  deepTide: '#1D3550',
  /** "Active": progress, check badges, toggles, step numbers, text links. */
  deepSage: '#4E6B52',
  brushedSteel: '#B9C1C9',
  /** Screen background. */
  beige: '#F4EEE3',
  /** Cards and sheets on top of beige. */
  linen: '#FBF8F2',
  slate: '#4F6680',
  sand: '#E3D9C6',
  sandSoft: '#D9CDB6',
  /** Text on the "Good" pill (on sageMist). */
  sageInk: '#3D5A41',
  white: '#FFFFFF',
} as const;
export const space = { screenX: 24, screenTop: 52, screenBottom: 28, section: 18, tight: 8, cardPad: 14 } as const;
export const radius = { button: 14, card: 16, banner: 20, panel: 24, hero: 36, pill: 999, progress: 3 } as const;
export const size = { frame: [390, 844] as const, backButton: 40, progressBar: 6, node: 30, checkBadge: 22 } as const;

export const font = {
  heading700: 'Manrope_700Bold',
  heading800: 'Manrope_800ExtraBold',
  body400: 'Inter_400Regular',
  body500: 'Inter_500Medium',
  body600: 'Inter_600SemiBold',
  body700: 'Inter_700Bold',
} as const;

export const shadow = {
  card: {
    shadowColor: '#1D3550',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
} as const;
