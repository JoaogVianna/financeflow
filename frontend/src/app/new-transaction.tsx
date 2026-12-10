import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { Action, Busy, Card, Field, Label, Screen, Title } from '../components/ui';
import { useTheme } from '../theme/theme';
import { api } from '../services/api';
import type { Category, TransactionType } from '../types/api';
import { localDateInput } from '../utils/format';
import { parseMoney, validateTransaction } from '../utils/validation';
import { confirmDestructive } from '../utils/confirm';

export default function TransactionForm(){
 const {id}=useLocalSearchParams<{id?:string}>();const {colors}=useTheme();const [categories,setCategories]=useState<Category[]>([]);const [description,setDescription]=useState('');const [amount,setAmount]=useState('');const [type,setType]=useState<TransactionType>('EXPENSE');const [date,setDate]=useState(localDateInput());const [categoryId,setCategoryId]=useState<number|null>(null);const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(Boolean(id));const [error,setError]=useState('');
 useEffect(()=>{void(async()=>{try{const cats=await api.categories();setCategories(cats);if(id){const t=await api.transaction(Number(id));setDescription(t.description);setAmount(String(t.amount));setType(t.type);setDate(t.date);setCategoryId(t.category.id);}}catch(e){setError(e instanceof Error?e.message:'Não foi possível carregar os dados.');}finally{setLoading(false);}})();},[id]);
 const save=async()=>{setError('');const validation=validateTransaction(description,amount,date,categoryId);const parsed=parseMoney(amount);if(validation||parsed===null||categoryId===null){setError(validation??'Confira os dados da movimentação.');return;}setBusy(true);try{const input={description:description.trim(),amount:parsed,type,date,categoryId};if(id)await api.updateTransaction(Number(id),input);else await api.createTransaction(input);router.replace('/transactions');}catch(e){setError(e instanceof Error?e.message:'Não foi possível salvar.');}finally{setBusy(false);}};
 const remove=()=>{if(!id)return;confirmDestructive('Excluir movimentação','Esta ação não pode ser desfeita.',()=>{void(async()=>{setBusy(true);try{await api.deleteTransaction(Number(id));router.replace('/transactions');}catch(e){setError(e instanceof Error?e.message:'Não foi possível excluir.');}finally{setBusy(false);}})();});};
 return <ProtectedScreen><Screen style={{paddingHorizontal:0,paddingTop:0}}><ScrollView contentContainerStyle={{padding:20,gap:16}}><Label style={{color:colors.deep,fontWeight:'700'}} onPress={()=>router.back()}>‹  Voltar</Label><Title>{id?'Editar movimentação':'Nova movimentação'}</Title>{loading?<Busy/>:<>
  <View style={{flexDirection:'row',gap:10}}>{(['EXPENSE','INCOME'] as const).map(v=><Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: type===v }} onPress={()=>setType(v)} style={{flex:1}}><Card style={{alignItems:'center',backgroundColor:type===v?colors.soft:colors.surface,borderColor:type===v?colors.green:colors.line}}><Label style={{color:type===v?colors.deep:colors.text,fontWeight:'700'}}>{v==='INCOME'?'Receita':'Despesa'}</Label></Card></Pressable>)}</View>
  <Field label="Descrição" value={description} onChangeText={setDescription} placeholder="Ex.: mercado, salário" maxLength={150}/><Field label="Valor (R$)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0,00"/><Field label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-01-31"/>
  <Label muted>Categoria</Label><View style={{gap:8}}>{categories.map(c=><Pressable key={c.id} accessibilityRole="button" accessibilityState={{ selected: categoryId===c.id }} onPress={()=>setCategoryId(c.id)}><Card style={{padding:12,backgroundColor:categoryId===c.id?colors.soft:colors.surface,borderColor:categoryId===c.id?colors.green:colors.line}}><Label style={{color:categoryId===c.id?colors.deep:colors.text}}>{c.name}</Label></Card></Pressable>)}</View>
  {categories.length===0?<Card><Label muted>Cadastre uma categoria antes de registrar movimentações.</Label><Action title="Gerenciar categorias" secondary onPress={()=>router.push('/categories')}/></Card>:null}
  {error?<Label style={{color:colors.danger}}>{error}</Label>:null}<Action title={busy?'Salvando…':'Salvar movimentação'} disabled={busy||categories.length===0} onPress={()=>void save()}/>{id?<Action title="Excluir movimentação" secondary disabled={busy} onPress={remove}/>:null}
 </>}</ScrollView></Screen></ProtectedScreen>;
}
