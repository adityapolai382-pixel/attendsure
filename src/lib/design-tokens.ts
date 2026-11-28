/**
 * Upasthiti Design Tokens
 * Neo-Brutalist High-Contrast System fused with Odishan motifs.
 */

export const tokens = {
  colors: {
    light: {
      bg: '#FAF7F2',             // Warm off-white parchment paper
      bgCard: '#FFFFFF',         // Crisp clean white card
      bgSubtle: '#F3EFE6',       // Muted beige background
      border: '#111827',         // Sharp neo-brutalist deep black
      textPrimary: '#0F172A',
      textSecondary: '#475569',
      accentMarigold: '#F59E0B', // Marigold yellow/amber
      accentMarigoldLight: '#FEF3C7',
      trustGreen: '#059669',     // Verified trust green
      trustGreenLight: '#D1FAE5',
      alertRed: '#DC2626',       // Flagged anomaly red
      alertRedLight: '#FEE2E2',
      indigoDeep: '#1E1B4B',
      lavenderPill: '#E0E7FF',
    },
    dark: {
      bg: '#0A0E1A',             // Deep midnight indigo
      bgCard: '#131A2D',         // Dark indigo card
      bgSubtle: '#1C253E',       // Raised dark layer
      border: '#E2E8F0',         // High contrast crisp white-slate border
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      accentMarigold: '#FBBF24',
      accentMarigoldLight: '#451A03',
      trustGreen: '#10B981',
      trustGreenLight: '#064E3B',
      alertRed: '#F87171',
      alertRedLight: '#7F1D1D',
      indigoDeep: '#312E81',
      lavenderPill: '#3730A3',
    }
  },
  borders: {
    neo: '2.5px solid',
    neoThin: '1.5px solid',
    neoThick: '3.5px solid',
  },
  shadows: {
    neoSm: '2px 2px 0px 0px #111827',
    neoMd: '4px 4px 0px 0px #111827',
    neoLg: '6px 6px 0px 0px #111827',
    neoXl: '8px 8px 0px 0px #111827',
  },
  spacing: {
    base: '8px',
    cardPadding: '1.5rem',
  },
  motion: {
    fast: '150ms ease-in-out',
    normal: '250ms cubic-bezier(0.16, 1, 0.3, 1)',
    spring: '400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
  }
} as const;

export type ThemeMode = 'light' | 'dark';
export type Locale = 'en' | 'hi' | 'or';
