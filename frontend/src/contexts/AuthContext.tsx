import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { api, setSessionExpiredHandler, setTokens, setTokensUpdatedHandler } from '../services/api';
import type { User } from '../types/api';

const ACCESS='ff_access', REFRESH='ff_refresh';
type AuthValue={user:User|null;ready:boolean;login:(e:string,p:string)=>Promise<void>;register:(n:string,e:string,p:string)=>Promise<void>;logout:()=>Promise<void>};
const Context=createContext<AuthValue|null>(null);
const web=Platform.OS==='web';
const nativeStore={get:(key:string)=>SecureStore.getItemAsync(key),set:(key:string,value:string)=>SecureStore.setItemAsync(key,value),del:(key:string)=>SecureStore.deleteItemAsync(key)};

export function AuthProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null); const [ready,setReady]=useState(false);
 const clear=async()=>{setTokens(null,null);setUser(null);if(!web)await Promise.all([nativeStore.del(ACCESS),nativeStore.del(REFRESH)]);};
 const persist=async(s:{token:string;refreshToken:string|null;user:User})=>{setTokens(s.token,s.refreshToken);setUser(s.user);if(!web&&s.refreshToken)await Promise.all([nativeStore.set(ACCESS,s.token),nativeStore.set(REFRESH,s.refreshToken)]);};
 useEffect(()=>{
  setSessionExpiredHandler(()=>{void clear();});
  setTokensUpdatedHandler(tokens=>{if(!web&&tokens.refreshToken)void Promise.all([nativeStore.set(ACCESS,tokens.token),nativeStore.set(REFRESH,tokens.refreshToken)]);});
  void(async()=>{try{if(web){const profile=await api.restoreWebSession();if(profile)setUser(profile);}else{const [access,refresh]=await Promise.all([nativeStore.get(ACCESS),nativeStore.get(REFRESH)]);if(access&&refresh){setTokens(access,refresh);const profile=await api.me();setUser(profile);}}}catch{await clear();}finally{setReady(true);}})();
 },[]);
 const value=useMemo<AuthValue>(()=>({user,ready,login:async(email,password)=>{const s=await api.login(email,password);await persist({token:s.token,refreshToken:s.refreshToken,user:s.user});},register:async(name,email,password)=>{await api.register(name,email,password);const s=await api.login(email,password);await persist({token:s.token,refreshToken:s.refreshToken,user:s.user});},logout:async()=>{await api.logout();await clear();}}),[user,ready]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useAuth=()=>{const value=useContext(Context);if(!value)throw new Error('useAuth deve ser usado dentro de AuthProvider');return value;};
