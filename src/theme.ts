import type { TextStyle } from 'react-native';

import type { ThemeAccent } from '@/db/schema';

/**
 * Neutral and status colors, the same in every theme. Accents come from `useTheme`.
 * `card`, `panel`, `input` and `outline` are see-through, so the glow behind the screen tints them.
 * Anything that floats over content needs `raised` or the theme's `surface` instead.
 */
export const colors = {
  surface: '#14121C',
  card: 'rgba(255, 255, 255, 0.07)',
  panel: 'rgba(255, 255, 255, 0.06)',
  input: 'rgba(255, 255, 255, 0.10)',
  raised: '#4A4366',
  text: '#F7F5FC',
  textMuted: '#BDB7CC',
  textFaint: '#9A93AD',
  outline: 'rgba(255, 255, 255, 0.10)',
  outlineStrong: 'rgba(255, 255, 255, 0.24)',
  success: '#26C289',
  successContainer: '#0B2E22',
  onSuccessContainer: '#BEFFDB',
  error: '#EF4444',
  errorContainer: '#451A1A',
  onErrorContainer: '#FECACA',
} as const;

export interface Accent {
  base: string;
  bright: string;
  /** Text and icons on top of `base`. */
  on: string;
  container: string;
  onContainer: string;
}

const violet: Accent = {
  base: '#B79CFF',
  bright: '#CDBBFF',
  on: '#1B0B45',
  container: '#3A2A70',
  onContainer: '#ECE5FF',
};
const coral: Accent = {
  base: '#FF9C94',
  bright: '#FFBDB6',
  on: '#3D0B12',
  container: '#552838',
  onContainer: '#FFE1DD',
};
const blue: Accent = {
  base: '#3B82F6',
  bright: '#60A5FA',
  on: '#061224',
  container: '#162C52',
  onContainer: '#DBEAFE',
};
const copper: Accent = {
  base: '#C8754B',
  bright: '#E09A74',
  on: '#0B0F14',
  container: '#3A2318',
  onContainer: '#F6D3C1',
};
const teal: Accent = {
  base: '#25BFAD',
  bright: '#4FDBC8',
  on: '#00201C',
  container: '#0B332E',
  onContainer: '#B4FFF1',
};
const indigo: Accent = {
  base: '#7C87F3',
  bright: '#9BA4FF',
  on: '#000767',
  container: '#1B214A',
  onContainer: '#E0E0FF',
};
const emerald: Accent = {
  base: '#26C289',
  bright: '#4EDEA3',
  on: '#002113',
  container: '#0B2E22',
  onContainer: '#BEFFDB',
};
const amber: Accent = {
  base: '#EE9800',
  bright: '#FFB84D',
  on: '#2A1700',
  container: '#33220B',
  onContainer: '#FFEEDE',
};

export interface Theme {
  label: string;
  /** Actions, primary muscles and muscles worked this week. */
  primary: Accent;
  /** PRs, streaks, secondary muscles and muscles worked today. */
  secondary: Accent;
  /** The corner light, the wash under it, and the page color from top (`surface`) to bottom (`lift`). */
  glow: { light: string; wash: string; surface: string; lift: string };
  /** The two ends of the gradient on art cards and tiles, dark then light. White text goes on it. */
  art: [string, string];
}

export const themes: Record<ThemeAccent, Theme> = {
  'violet-glow': {
    label: 'Violet Glow',
    primary: violet,
    secondary: coral,
    glow: { light: '#B98CF5', wash: '#35245F', surface: '#14121C', lift: '#282439' },
    art: ['#4A2F8A', '#7C55C4'],
  },
  'copper-blue': {
    label: 'Copper Blue',
    primary: blue,
    secondary: copper,
    glow: { light: '#5B9DFF', wash: '#142F5A', surface: '#0E131C', lift: '#1D2739' },
    art: ['#1D437F', '#3A71C4'],
  },
  'seafoam-copper': {
    label: 'Seafoam Copper',
    primary: teal,
    secondary: copper,
    glow: { light: '#4FDBC8', wash: '#0F3F3A', surface: '#0C1615', lift: '#1A2E2C' },
    art: ['#0E514A', '#1C8075'],
  },
  'indigo-teal': {
    label: 'Indigo Teal',
    primary: indigo,
    secondary: teal,
    glow: { light: '#8A94FF', wash: '#222A62', surface: '#10111E', lift: '#22253D' },
    art: ['#30398C', '#5660C8'],
  },
  'emerald-amber': {
    label: 'Emerald Amber',
    primary: emerald,
    secondary: amber,
    glow: { light: '#C9DE3A', wash: '#0F4431', surface: '#0B1510', lift: '#192E24' },
    art: ['#0E5238', '#1D8059'],
  },
};

/** Font family names, as registered by the root layout. */
export const fonts = {
  light: 'Outfit_300Light',
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
} as const;

const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  display: { fontFamily: fonts.medium, fontSize: 32, lineHeight: 40, letterSpacing: -0.4 },
  headlineLg: { fontFamily: fonts.medium, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  headlineMd: { fontFamily: fonts.medium, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  titleLg: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 24 },
  titleMd: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  bodyMd: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  labelLg: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, ...tabular },
  labelMd: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 18, ...tabular },
  labelSm: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 16, ...tabular },
  statLg: {
    fontFamily: fonts.light,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.2,
    ...tabular,
  },
  statMd: {
    fontFamily: fonts.medium,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    ...tabular,
  },
} as const satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 10, md: 16, lg: 22, full: 999 } as const;
