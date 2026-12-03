export type WalletType = 'bank' | 'ewallet' | 'cash' | 'savings';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  color: string;
  accountNumber?: string;
}

export type CategoryType = 'expense' | 'income';

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  keywords?: string[]; // For smart auto-categorization during CSV/Excel import
  subTags?: string[]; // Quick sub-tags shown in QuickAddModal
}

export type TransactionType = 'expense' | 'income' | 'transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  fee?: number; // Optional transfer admin fee
  date: string; // YYYY-MM-DD
  walletId: string;
  toWalletId?: string; // Required when type === 'transfer'
  categoryId?: string; // Required when type === 'expense' | 'income'
  note: string;
  recurringId?: string;
  goalId?: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string; // YYYY-MM
  limit: number;
}

export type RecurrenceFrequency = 'monthly' | 'weekly' | 'yearly';

export interface RecurringBill {
  id: string;
  name: string;
  type: 'expense' | 'income';
  amount: number;
  categoryId: string;
  walletId: string;
  dueDay: number; // 1-31
  frequency: RecurrenceFrequency;
  paidMonths: string[]; // Array of YYYY-MM strings when paid/recorded
  active: boolean;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string; // YYYY-MM-DD
  color: string;
  icon: string;
  walletId?: string;
}

export interface QuickTemplate {
  id: string;
  name: string;
  type: 'expense' | 'income';
  amount: number;
  walletId: string;
  categoryId: string;
  note: string;
}

export interface DebtRecord {
  id: string;
  kind: 'receivable' | 'payable'; // receivable = piutang (orang utang ke kita), payable = utang kita
  person: string;
  amount: number;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  note: string;
  settled: boolean;
  settledAt?: string;
}

export type TrackingMode = 'expense_only' | 'full_cashflow';

export interface FinanceState {
  version: number;
  isDemoData: boolean;
  privacyMode: boolean;
  darkMode: boolean;
  trackingMode?: TrackingMode;
  paydayStartDay?: number; // 1-28, default 1
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringBills: RecurringBill[];
  goals: SavingsGoal[];
  templates?: QuickTemplate[];
  debts?: DebtRecord[];
}

export type NavTab =
  | 'dashboard'
  | 'transactions'
  | 'wallets'
  | 'budgets'
  | 'recurring'
  | 'goals'
  | 'debts'
  | 'analytics'
  | 'settings';
