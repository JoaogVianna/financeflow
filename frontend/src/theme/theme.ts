import { createContext, useContext } from 'react';
export type ThemeMode = 'light' | 'dark' | 'system';
export interface Palette { bg:string; surface:string; text:string; muted:string; line:string; green:string; deep:string; danger:string; soft:string }
export const palettes: Record<'light'|'dark',Palette> = {
 light: { bg: '#F5F7F6', surface: '#FFFFFF', text: '#13251D', muted: '#64756D', line: '#E2EAE5', green: '#10B981', deep: '#047857', danger: '#EF4444', soft: '#E7F8F1' },
 dark: { bg: '#101815', surface: '#18251F', text: '#F3F8F5', muted: '#94A3B8', line: '#293A32', green: '#10B981', deep: '#047857', danger: '#F87171', soft: '#18382C' },
};
export const ThemeContext = createContext<{ mode: ThemeMode; setMode: (mode: ThemeMode) => void; colors: Palette }>({ mode: 'system', setMode: () => undefined, colors: palettes.light });
export const useTheme = () => useContext(ThemeContext);
