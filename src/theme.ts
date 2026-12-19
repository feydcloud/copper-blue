import type { TextStyle } from 'react-native';

import type { ThemeAccent } from '@/db/schema';

/** Neutral and status colors, the same in every theme. Accents come from `useTheme`. */
export const colors = {
  surface: '#0B0F14',
  card: '#131922',
  panel: '#171F2B',
  input: '#1E2736',
  raised: '#2A3548',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  textFaint: '#78859B',
  outline: '#1E293B',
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
}

export const themes: Record<ThemeAccent, Theme> = {
  'copper-blue': { label: 'Copper Blue', primary: blue, secondary: copper },
  'seafoam-copper': { label: 'Seafoam Copper', primary: teal, secondary: copper },
  'indigo-teal': { label: 'Indigo Teal', primary: indigo, secondary: teal },
  'emerald-amber': { label: 'Emerald Amber', primary: emerald, secondary: amber },
};

/** Font family names, as registered by the root layout. */
export const fonts = {
  heading: 'Comfortaa_700Bold',
  body: 'Inter_400Regular',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  display: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 40, letterSpacing: -0.4 },
  headlineLg: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 34, letterSpacing: -0.4 },
  headlineMd: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  titleLg: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  titleMd: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 22 },
  bodyMd: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  labelLg: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 20, ...tabular },
  labelMd: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18, ...tabular },
  labelSm: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 16, ...tabular },
  statLg: { fontFamily: fonts.bodyBold, fontSize: 26, lineHeight: 34, ...tabular },
  statMd: { fontFamily: fonts.bodyBold, fontSize: 20, lineHeight: 26, ...tabular },
} as const satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 12, lg: 16, full: 999 } as const;
