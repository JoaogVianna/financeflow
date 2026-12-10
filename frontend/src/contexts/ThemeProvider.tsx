import * as SecureStore from 'expo-secure-store';
import { Platform, useColorScheme } from 'react-native';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { palettes, ThemeContext, type ThemeMode } from '../theme/theme';
const storage={get:()=>{try{return Platform.OS==='web'?Promise.resolve(sessionStorage.getItem('ff_theme')):SecureStore.getItemAsync('ff_theme');}catch{return Promise.resolve(null);}},set:(v:string)=>{try{return Platform.OS==='web'?Promise.resolve(sessionStorage.setItem('ff_theme',v)):SecureStore.setItemAsync('ff_theme',v);}catch{return Promise.resolve();}}};
export function AppThemeProvider({children}:{children:ReactNode}) { const system=useColorScheme();const [mode,setMode]=useState<ThemeMode>('system');
 useEffect(()=>{void storage.get().then(v=>{if(v==='light'||v==='dark'||v==='system')setMode(v);});},[]);
 const update=(next:ThemeMode)=>{setMode(next);void storage.set(next);};const colors=mode==='system'?(system==='dark'?palettes.dark:palettes.light):palettes[mode];
 const value=useMemo(()=>({mode,setMode:update,colors}),[mode,colors]);return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>; }
