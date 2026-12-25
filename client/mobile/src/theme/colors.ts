export const colors = {
  primary: '#174B3A',
  primaryDark: '#10382C',
  primaryLight: '#E8F1ED',

  secondary: '#C49A45',
  secondaryLight: '#F7F0E2',

  background: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceSecondary: '#F0F4F2',

  text: '#172923',
  textSecondary: '#65756E',
  textMuted: '#94A19B',
  textInverse: '#FFFFFF',

  border: '#E2EAE5',
  divider: '#EDF1EE',

  success: '#23845B',
  successLight: '#E8F5ED',

  warning: '#B7791F',
  warningLight: '#FFF5E5',

  danger: '#C24141',
  dangerLight: '#FDECEC',

  info: '#3478A8',
  infoLight: '#EAF3FA',

  overlay: 'rgba(15, 35, 27, 0.48)',
  transparent: 'transparent',
} as const;

export type ThemeColors = typeof colors;
