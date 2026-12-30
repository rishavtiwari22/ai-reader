/** The website's Tailwind colours (zinc and indigo) as named roles. */
const light = {
  background: '#ffffff',
  surface: '#ffffff',
  pressed: '#f4f4f5',
  border: '#e4e4e7',
  text: '#18181b',
  textMuted: '#71717a',
  placeholder: '#71717a',
  accent: '#4f46e5',
  accentPressed: '#4338ca',
  accentText: '#4f46e5',
  onAccent: '#ffffff',
  danger: '#dc2626',
  success: { background: '#ecfdf5', border: '#a7f3d0', text: '#064e3b', icon: '#059669' },
  warning: { background: '#fffbeb', border: '#fcd34d', text: '#78350f', icon: '#b45309' },
  error: { background: '#fef2f2', border: '#fca5a5', text: '#7f1d1d', icon: '#dc2626' },
  info: { background: '#eef2ff', border: '#c7d2fe', text: '#312e81', icon: '#4f46e5' },
};

export type Colors = typeof light;

const dark: Colors = {
  background: '#09090b',
  surface: '#18181b',
  pressed: '#27272a',
  border: '#27272a',
  text: '#f4f4f5',
  textMuted: '#a1a1aa',
  placeholder: '#a1a1aa',
  accent: '#4f46e5',
  accentPressed: '#4338ca',
  accentText: '#818cf8',
  onAccent: '#ffffff',
  danger: '#f87171',
  success: { background: '#0a1f1a', border: '#0f4a38', text: '#a7f3d0', icon: '#34d399' },
  warning: { background: '#21180b', border: '#543a0c', text: '#fde68a', icon: '#fbbf24' },
  error: { background: '#200f11', border: '#532020', text: '#fecaca', icon: '#f87171' },
  info: { background: '#131327', border: '#2b2d63', text: '#c7d2fe', icon: '#818cf8' },
};

export const palettes = { light, dark };

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  mono: 'monospace',
};

/** Smallest comfortable touch target on Android, in dp. */
export const TOUCH = 48;
