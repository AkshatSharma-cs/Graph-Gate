/**
 * GraphGate CI — Central Design Tokens
 * Clean, flat, enterprise developer-tool aesthetic (GitHub Security / Linear).
 */

export const tokens = {
  colors: {
    // Canvas & Surfaces
    canvas: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceSubtle: '#F9FAFB',
    surfaceHover: '#F3F4F6',
    surfaceActive: '#F3F4F6',

    // Text & Content
    textPrimary: '#111827',
    textSecondary: '#4B5563',
    textMuted: '#6B7280',
    textInverse: '#FFFFFF',

    // Structural Borders
    border: '#E5E7EB',
    borderSubtle: '#E5E7EB',
    borderStrong: '#D1D5DB',

    // Primary Interactive Accent (Neutral Ink)
    brand: '#111827',
    brandHover: '#1F2937',
    brandSubtle: '#F3F4F6',
    brandBorder: '#D1D5DB',

    // Semantic Status Tokens (Color reserved for Blocked / Critical states)
    risk: {
      base: '#B91C1C',
      subtle: '#FEF2F2',
      border: '#FECACA',
      text: '#B91C1C',
    },
    neutral: {
      base: '#9CA3AF',
      subtle: '#F3F4F6',
      border: '#E5E7EB',
      text: '#4B5563',
    },
  },

  radii: {
    xs: '4px',
    sm: '4px',
    md: '4px',
    lg: '4px',
  },

  typography: {
    fontSans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontMono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  },
} as const;
