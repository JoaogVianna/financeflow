import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ResponsiveShell } from '../components/ResponsiveShell';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { Action, Card, Label, Screen, Title } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/theme';
import type { ThemeMode } from '../theme/theme';

export default function Profile(){const {user,logout}=useAuth();const {colors,mode,setMode}=useTheme();const [busy,setBusy]=useState(false);const [error,setError]=useState('');const modes:ThemeMode[]=['system','light','dark'];const names:Record<ThemeMode,string>={system:'Sistema',light:'Claro',dark:'Escuro'};
 return <ProtectedScreen><Screen style={{paddingHorizontal:0,paddingTop:0}}><ResponsiveShell><ScrollView contentContainerStyle={{padding:20,gap:16,paddingBottom:20}}><Title>Perfil</Title><Card><View style={{width:54,height:54,borderRadius:18,backgroundColor:colors.soft,alignItems:'center',justifyContent:'center'}}><Label style={{fontSize:23,fontWeight:'800',color:colors.deep}}>{user?.name.charAt(0).toLocaleUpperCase()}</Label></View><Label style={{fontSize:19,fontWeight:'800'}}>{user?.name}</Label><Label muted>{user?.email}</Label></Card>
 <Card><Label style={{fontWeight:'800'}}>Aparência</Label><Label muted>Escolha como o FinanceFlow será exibido.</Label><View style={{flexDirection:'row',gap:8}}>{modes.map(value=><View key={value} style={{flex:1}}><Action title={names[value]} secondary={mode!==value} onPress={()=>setMode(value)}/></View>)}</View></Card>
 <Card><Label style={{fontWeight:'800'}}>Sua conta</Label><Action title="Gerenciar categorias" secondary onPress={()=>router.push('/categories')}/></Card>
 {error?<Label style={{color:colors.danger}}>{error}</Label>:null}<Action title={busy?'Encerrando…':'Sair da conta'} secondary disabled={busy} onPress={()=>{setBusy(true);setError('');void logout().then(()=>router.replace('/login')).catch(e=>setError(e instanceof Error?e.message:'Não foi possível encerrar a sessão. Tente novamente.')).finally(()=>setBusy(false));}}/><Label muted style={{textAlign:'center',fontSize:12}}>FinanceFlow · Controle financeiro pessoal</Label></ScrollView></ResponsiveShell></Screen></ProtectedScreen>;
}
