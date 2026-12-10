export type TransactionType = 'INCOME' | 'EXPENSE';
export interface User { id: number; name: string; email: string }
export interface Category { id: number; name: string; description: string | null; color: string; icon: string }
export interface Transaction { id: number; description: string; amount: number; type: TransactionType; date: string; category: Category }
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; first: boolean; last: boolean }
export interface Balance { startDate: string | null; endDate: string | null; totalIncome: number; totalExpense: number; balance: number }
export interface CategorySummary { categoryId: number; categoryName: string; income: number; expense: number; balance: number }
export interface MonthlyReport { year: number; month: number; startDate: string; endDate: string; totalIncome: number; totalExpense: number; balance: number; categories: CategorySummary[] }
export interface Session { token: string; refreshToken: string | null; expiresInSeconds: number; user: User }
export interface Tokens { token: string; refreshToken: string | null; expiresInSeconds: number }
export interface TransactionInput { description: string; amount: number; type: TransactionType; date: string; categoryId: number }
export interface TransactionFilters { startDate?: string; endDate?: string; categoryId?: number; q?: string; type?: TransactionType; minAmount?: number; maxAmount?: number }
export interface GoalInput { name: string; description: string; targetAmount: number; dueDate: string | null }
export interface Goal { id: number; name: string; description: string | null; targetAmount: number; currentAmount: number; remainingAmount: number; progressPercent: number; dueDate: string | null; completed: boolean; virtualReserve: boolean }
export interface GoalContribution { id: number; amount: number; date: string; note: string | null }
export interface BudgetInput { categoryId: number; month: string; limitAmount: number }
export interface Budget { id: number; categoryId: number; categoryName: string; categoryColor: string; categoryIcon: string; month: string; limitAmount: number; spentAmount: number; remainingAmount: number; percentUsed: number; nearLimit: boolean; overLimit: boolean }
export interface PeriodReport { startDate: string; endDate: string; totalIncome: number; totalExpense: number; balance: number; categories: CategorySummary[] }
export interface MonthSummary { month: string; income: number; expense: number; balance: number }
