import { createContext, useContext } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Palette {
  bg: string;
  surface: string;
  card: string;
  text: string;
  muted: string;
  line: string;
  green: string;
  accent: string;
  deep: string;
  danger: string;
  soft: string;
  warning: string;
}

export const palettes: Record<'light' | 'dark', Palette> = {
  light: {
    bg: '#F4F7F5',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    text: '#14251E',
    muted: '#52675E',
    line: '#DEE8E2',
    green: '#047857',
    accent: '#059669',
    deep: '#047857',
    danger: '#DC4C4C',
    soft: '#E6F5ED',
    warning: '#B7791F',
  },
  dark: {
    bg: '#0D1412',
    surface: '#151F1B',
    card: '#1A2721',
    text: '#F8FAFC',
    muted: '#A3B1AC',
    line: '#293831',
    green: '#10B981',
    accent: '#34D399',
    deep: '#34D399',
    danger: '#F87171',
    soft: '#15352A',
    warning: '#FBBF24',
  },
};

export const ThemeContext = createContext<{
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  colors: Palette;
}>({ mode: 'system', setMode: () => undefined, colors: palettes.light });

export const useTheme = () => useContext(ThemeContext);
