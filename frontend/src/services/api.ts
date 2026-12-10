import type { Balance, Budget, BudgetInput, Category, Goal, GoalContribution, GoalInput, MonthSummary, MonthlyReport, Page, PeriodReport, Transaction, TransactionFilters, TransactionInput, Tokens, User } from '../types/api';

const baseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshInFlight: Promise<Tokens | null> | null = null;
let onSessionExpired: (() => void) | null = null;
let onTokensUpdated: ((tokens: Tokens) => void) | null = null;
const isWeb = typeof window !== 'undefined';
export const setTokens = (access: string | null, refresh: string | null) => { accessToken = access; refreshToken = refresh; };
export const setSessionExpiredHandler = (handler: () => void) => { onSessionExpired = handler; };
export const setTokensUpdatedHandler = (handler: (tokens: Tokens) => void) => { onTokensUpdated = handler; };

export class ApiError extends Error { readonly status: number; constructor(status: number, message: string) { super(message); this.status=status; this.name = 'ApiError'; } }
async function rotate(): Promise<Tokens | null> {
 if (!isWeb && !refreshToken) return null;
 if (!refreshInFlight) {
  const rotateRequest = async () => {
   const headers = new Headers({ 'Content-Type': 'application/json' }); if (isWeb) headers.set('X-Client-Platform', 'web');
   return fetch(`${baseUrl}/api/auth/refresh`, { method: 'POST', headers, credentials: isWeb ? 'include' : 'same-origin', ...(isWeb ? {} : { body: JSON.stringify({ refreshToken }) }) })
    .then(async r => { if (!r.ok) return null; const t = await r.json() as Tokens; setTokens(t.token, t.refreshToken); onTokensUpdated?.(t); return t; }).catch(() => null);
  };
  const shared = isWeb && typeof navigator !== 'undefined' && navigator.locks
   ? navigator.locks.request('financeflow-refresh-token', rotateRequest)
   : rotateRequest();
  refreshInFlight = shared.finally(() => { refreshInFlight = null; });
 }
 return refreshInFlight;
}
export async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
 if (!baseUrl) throw new Error('Configure EXPO_PUBLIC_API_URL no ambiente do Expo.');
 const headers = new Headers(init.headers); headers.set('Accept', 'application/json');
 if (isWeb) headers.set('X-Client-Platform', 'web');
 if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
 if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
 let response: Response;
 try { response = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: isWeb ? 'include' : 'same-origin' }); } catch { throw new Error('Não foi possível conectar à API. Verifique sua conexão e o endereço configurado.'); }
 if (response.status === 401 && retry && !path.startsWith('/api/auth/')) {
  const next = await rotate(); if (next) return request<T>(path, init, false);
  onSessionExpired?.();
 }
 if (!response.ok) { let message = response.status === 401 ? 'Sessão expirada ou credenciais inválidas.' : 'Não foi possível concluir a solicitação.'; try { const problem = await response.json(); message = problem.detail || problem.message || message; } catch {} throw new ApiError(response.status, message); }
 if (response.status === 204) return undefined as T;
 return response.json() as Promise<T>;
}
export const api = {
 login: (email: string, password: string) => request<{token:string;refreshToken:string;expiresInSeconds:number;user:User}>('/api/auth/login', { method:'POST', body:JSON.stringify({email,password}) }, false),
 register: (name:string,email:string,password:string) => request<User>('/api/auth/register',{method:'POST',body:JSON.stringify({name,email,password})},false),
 logout: async () => { const token=refreshToken; if(isWeb||token) await request<void>('/api/auth/logout',{method:'POST',...(isWeb?{}:{body:JSON.stringify({refreshToken:token})})},false); setTokens(null,null); },
 restoreWebSession: async () => { if (!isWeb) return null; const refreshed = await rotate(); if (!refreshed) return null; try { return await request<User>('/api/users/me', {}, false); } catch { setTokens(null,null); return null; } },
 me: () => request<User>('/api/users/me'),
 balance: () => request<Balance>('/api/transactions/balance'),
 transactions: (page=0,size=20,filters:TransactionFilters={}) => {
  const query = new URLSearchParams({page:String(page),size:String(size),sort:'date,desc'});
  if(filters.startDate) query.set('startDate',filters.startDate);
  if(filters.endDate) query.set('endDate',filters.endDate);
  if(filters.categoryId) query.set('categoryId',String(filters.categoryId));
  if(filters.q) query.set('q',filters.q);
  if(filters.type) query.set('type',filters.type);
  if(filters.minAmount!==undefined) query.set('minAmount',String(filters.minAmount));
  if(filters.maxAmount!==undefined) query.set('maxAmount',String(filters.maxAmount));
  return request<Page<Transaction>>(`/api/transactions?${query.toString()}`);
 },
 balanceFor: (startDate:string,endDate:string) => request<Balance>(`/api/transactions/balance?startDate=${startDate}&endDate=${endDate}`),
 createTransaction: (data:TransactionInput) => request<Transaction>('/api/transactions',{method:'POST',body:JSON.stringify(data)}),
 transaction: (id:number) => request<Transaction>(`/api/transactions/${id}`),
 updateTransaction: (id:number,data:TransactionInput) => request<Transaction>(`/api/transactions/${id}`,{method:'PUT',body:JSON.stringify(data)}),
 deleteTransaction: (id:number) => request<void>(`/api/transactions/${id}`,{method:'DELETE'}),
 categories: () => request<Category[]>('/api/categories'),
 createCategory: (name:string,description:string,color='#10B981',icon='tag') => request<Category>('/api/categories',{method:'POST',body:JSON.stringify({name,description,color,icon})}),
 updateCategory: (id:number,name:string,description:string,color='#10B981',icon='tag') => request<Category>(`/api/categories/${id}`,{method:'PUT',body:JSON.stringify({name,description,color,icon})}),
 deleteCategory: (id:number) => request<void>(`/api/categories/${id}`,{method:'DELETE'}),
 report: (year:number,month:number) => request<MonthlyReport>(`/api/reports/monthly?year=${year}&month=${month}`),
 reportPeriod: (startDate:string,endDate:string) => request<PeriodReport>(`/api/reports/period?startDate=${startDate}&endDate=${endDate}`),
 reportHistory: (startMonth:string,endMonth:string) => request<MonthSummary[]>(`/api/reports/history?startMonth=${startMonth}&endMonth=${endMonth}`),
 goals: () => request<Goal[]>('/api/goals'),
 createGoal: (data:GoalInput) => request<Goal>('/api/goals',{method:'POST',body:JSON.stringify(data)}),
 updateGoal: (id:number,data:GoalInput) => request<Goal>(`/api/goals/${id}`,{method:'PUT',body:JSON.stringify(data)}),
 deleteGoal: (id:number) => request<void>(`/api/goals/${id}`,{method:'DELETE'}),
 contributeGoal: (id:number,amount:number,note:string,date?:string) => request<GoalContribution>(`/api/goals/${id}/contributions`,{method:'POST',body:JSON.stringify({amount,note,date})}),
 goalHistory: (id:number) => request<GoalContribution[]>(`/api/goals/${id}/contributions`),
 budgets: (month:string) => request<Budget[]>(`/api/budgets?month=${month}`),
 createBudget: (data:BudgetInput) => request<Budget>('/api/budgets',{method:'POST',body:JSON.stringify(data)}),
 updateBudget: (id:number,data:BudgetInput) => request<Budget>(`/api/budgets/${id}`,{method:'PUT',body:JSON.stringify(data)}),
 deleteBudget: (id:number) => request<void>(`/api/budgets/${id}`,{method:'DELETE'}),
};
