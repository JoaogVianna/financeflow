import { router, usePathname } from 'expo-router';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/theme';
import { BottomNav } from './BottomNav';
import { Action, Label } from './ui';
import type { ReactNode } from 'react';
import { BrandWordmark } from './BrandMark';

const links=[['/home','Início','⌂'],['/transactions','Movimentações','⇄'],['/reports','Relatórios','▥'],['/goals','Metas','◎'],['/budgets','Orçamentos','▤'],['/categories','Categorias','◇'],['/profile','Perfil','◉']] as const;
export function ResponsiveShell({children}:{children:ReactNode}){
 const {width}=useWindowDimensions();const desktop=Platform.OS==='web'&&width>=900;const {colors}=useTheme();const {user}=useAuth();const active=usePathname();
 if(!desktop)return <View style={{flex:1}}>{children}<BottomNav/></View>;
 return <View style={{flex:1,flexDirection:'row',backgroundColor:colors.bg}}><View style={{width:248,paddingHorizontal:20,paddingVertical:24,backgroundColor:colors.surface,borderRightWidth:1,borderColor:colors.line,gap:22}}><View style={{gap:6}}><BrandWordmark compact/><Label muted style={{fontSize:12,marginLeft:46}}>Finanças em equilíbrio</Label></View><Action title="＋ Nova movimentação" onPress={()=>router.push('/new-transaction')}/><View style={{gap:6}}>{links.map(([path,title,icon])=>{const selected=active===path;return <Pressable key={path} accessibilityRole="link" accessibilityState={{selected}} onPress={()=>router.replace(path)} style={{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:12,paddingVertical:11,borderRadius:12,backgroundColor:selected?colors.soft:'transparent'}}><Label style={{fontSize:18,color:selected?colors.deep:colors.muted}}>{icon}</Label><Label style={{fontWeight:selected?'800':'600',color:selected?colors.deep:colors.text}}>{title}</Label></Pressable>;})}</View><View style={{flex:1}}/><Pressable onPress={()=>router.replace('/profile')} accessibilityRole="link" style={{paddingVertical:12,borderTopWidth:1,borderColor:colors.line}}><Label style={{fontWeight:'700'}}>{user?.name??'Perfil'}</Label><Label muted style={{fontSize:12}}>{user?.email}</Label></Pressable></View><View style={{flex:1,alignItems:'center'}}><View style={{flex:1,width:'100%',maxWidth:1280}}>{children}</View></View></View>;
}
