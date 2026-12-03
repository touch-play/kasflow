import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Budget,
  Category,
  DebtRecord,
  FinanceState,
  QuickTemplate,
  RecurringBill,
  SavingsGoal,
  TrackingMode,
  Transaction,
  Wallet,
} from '../types/finance';
import { createDemoState, createEmptyState } from '../data/defaults';
import {
  generateId,
  getCycleDateRange,
  getCurrentMonthKey,
  getTodayISO,
  isDateInCycle,
  shiftMonthKey,
} from '../utils/format';

const STORAGE_KEY = 'kasflow_finance_state_v1';

interface FinanceContextValue {
  state: FinanceState;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  walletBalances: Record<string, number>;
  walletMonthlyExpense: Record<string, number>;
  totalNetWorth: number;
  totalMonthlyBudgetLimit: number;
  monthlyStats: {
    income: number;
    expense: number;
    net: number;
    savingsRate: number;
  };
  monthlyReport: {
    prevExpense: number;
    prevExpenseSameDay: number;
    expenseDeltaPct: number | null;
    expenseDeltaSameDayPct: number | null;
    avgDailyExpense: number;
    projectedMonthEndExpense: number;
    highestDay: { date: string; amount: number } | null;
    elapsedDays: number;
    totalDays: number;
    cycleLabel: string;
  };
  financialHealth: {
    mode: TrackingMode;
    score: number;
    status: 'Sangat Sehat' | 'Cukup Baik' | 'Perlu Perhatian';
    pillars: {
      savingsScore: number;
      emergencyScore: number;
      emergencyMonths: number;
      debtScore: number;
      budgetScore: number;
      budgetsWithinLimit: number;
      budgetsTotal: number;
      trendScore: number;
      consistencyScore: number;
    };
    advice: string;
  };
  streakStats: {
    currentStreak: number;
    activeDays: number;
  };
  togglePrivacyMode: () => void;
  toggleDarkMode: () => void;
  setTrackingMode: (mode: TrackingMode) => void;
  setPaydayStartDay: (day: number) => void;

  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  addTransactionsBulk: (txs: Omit<Transaction, 'id' | 'createdAt'>[]) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  // Wallets
  addWallet: (wallet: Omit<Wallet, 'id'>) => void;
  updateWallet: (id: string, updates: Partial<Wallet>) => void;
  deleteWallet: (id: string) => void;
  reconcileWalletBalance: (walletId: string, actualBalance: number) => void;

  // Categories
  addCategory: (cat: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;

  // Budgets
  upsertBudget: (categoryId: string, month: string, limit: number) => void;
  deleteBudget: (id: string) => void;
  copyBudgetsFromPreviousMonth: (targetMonth: string) => number;

  // Recurring Bills
  addRecurringBill: (bill: Omit<RecurringBill, 'id' | 'paidMonths'>) => void;
  updateRecurringBill: (id: string, updates: Partial<RecurringBill>) => void;
  deleteRecurringBill: (id: string) => void;
  payRecurringBill: (billId: string, monthKey: string) => void;

  // Savings Goals
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteGoal: (id: string) => void;
  contributeToGoal: (goalId: string, amount: number, fromWalletId: string, recordAsTransfer?: boolean) => void;

  // Templates
  addTemplate: (tpl: Omit<QuickTemplate, 'id'>) => void;
  deleteTemplate: (id: string) => void;

  // Debts & Receivables
  addDebt: (debt: Omit<DebtRecord, 'id' | 'settled'>) => void;
  settleDebt: (debtId: string, walletId?: string) => void;
  deleteDebt: (id: string) => void;

  // Data Management
  exportBackupJSON: () => string;
  importBackupJSON: (jsonStr: string) => { ok: boolean; error?: string };
  startFreshEmpty: () => void;
  loadDemoData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function loadInitialState(): FinanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FinanceState;
      if (parsed && Array.isArray(parsed.wallets) && Array.isArray(parsed.transactions)) {
        return {
          ...parsed,
          trackingMode: parsed.trackingMode || 'expense_only',
          templates: Array.isArray(parsed.templates) ? parsed.templates : [],
          debts: Array.isArray(parsed.debts) ? parsed.debts : [],
        };
      }
    }
  } catch {
    // Fallback to demo state
  }
  return createDemoState();
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FinanceState>(loadInitialState);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist KasFlow state:', err);
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const walletBalances = useMemo(() => {
    const balances: Record<string, number> = {};
    for (const w of state.wallets) {
      balances[w.id] = w.initialBalance;
    }
    for (const tx of state.transactions) {
      if (tx.type === 'income') {
        balances[tx.walletId] = (balances[tx.walletId] ?? 0) + tx.amount;
      } else if (tx.type === 'expense') {
        balances[tx.walletId] = (balances[tx.walletId] ?? 0) - tx.amount;
      } else if (tx.type === 'transfer') {
        balances[tx.walletId] = (balances[tx.walletId] ?? 0) - tx.amount - (tx.fee || 0);
        if (tx.toWalletId) {
          balances[tx.toWalletId] = (balances[tx.toWalletId] ?? 0) + tx.amount;
        }
      }
    }
    return balances;
  }, [state.wallets, state.transactions]);

  const totalNetWorth = useMemo(
    () => Object.values(walletBalances).reduce((sum, v) => sum + v, 0),
    [walletBalances]
  );

  const paydayStartDay = state.paydayStartDay || 1;
  const trackingMode: TrackingMode = state.trackingMode || 'expense_only';

  const walletMonthlyExpense = useMemo(() => {
    const map: Record<string, number> = {};
    for (const w of state.wallets) map[w.id] = 0;
    for (const tx of state.transactions) {
      if (!isDateInCycle(tx.date, selectedMonth, paydayStartDay)) continue;
      if (tx.type === 'expense') {
        map[tx.walletId] = (map[tx.walletId] ?? 0) + tx.amount;
      } else if (tx.type === 'transfer' && tx.fee) {
        map[tx.walletId] = (map[tx.walletId] ?? 0) + tx.fee;
      }
    }
    return map;
  }, [state.wallets, state.transactions, selectedMonth, paydayStartDay]);

  const totalMonthlyBudgetLimit = useMemo(
    () =>
      state.budgets
        .filter((b) => b.month === selectedMonth)
        .reduce((sum, b) => sum + b.limit, 0),
    [state.budgets, selectedMonth]
  );

  const monthlyStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of state.transactions) {
      if (!isDateInCycle(tx.date, selectedMonth, paydayStartDay)) continue;
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
      else if (tx.type === 'transfer' && tx.fee) expense += tx.fee;
    }
    const net = income - expense;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
    return { income, expense, net, savingsRate };
  }, [state.transactions, selectedMonth, paydayStartDay]);

  const monthlyReport = useMemo(() => {
    const prevMonth = shiftMonthKey(selectedMonth, -1);
    const curCycle = getCycleDateRange(selectedMonth, paydayStartDay);
    const prevCycle = getCycleDateRange(prevMonth, paydayStartDay);

    const todayISO = getTodayISO();
    let elapsedDays = curCycle.totalDays;
    if (todayISO >= curCycle.startISO && todayISO <= curCycle.endISO) {
      const startMs = new Date(curCycle.startISO).getTime();
      const todayMs = new Date(todayISO).getTime();
      elapsedDays = Math.max(1, Math.round((todayMs - startMs) / 86_400_000) + 1);
    }

    // Cutoff date for apple-to-apple same-day comparison in previous cycle
    const prevCutoffDate = new Date(prevCycle.startISO);
    prevCutoffDate.setDate(prevCutoffDate.getDate() + elapsedDays - 1);
    const prevCutoffISO = `${prevCutoffDate.getFullYear()}-${String(prevCutoffDate.getMonth() + 1).padStart(2, '0')}-${String(prevCutoffDate.getDate()).padStart(2, '0')}`;

    let prevExpense = 0;
    let prevExpenseSameDay = 0;
    const dailyMap: Record<string, number> = {};

    for (const tx of state.transactions) {
      if (tx.type === 'expense' || (tx.type === 'transfer' && tx.fee)) {
        const amt = tx.type === 'expense' ? tx.amount : tx.fee || 0;
        if (isDateInCycle(tx.date, prevMonth, paydayStartDay)) {
          prevExpense += amt;
          if (tx.date <= prevCutoffISO) {
            prevExpenseSameDay += amt;
          }
        }
        if (isDateInCycle(tx.date, selectedMonth, paydayStartDay)) {
          dailyMap[tx.date] = (dailyMap[tx.date] || 0) + amt;
        }
      }
    }

    const avgDailyExpense = Math.round(monthlyStats.expense / elapsedDays);
    const projectedMonthEndExpense = Math.round(avgDailyExpense * curCycle.totalDays);

    const expenseDeltaPct =
      prevExpense > 0
        ? Math.round(((monthlyStats.expense - prevExpense) / prevExpense) * 100)
        : null;
    const expenseDeltaSameDayPct =
      prevExpenseSameDay > 0
        ? Math.round(((monthlyStats.expense - prevExpenseSameDay) / prevExpenseSameDay) * 100)
        : null;

    let highestDay: { date: string; amount: number } | null = null;
    for (const [date, amount] of Object.entries(dailyMap)) {
      if (!highestDay || amount > highestDay.amount) {
        highestDay = { date, amount };
      }
    }

    return {
      prevExpense,
      prevExpenseSameDay,
      expenseDeltaPct,
      expenseDeltaSameDayPct,
      avgDailyExpense,
      projectedMonthEndExpense,
      highestDay,
      elapsedDays,
      totalDays: curCycle.totalDays,
      cycleLabel: curCycle.label,
    };
  }, [state.transactions, selectedMonth, paydayStartDay, monthlyStats.expense]);

  const streakStats = useMemo(() => {
    const uniqueDates = new Set(state.transactions.map((t) => t.date));
    const activeDays = uniqueDates.size;

    let currentStreak = 0;
    const cursor = new Date();
    const formatCursor = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    if (!uniqueDates.has(formatCursor(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (uniqueDates.has(formatCursor(cursor))) {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { currentStreak, activeDays };
  }, [state.transactions]);

  const financialHealth = useMemo(() => {
    // Shared Budget Adherence Pillar
    const monthBudgets = state.budgets.filter((b) => b.month === selectedMonth);
    const spentByCat: Record<string, number> = {};
    for (const tx of state.transactions) {
      if (tx.type === 'expense' && isDateInCycle(tx.date, selectedMonth, paydayStartDay) && tx.categoryId) {
        spentByCat[tx.categoryId] = (spentByCat[tx.categoryId] || 0) + tx.amount;
      }
    }
    const budgetsTotal = monthBudgets.length;
    const budgetsWithinLimit = monthBudgets.filter(
      (b) => (spentByCat[b.categoryId] || 0) <= b.limit
    ).length;
    const budgetScore =
      budgetsTotal > 0 ? Math.round((budgetsWithinLimit / budgetsTotal) * 100) : 75;

    // Expense Trend Pillar (apple-to-apple vs previous cycle)
    const delta = monthlyReport.expenseDeltaSameDayPct ?? monthlyReport.expenseDeltaPct;
    const trendScore =
      delta === null
        ? 80
        : delta <= 0
        ? 100
        : Math.max(20, Math.round(100 - delta * 1.2));

    // Consistency Pillar
    const consistencyScore = Math.min(
      100,
      Math.max(40, streakStats.currentStreak * 15 + Math.min(40, streakStats.activeDays * 4))
    );

    if (trackingMode === 'expense_only') {
      const score = Math.round(budgetScore * 0.45 + trendScore * 0.35 + consistencyScore * 0.2);
      const status: 'Sangat Sehat' | 'Cukup Baik' | 'Perlu Perhatian' =
        score >= 80 ? 'Sangat Sehat' : score >= 60 ? 'Cukup Baik' : 'Perlu Perhatian';

      let advice = 'Kontrol pengeluaranmu sangat rapi! Terus jaga ritme belanja di bawah plafon budget.';
      if (budgetsTotal === 0) {
        advice = 'Atur plafon budget bulanan (bisa 1 klik lewat Auto-Budget) biar pengeluaran punya batas aman harian.';
      } else if (budgetScore < 80) {
        advice = 'Ada kategori yang melewati plafon budget—cek halaman Budget untuk mengerem pengeluaran harian.';
      } else if (trendScore < 75) {
        advice = 'Pengeluaran siklus ini lebih tinggi dibanding periode yang sama bulan lalu. Cek kategori terbesar di Analitik.';
      }

      return {
        mode: trackingMode,
        score,
        status,
        pillars: {
          savingsScore: 0,
          emergencyScore: 0,
          emergencyMonths: 0,
          debtScore: 100,
          budgetScore,
          budgetsWithinLimit,
          budgetsTotal,
          trendScore,
          consistencyScore,
        },
        advice,
      };
    }

    // Full Cashflow Mode
    const savingsScore =
      monthlyStats.income > 0
        ? Math.max(0, Math.min(100, Math.round((monthlyStats.savingsRate / 20) * 100)))
        : monthlyStats.expense === 0
        ? 50
        : 0;

    const monthlyBaseline = Math.max(monthlyReport.projectedMonthEndExpense, monthlyStats.expense, 1);
    const emergencyMonths =
      totalNetWorth > 0 ? Number((totalNetWorth / monthlyBaseline).toFixed(1)) : 0;
    const emergencyScore = Math.max(0, Math.min(100, Math.round((emergencyMonths / 6) * 100)));

    const unsettledPayable = (state.debts || [])
      .filter((d) => !d.settled && d.kind === 'payable')
      .reduce((s, d) => s + d.amount, 0);
    const debtBase = Math.max(monthlyStats.income, totalNetWorth, 1);
    const debtRatio = unsettledPayable / debtBase;
    const debtScore =
      unsettledPayable === 0
        ? 100
        : Math.max(0, Math.min(100, Math.round((1 - Math.min(1, debtRatio)) * 100)));

    const score = Math.round(
      savingsScore * 0.3 + emergencyScore * 0.3 + debtScore * 0.2 + budgetScore * 0.2
    );
    const status: 'Sangat Sehat' | 'Cukup Baik' | 'Perlu Perhatian' =
      score >= 80 ? 'Sangat Sehat' : score >= 60 ? 'Cukup Baik' : 'Perlu Perhatian';

    let advice = 'Keuanganmu sangat sehat! Pertahankan konsistensi menabung & evaluasi aset berkala.';
    const lowest = Math.min(savingsScore, emergencyScore, debtScore, budgetScore);
    if (score < 85) {
      if (lowest === savingsScore) {
        advice = 'Mulai dari rasio menabung: pangkas 1 kategori pengeluaran terbesar agar minimal 20% pemasukan tersimpan.';
      } else if (lowest === emergencyScore) {
        advice = `Dana daruratmu saat ini cukup untuk ${emergencyMonths} bulan pengeluaran. Bangun bertahap menuju minimal 6 bulan.`;
      } else if (lowest === debtScore) {
        advice = 'Prioritaskan melunasi utang aktif agar beban arus kas bulanan makin ringan.';
      } else if (lowest === budgetScore) {
        advice = 'Ada kategori yang melewati limit budget—cek halaman Budget untuk menahan pengeluaran harian.';
      }
    }

    return {
      mode: trackingMode,
      score,
      status,
      pillars: {
        savingsScore,
        emergencyScore,
        emergencyMonths,
        debtScore,
        budgetScore,
        budgetsWithinLimit,
        budgetsTotal,
        trendScore,
        consistencyScore,
      },
      advice,
    };
  }, [
    trackingMode,
    monthlyStats,
    monthlyReport,
    streakStats,
    totalNetWorth,
    state.debts,
    state.budgets,
    state.transactions,
    selectedMonth,
    paydayStartDay,
  ]);

  const togglePrivacyMode = () =>
    setState((s) => ({ ...s, privacyMode: !s.privacyMode }));

  const toggleDarkMode = () =>
    setState((s) => ({ ...s, darkMode: !s.darkMode }));

  const setTrackingMode = (mode: TrackingMode) =>
    setState((s) => ({ ...s, trackingMode: mode }));

  const setPaydayStartDay = (day: number) =>
    setState((s) => ({ ...s, paydayStartDay: Math.min(28, Math.max(1, Math.round(day) || 1)) }));

  const addTransaction = (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...tx,
      id: generateId('tx'),
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, transactions: [newTx, ...s.transactions] }));
  };

  const addTransactionsBulk = (txs: Omit<Transaction, 'id' | 'createdAt'>[]) => {
    const now = new Date().toISOString();
    const created: Transaction[] = txs.map((tx) => ({
      ...tx,
      id: generateId('tx'),
      createdAt: now,
    }));
    setState((s) => ({ ...s, transactions: [...created, ...s.transactions] }));
  };

  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  };

  const deleteTransaction = (id: string) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.filter((t) => t.id !== id),
    }));
  };

  const addWallet = (wallet: Omit<Wallet, 'id'>) => {
    setState((s) => ({
      ...s,
      wallets: [...s.wallets, { ...wallet, id: generateId('w') }],
    }));
  };

  const updateWallet = (id: string, updates: Partial<Wallet>) => {
    setState((s) => ({
      ...s,
      wallets: s.wallets.map((w) => (w.id === id ? { ...w, ...updates } : w)),
    }));
  };

  const deleteWallet = (id: string) => {
    setState((s) => ({
      ...s,
      wallets: s.wallets.filter((w) => w.id !== id),
    }));
  };

  const reconcileWalletBalance = (walletId: string, actualBalance: number) => {
    const current = walletBalances[walletId] ?? 0;
    const diff = actualBalance - current;
    if (diff === 0) return;
    addTransaction({
      type: diff > 0 ? 'income' : 'expense',
      amount: Math.abs(diff),
      date: getTodayISO(),
      walletId,
      categoryId: diff > 0 ? 'cat_bonus' : 'cat_lainnya',
      note: 'Penyesuaian / Rekonsiliasi Saldo',
    });
  };

  const addCategory = (cat: Omit<Category, 'id'>) => {
    setState((s) => ({
      ...s,
      categories: [...s.categories, { ...cat, id: generateId('cat') }],
    }));
  };

  const updateCategory = (id: string, updates: Partial<Category>) => {
    setState((s) => ({
      ...s,
      categories: s.categories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
  };

  const deleteCategory = (id: string) => {
    setState((s) => ({
      ...s,
      categories: s.categories.filter((c) => c.id !== id),
    }));
  };

  const upsertBudget = (categoryId: string, month: string, limit: number) => {
    setState((s) => {
      const existing = s.budgets.find((b) => b.categoryId === categoryId && b.month === month);
      if (existing) {
        return {
          ...s,
          budgets: s.budgets.map((b) => (b.id === existing.id ? { ...b, limit } : b)),
        };
      }
      return {
        ...s,
        budgets: [...s.budgets, { id: generateId('b'), categoryId, month, limit }],
      };
    });
  };

  const deleteBudget = (id: string) => {
    setState((s) => ({
      ...s,
      budgets: s.budgets.filter((b) => b.id !== id),
    }));
  };

  const copyBudgetsFromPreviousMonth = (targetMonth: string): number => {
    const prevMonth = shiftMonthKey(targetMonth, -1);
    const prevBudgets = state.budgets.filter((b) => b.month === prevMonth);
    if (prevBudgets.length === 0) return 0;

    let copied = 0;
    setState((s) => {
      const existingCats = new Set(
        s.budgets.filter((b) => b.month === targetMonth).map((b) => b.categoryId)
      );
      const newBudgets: Budget[] = [];
      for (const pb of prevBudgets) {
        if (!existingCats.has(pb.categoryId)) {
          newBudgets.push({
            id: generateId('b'),
            categoryId: pb.categoryId,
            month: targetMonth,
            limit: pb.limit,
          });
          copied++;
        }
      }
      return { ...s, budgets: [...s.budgets, ...newBudgets] };
    });
    return copied;
  };

  const addRecurringBill = (bill: Omit<RecurringBill, 'id' | 'paidMonths'>) => {
    setState((s) => ({
      ...s,
      recurringBills: [...s.recurringBills, { ...bill, id: generateId('rec'), paidMonths: [] }],
    }));
  };

  const updateRecurringBill = (id: string, updates: Partial<RecurringBill>) => {
    setState((s) => ({
      ...s,
      recurringBills: s.recurringBills.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
  };

  const deleteRecurringBill = (id: string) => {
    setState((s) => ({
      ...s,
      recurringBills: s.recurringBills.filter((r) => r.id !== id),
    }));
  };

  const payRecurringBill = (billId: string, monthKey: string) => {
    const bill = state.recurringBills.find((b) => b.id === billId);
    if (!bill || bill.paidMonths.includes(monthKey)) return;

    const newTx: Transaction = {
      id: generateId('tx'),
      type: bill.type,
      amount: bill.amount,
      date: getTodayISO().startsWith(monthKey) ? getTodayISO() : `${monthKey}-${String(Math.min(28, bill.dueDay)).padStart(2, '0')}`,
      walletId: bill.walletId,
      categoryId: bill.categoryId,
      note: `${bill.name} (Tagihan Rutin)`,
      recurringId: bill.id,
      createdAt: new Date().toISOString(),
    };

    setState((s) => ({
      ...s,
      transactions: [newTx, ...s.transactions],
      recurringBills: s.recurringBills.map((r) =>
        r.id === billId ? { ...r, paidMonths: [...r.paidMonths, monthKey] } : r
      ),
    }));
  };

  const addGoal = (goal: Omit<SavingsGoal, 'id'>) => {
    setState((s) => ({
      ...s,
      goals: [...s.goals, { ...goal, id: generateId('goal') }],
    }));
  };

  const updateGoal = (id: string, updates: Partial<SavingsGoal>) => {
    setState((s) => ({
      ...s,
      goals: s.goals.map((g) => (g.id === id ? { ...g, ...updates } : g)),
    }));
  };

  const deleteGoal = (id: string) => {
    setState((s) => ({
      ...s,
      goals: s.goals.filter((g) => g.id !== id),
    }));
  };

  const contributeToGoal = (
    goalId: string,
    amount: number,
    fromWalletId: string,
    recordAsTransfer = true
  ) => {
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal || amount <= 0) return;

    const newTx: Transaction | null =
      recordAsTransfer && goal.walletId && goal.walletId !== fromWalletId
        ? {
            id: generateId('tx'),
            type: 'transfer',
            amount,
            date: getTodayISO(),
            walletId: fromWalletId,
            toWalletId: goal.walletId,
            note: `Setor Target: ${goal.name}`,
            goalId: goal.id,
            createdAt: new Date().toISOString(),
          }
        : null;

    setState((s) => ({
      ...s,
      transactions: newTx ? [newTx, ...s.transactions] : s.transactions,
      goals: s.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
      ),
    }));
  };

  const addTemplate = (tpl: Omit<QuickTemplate, 'id'>) => {
    setState((s) => ({
      ...s,
      templates: [...(s.templates || []), { ...tpl, id: generateId('tpl') }],
    }));
  };

  const deleteTemplate = (id: string) => {
    setState((s) => ({
      ...s,
      templates: (s.templates || []).filter((t) => t.id !== id),
    }));
  };

  const addDebt = (debt: Omit<DebtRecord, 'id' | 'settled'>) => {
    setState((s) => ({
      ...s,
      debts: [{ ...debt, id: generateId('debt'), settled: false }, ...(s.debts || [])],
    }));
  };

  const settleDebt = (debtId: string, walletId?: string) => {
    const target = (state.debts || []).find((d) => d.id === debtId);
    if (!target || target.settled) return;

    const nowISO = getTodayISO();
    const settlementTx: Transaction | null = walletId
      ? {
          id: generateId('tx'),
          type: target.kind === 'receivable' ? 'income' : 'expense',
          amount: target.amount,
          date: nowISO,
          walletId,
          categoryId: target.kind === 'receivable' ? 'cat_bonus' : 'cat_cicilan',
          note:
            target.kind === 'receivable'
              ? `Pelunasan piutang dari ${target.person} (${target.note})`
              : `Bayar utang ke ${target.person} (${target.note})`,
          createdAt: new Date().toISOString(),
        }
      : null;

    setState((s) => ({
      ...s,
      transactions: settlementTx ? [settlementTx, ...s.transactions] : s.transactions,
      debts: (s.debts || []).map((d) =>
        d.id === debtId ? { ...d, settled: true, settledAt: nowISO } : d
      ),
    }));
  };

  const deleteDebt = (id: string) => {
    setState((s) => ({
      ...s,
      debts: (s.debts || []).filter((d) => d.id !== id),
    }));
  };

  const exportBackupJSON = (): string => {
    return JSON.stringify(
      {
        app: 'KasFlow',
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  };

  const importBackupJSON = (jsonStr: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonStr);
      const data: FinanceState = parsed.data ? parsed.data : parsed;
      if (!data || !Array.isArray(data.wallets) || !Array.isArray(data.transactions)) {
        return { ok: false, error: 'Format file backup tidak valid.' };
      }
      setState({ ...data, isDemoData: false });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal membaca JSON. Pastikan file backup benar.' };
    }
  };

  const startFreshEmpty = () => {
    setState((s) => ({
      ...createEmptyState(),
      darkMode: s.darkMode,
    }));
  };

  const loadDemoData = () => {
    setState((s) => ({
      ...createDemoState(),
      darkMode: s.darkMode,
    }));
  };

  return (
    <FinanceContext.Provider
      value={{
        state,
        selectedMonth,
        setSelectedMonth,
        walletBalances,
        walletMonthlyExpense,
        totalNetWorth,
        totalMonthlyBudgetLimit,
        monthlyStats,
        monthlyReport,
        financialHealth,
        streakStats,
        togglePrivacyMode,
        toggleDarkMode,
        setTrackingMode,
        setPaydayStartDay,
        addTransaction,
        addTransactionsBulk,
        updateTransaction,
        deleteTransaction,
        addWallet,
        updateWallet,
        deleteWallet,
        reconcileWalletBalance,
        addCategory,
        updateCategory,
        deleteCategory,
        upsertBudget,
        deleteBudget,
        copyBudgetsFromPreviousMonth,
        addRecurringBill,
        updateRecurringBill,
        deleteRecurringBill,
        payRecurringBill,
        addGoal,
        updateGoal,
        deleteGoal,
        contributeToGoal,
        addTemplate,
        deleteTemplate,
        addDebt,
        settleDebt,
        deleteDebt,
        exportBackupJSON,
        importBackupJSON,
        startFreshEmpty,
        loadDemoData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
