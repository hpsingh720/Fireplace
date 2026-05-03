// ============================================================
// Fireplace App – Design System
// ============================================================

export const Colors = {
  // Primary fire palette
  fire: {
    ember: '#FF6B35',
    flame: '#FF8C42',
    glow: '#FFD166',
    warmWhite: '#FFF8F0',
  },
  // Dark theme (primary)
  dark: {
    background: '#0D0D0D',
    surface: '#1A1A1A',
    surfaceLight: '#2A2A2A',
    border: '#333333',
    text: '#FFFFFF',
    textSecondary: '#A0A0A0',
    textMuted: '#666666',
  },
  // Accents
  accent: {
    success: '#4CAF50',
    error: '#EF5350',
    warning: '#FFB74D',
    info: '#42A5F5',
  },
  // Gradients (as arrays for LinearGradient)
  gradients: {
    fire: ['#FF6B35', '#FF8C42', '#FFD166'],
    darkCard: ['#1A1A1A', '#222222'],
    ember: ['#FF6B35', '#CC4400'],
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const FontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  hero: 40,
} as const;

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
};

export const Shadows = {
  small: {
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  medium: {
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  glow: {
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
};
