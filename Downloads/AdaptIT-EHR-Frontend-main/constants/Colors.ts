const light = {
  // Surfaces
  background: '#F3F7FC',   // page bg
  card: '#FFFFFF',
  sidebar: '#E9F1FF',

  // Brand blues (match your cards/chips/buttons)
  primary: '#3A6BB7',      // buttons, active pill
  primaryDark: '#2A56A0',
  primarySoft: '#EFF4FF',  // pale blue fills

  // Lines
  border: '#E3EBFA',

  // Text
  text: '#1E293B',         // titles
  textMuted: '#74819A',    // subtitles, hints
  link: '#1D4ED8',

  // States
  success: '#22C55E',
  successSoft: '#EAFBEF',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#2563EB',
  disabled: '#A7B0C2',

  // Inputs
  inputBg: '#FFFFFF',
  inputPlaceholder: '#A1A8B6',

  // Subtle shadow used across cards
  shadow: 'rgba(17, 24, 39, 0.08)',
};

const dark = { ...light }; // unused while we force light

export const Colors = { light, dark };
export type ColorKey = keyof typeof light;
