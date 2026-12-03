import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Plus,
  Sparkles,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import type { NavTab, Transaction } from '../types/finance';
import { formatDateID, formatIDR, getDaysRemainingInMonth, isDateInCycle } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import {
  CircularProgressRing,
  CornerArrowButton,
  SegmentedBentoBar,
} from './BentoPrimitives';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: (tx?: Transaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenQuickAdd,
}) => {
  const {
    state,
    selectedMonth,
    walletBalances,
    walletMonthlyExpense,
    totalNetWorth,
    totalMonthlyBudgetLimit,
    monthlyStats,
    monthlyReport,
    financialHealth,
    streakStats,
    payRecurringBill,
    startFreshEmpty,
  } = useFinance();

  const hide = state.privacyMode;
  const paydayStartDay = state.paydayStartDay || 1;
  const isExpenseOnly = (state.trackingMode || 'expense_only') === 'expense_only';
  const daysLeft = getDaysRemainingInMonth(selectedMonth);
  const budgetRemaining = totalMonthlyBudgetLimit - monthlyStats.expense;
  const budgetUsedPct =
    totalMonthlyBudgetLimit > 0
      ? Math.round((monthlyStats.expense / totalMonthlyBudgetLimit) * 100)
      : 0;
  const safeDailySpend = budgetRemaining > 0 ? Math.floor(budgetRemaining / daysLeft) : 0;

  const recentTransactions = useMemo(() => {
    return [...state.transactions]
      .filter((t) => isDateInCycle(t.date, selectedMonth, paydayStartDay))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);
  }, [state.transactions, selectedMonth, paydayStartDay]);

  const budgetAlerts = useMemo(() => {
    const monthBudgets = state.budgets.filter((b) => b.month === selectedMonth);
    const spentByCat: Record<string, number> = {};
    for (const tx of state.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(selectedMonth) && tx.categoryId) {
        spentByCat[tx.categoryId] = (spentByCat[tx.categoryId] || 0) + tx.amount;
      }
    }
    return monthBudgets
      .map((b) => {
        const cat = state.categories.find((c) => c.id === b.categoryId);
        const spent = spentByCat[b.categoryId] || 0;
        const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
        return { ...b, cat, spent, pct };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [state.budgets, state.transactions, state.categories, selectedMonth]);

  const pendingBills = useMemo(() => {
    return state.recurringBills
      .filter((b) => b.active && !b.paidMonths.includes(selectedMonth))
      .sort((a, b) => a.dueDay - b.dueDay);
  }, [state.recurringBills, selectedMonth]);

  // Segmented Cashflow Breakdown for Hero Bar
  const cashflowSegments = useMemo(() => {
    const base = Math.max(monthlyStats.income, monthlyStats.expense, 1);
    const fixedBills = state.transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth) && t.categoryId === 'cat_tagihan')
      .reduce((s, t) => s + t.amount, 0);
    const variableExpense = Math.max(0, monthlyStats.expense - fixedBills);
    const saved = Math.max(0, monthlyStats.net);

    return {
      fixedBills,
      variableExpense,
      saved,
      segments: [
        { label: 'Tagihan Rutin', pct: (fixedBills / base) * 100, tone: 'dark' as const },
        { label: 'Pengeluaran Harian', pct: (variableExpense / base) * 100, tone: 'accent' as const },
        { label: 'Sisa / Tabungan', pct: (saved / base) * 100 * 0.4, tone: 'soft' as const },
      ],
    };
  }, [state.transactions, selectedMonth, monthlyStats]);

  return (
    <div className="space-y-5">
      {/* Greeting, Day Progress, Streak & Demo Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1E8E52] dark:bg-[#4ADE80]" />
              Hari {monthlyReport.elapsedDays} dari {monthlyReport.totalDays} • {monthlyReport.cycleLabel}
            </span>
            <button
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#181E1A] dark:bg-[#1E8E52] text-white text-[11px] font-bold tabular-nums hover:opacity-90 transition"
            >
              Skor Finansial: {financialHealth.score}/100
            </button>
            {streakStats.activeDays > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029] text-[11px] font-bold text-[#181E1A] dark:text-slate-200 tabular-nums">
                🔥 {streakStats.currentStreak} hari streak · {streakStats.activeDays} hari aktif
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#181E1A] dark:text-white mt-2">
            {isExpenseOnly ? 'Kontrol Pengeluaran Pribadi' : 'Kontrol Cashflow Pribadi'}
          </h1>
        </div>

        {state.isDemoData && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-2 rounded-full bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
              <Sparkles size={14} className="text-amber-600" /> Demo Mode
            </span>
            <button
              onClick={startFreshEmpty}
              className="px-3.5 py-1 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] text-white text-[11px] font-bold transition"
            >
              Mulai Kosong (Data Asli)
            </button>
          </div>
        )}
      </div>

      {/* 12-Column Luminous Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* ROW 1 LEFT (7 cols): Hero Card — Expense-First OR Net Worth */}
        <div className="md:col-span-7 bento-card p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isExpenseOnly ? 'Total Pengeluaran Siklus Ini' : 'Total Saldo (Net Worth)'}
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#181E1A] dark:text-white tabular-nums mt-1.5">
                {formatIDR(isExpenseOnly ? monthlyStats.expense : totalNetWorth, hide)}
              </p>
              {isExpenseOnly && totalMonthlyBudgetLimit > 0 && (
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  dari plafon budget{' '}
                  <strong className="text-[#181E1A] dark:text-white">
                    {formatIDR(totalMonthlyBudgetLimit, hide)}
                  </strong>
                </p>
              )}
            </div>
            <CornerArrowButton
              onClick={() => onNavigate(isExpenseOnly ? 'budgets' : 'wallets')}
              label={isExpenseOnly ? 'Atur Budget' : 'Buka Dompet'}
            />
          </div>

          {/* Segmented Horizontal Progress Bar with Hatched Remaining */}
          {isExpenseOnly ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#181E1A] dark:text-slate-200">
                  {totalMonthlyBudgetLimit > 0
                    ? 'Pemakaian Kuota Budget'
                    : 'Proporsi Pengeluaran Siklus Ini'}
                </span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {totalMonthlyBudgetLimit > 0 ? (
                    <>
                      Terpakai{' '}
                      <strong className={budgetUsedPct >= 100 ? 'text-rose-600' : 'text-[#181E1A] dark:text-white'}>
                        {budgetUsedPct}%
                      </strong>
                    </>
                  ) : (
                    <button
                      onClick={() => onNavigate('budgets')}
                      className="text-[#1E8E52] font-bold hover:underline"
                    >
                      + Atur plafon budget
                    </button>
                  )}
                </span>
              </div>

              <SegmentedBentoBar
                heightClass="h-4"
                segments={
                  totalMonthlyBudgetLimit > 0
                    ? [
                        {
                          label: 'Tagihan Rutin',
                          pct: (cashflowSegments.fixedBills / totalMonthlyBudgetLimit) * 100,
                          tone: 'dark',
                        },
                        {
                          label: 'Pengeluaran Harian',
                          pct: (cashflowSegments.variableExpense / totalMonthlyBudgetLimit) * 100,
                          tone: budgetUsedPct >= 100 ? 'danger' : budgetUsedPct >= 75 ? 'warning' : 'accent',
                        },
                      ]
                    : [
                        {
                          label: 'Tagihan Rutin',
                          pct:
                            monthlyStats.expense > 0
                              ? (cashflowSegments.fixedBills / monthlyStats.expense) * 100
                              : 0,
                          tone: 'dark',
                        },
                        {
                          label: 'Pengeluaran Harian',
                          pct:
                            monthlyStats.expense > 0
                              ? (cashflowSegments.variableExpense / monthlyStats.expense) * 100
                              : 0,
                          tone: 'accent',
                        },
                      ]
                }
              />

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#181E1A] dark:bg-slate-100" />
                  Tagihan ({formatIDR(cashflowSegments.fixedBills, hide)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E8E52]" />
                  Harian ({formatIDR(cashflowSegments.variableExpense, hide)})
                </span>
                {totalMonthlyBudgetLimit > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-hatched border border-slate-300 dark:border-slate-600" />
                    Sisa Kuota ({formatIDR(Math.max(0, budgetRemaining), hide)})
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#181E1A] dark:text-slate-200">
                  Alokasi Cashflow Bulan Ini
                </span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  Terpakai{' '}
                  <strong className="text-[#181E1A] dark:text-white">
                    {monthlyStats.income > 0
                      ? `${Math.min(100, Math.round((monthlyStats.expense / monthlyStats.income) * 100))}%`
                      : '0%'}
                  </strong>{' '}
                  dari pemasukan
                </span>
              </div>

              <SegmentedBentoBar segments={cashflowSegments.segments} heightClass="h-4" />

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#181E1A] dark:bg-slate-100" />
                  Tagihan ({formatIDR(cashflowSegments.fixedBills, hide)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E8E52]" />
                  Harian ({formatIDR(cashflowSegments.variableExpense, hide)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-hatched border border-slate-300 dark:border-slate-600" />
                  Ruang Aman ({formatIDR(cashflowSegments.saved, hide)})
                </span>
              </div>
            </div>
          )}

          {/* Wallet Chips (Positive spend per payment source in expense_only mode!) */}
          <div className="space-y-1.5 pt-2 border-t border-[#E8F0EB] dark:border-[#243029]">
            {isExpenseOnly && (
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pengeluaran per Sumber Bayar
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {state.wallets.map((w) => (
                <button
                  key={w.id}
                  onClick={() => onNavigate('wallets')}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] hover:bg-[#E6F4EC] dark:hover:bg-[#1E8E52]/25 border border-[#E2EBE5] dark:border-[#2A382F] text-xs transition"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: w.color }} />
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{w.name}</span>
                  <span className="font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                    {formatIDR(
                      isExpenseOnly ? walletMonthlyExpense[w.id] || 0 : walletBalances[w.id] || 0,
                      hide
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ROW 1 RIGHT (5 cols): Circular SVG Progress Ring — Budget Control OR Savings Rate */}
        <div className="md:col-span-5 bento-card p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isExpenseOnly ? 'Kontrol Belanja' : 'Kesehatan Cashflow'}
              </p>
              <h2 className="text-lg font-extrabold text-[#181E1A] dark:text-white mt-0.5">
                {isExpenseOnly
                  ? totalMonthlyBudgetLimit > 0
                    ? 'Kuota Budget Siklus Ini'
                    : 'Skor Kontrol Pengeluaran'
                  : 'Rasio Tabungan Bulanan'}
              </h2>
            </div>
            <CornerArrowButton onClick={() => onNavigate('analytics')} label="Buka Analitik" />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            {isExpenseOnly ? (
              <CircularProgressRing
                percentage={
                  totalMonthlyBudgetLimit > 0
                    ? Math.min(100, budgetUsedPct)
                    : financialHealth.score
                }
                size={134}
                strokeWidth={12}
                color={
                  totalMonthlyBudgetLimit > 0
                    ? budgetUsedPct >= 100
                      ? '#ef4444'
                      : budgetUsedPct >= 75
                      ? '#f59e0b'
                      : '#1E8E52'
                    : financialHealth.score >= 80
                    ? '#1E8E52'
                    : '#f59e0b'
                }
                label={
                  totalMonthlyBudgetLimit > 0
                    ? `${budgetUsedPct}%`
                    : `${financialHealth.score}`
                }
                sublabel={totalMonthlyBudgetLimit > 0 ? 'Terpakai' : 'Skor / 100'}
              />
            ) : (
              <CircularProgressRing
                percentage={Math.max(0, monthlyStats.savingsRate)}
                size={134}
                strokeWidth={12}
                color={
                  monthlyStats.savingsRate >= 20
                    ? '#1E8E52'
                    : monthlyStats.savingsRate > 0
                    ? '#f59e0b'
                    : '#ef4444'
                }
                label={`${monthlyStats.savingsRate}%`}
                sublabel="Savings Rate"
              />
            )}

            <div className="flex-1 w-full space-y-2.5">
              {isExpenseOnly ? (
                <>
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23]">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {totalMonthlyBudgetLimit > 0 ? 'Sisa Kuota' : 'Rata-rata / Hari'}
                    </span>
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        totalMonthlyBudgetLimit > 0 && budgetRemaining < 0
                          ? 'text-rose-600'
                          : 'text-[#1E8E52] dark:text-[#4ADE80]'
                      }`}
                    >
                      {totalMonthlyBudgetLimit > 0
                        ? formatIDR(budgetRemaining, hide)
                        : formatIDR(monthlyReport.avgDailyExpense, hide)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23]">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {totalMonthlyBudgetLimit > 0 ? 'Batas Aman / Hari' : 'Estimasi Akhir Bln'}
                    </span>
                    <span className="text-sm font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {totalMonthlyBudgetLimit > 0
                        ? formatIDR(safeDailySpend, hide)
                        : formatIDR(monthlyReport.projectedMonthEndExpense, hide)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23]">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <ArrowDownLeft size={15} className="text-[#1E8E52]" /> Pemasukan
                    </span>
                    <span className="text-sm font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(monthlyStats.income, hide)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23]">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <ArrowUpRight size={15} className="text-rose-500" /> Pengeluaran
                    </span>
                    <span className="text-sm font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(monthlyStats.expense, hide)}
                    </span>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between px-3 py-1.5">
                <span className="text-xs font-semibold text-slate-500">Estimasi Akhir Bln</span>
                <span className="text-sm font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                  {formatIDR(monthlyReport.projectedMonthEndExpense, hide)}
                </span>
              </div>
              {(monthlyReport.expenseDeltaSameDayPct ?? monthlyReport.expenseDeltaPct) !== null && (
                <div className="px-3">
                  {(() => {
                    const delta = monthlyReport.expenseDeltaSameDayPct ?? monthlyReport.expenseDeltaPct ?? 0;
                    return (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          delta > 0
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-[#E6F4EC] text-[#1E8E52] dark:bg-[#1E8E52]/20 dark:text-[#4ADE80]'
                        }`}
                      >
                        {delta > 0 ? '▲ Naik' : '▼ Turun'} {Math.abs(delta)}% vs siklus lalu
                      </span>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ROW 2 LEFT (7 cols): SIGNATURE DARK FOCUS CARD — Aktivitas & Transaksi Terbaru */}
        <div className="md:col-span-7 bento-dark-focus p-6 text-white flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#4ADE80] text-[11px] font-bold">
                Aktivitas Utama
              </span>
              <h2 className="text-xl font-extrabold text-white mt-2">
                Transaksi Terbaru
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik item mana saja untuk mengedit secara cepat
              </p>
            </div>
            <CornerArrowButton
              dark
              onClick={() => onNavigate('transactions')}
              label="Lihat Semua Transaksi"
            />
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Belum ada transaksi tercatat di siklus {monthlyReport.cycleLabel}.
              </p>
              <button
                onClick={() => onOpenQuickAdd()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1E8E52] hover:bg-[#25A761] text-white text-xs font-bold transition"
              >
                <Plus size={15} /> Catat Transaksi Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {recentTransactions.map((tx) => {
                const cat = state.categories.find((c) => c.id === tx.categoryId);
                const wallet = state.wallets.find((w) => w.id === tx.walletId);
                const toWallet = tx.toWalletId
                  ? state.wallets.find((w) => w.id === tx.toWalletId)
                  : null;

                return (
                  <button
                    key={tx.id}
                    onClick={() => onOpenQuickAdd(tx)}
                    className="w-full py-3.5 px-3 -mx-3 rounded-2xl hover:bg-white/6 transition text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <span
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 mt-0.5 sm:mt-0"
                        style={{
                          backgroundColor:
                            tx.type === 'transfer' ? '#0284c7' : cat?.color || '#1E8E52',
                        }}
                      >
                        {tx.type === 'transfer' ? (
                          <ArrowLeftRight size={17} />
                        ) : (
                          <CategoryIcon name={cat?.icon || 'MoreHorizontal'} size={17} />
                        )}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white leading-snug">
                          {tx.note}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatDateID(tx.date)} •{' '}
                          {tx.type === 'transfer'
                            ? `${wallet?.name} → ${toWallet?.name}`
                            : `${cat?.name || 'Lainnya'} · ${wallet?.name || ''}`}
                        </p>
                      </div>
                    </div>

                    <div className="pl-13 sm:pl-0 sm:text-right shrink-0">
                      <span
                        className={`text-sm font-extrabold tabular-nums ${
                          tx.type === 'income'
                            ? 'text-[#4ADE80]'
                            : tx.type === 'expense'
                            ? 'text-rose-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                        {formatIDR(tx.amount, hide)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ROW 2 RIGHT (5 cols): Stacked Bento Cards — Pantauan Budget & Tagihan Rutin */}
        <div className="md:col-span-5 flex flex-col gap-5">
          {/* Pantauan Budget Card */}
          <div className="bento-card p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kontrol Pengeluaran
                </p>
                <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white mt-0.5">
                  Pantauan Budget
                </h3>
              </div>
              <CornerArrowButton onClick={() => onNavigate('budgets')} label="Atur Budget" />
            </div>

            {budgetAlerts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                Belum ada budget bulan ini. Atur limit kategori biar pengeluaran tetap terkendali.
              </p>
            ) : (
              <div className="space-y-4">
                {budgetAlerts.slice(0, 3).map((b) => {
                  const isOver = b.pct >= 100;
                  const isWarn = b.pct >= 75 && b.pct < 100;
                  return (
                    <div key={b.id} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className="font-bold text-[#181E1A] dark:text-slate-100 inline-flex items-center gap-1.5">
                          {isOver && <AlertTriangle size={13} className="text-rose-500 shrink-0" />}
                          {b.cat?.name || 'Kategori'}
                        </span>
                        <span className="tabular-nums text-slate-500 dark:text-slate-400">
                          <strong
                            className={
                              isOver
                                ? 'text-rose-600 dark:text-rose-400'
                                : isWarn
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[#181E1A] dark:text-white'
                            }
                          >
                            {formatIDR(b.spent, hide)}
                          </strong>{' '}
                          / {formatIDR(b.limit, hide)}
                        </span>
                      </div>
                      <SegmentedBentoBar
                        heightClass="h-2.5"
                        segments={[
                          {
                            label: b.cat?.name || 'Terpakai',
                            pct: b.pct,
                            tone: isOver ? 'danger' : isWarn ? 'warning' : 'accent',
                          },
                        ]}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tagihan Belum Dibayar Card */}
          <div className="bento-card p-6 space-y-4 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <CalendarClock size={13} className="text-amber-500" /> Kewajiban Rutin
                </p>
                <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white mt-0.5">
                  Tagihan Belum Dibayar
                </h3>
              </div>
              <CornerArrowButton onClick={() => onNavigate('recurring')} label="Kelola Tagihan" />
            </div>

            {pendingBills.length === 0 ? (
              <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-xs font-bold text-[#1E8E52] dark:text-[#4ADE80]">
                <CheckCircle2 size={16} className="shrink-0" /> Semua tagihan rutin bulan ini sudah beres!
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingBills.slice(0, 3).map((bill) => (
                  <div
                    key={bill.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23]"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#181E1A] dark:text-white">
                        {bill.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        Jatuh tempo tgl {bill.dueDay} • {formatIDR(bill.amount, hide)}
                      </p>
                    </div>
                    <button
                      onClick={() => payRecurringBill(bill.id, selectedMonth)}
                      className="px-4 py-1.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-[11px] font-bold transition shrink-0"
                    >
                      Bayar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ROW 3 (Full 12 cols): Target Tabungan / Sinking Fund Bento Strip */}
        {state.goals.length > 0 && (
          <div className="md:col-span-12 bento-card p-6">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <WalletIcon size={13} className="text-[#1E8E52]" /> Sinking Funds
                </p>
                <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white mt-0.5">
                  Progres Target Tabungan
                </h3>
              </div>
              <CornerArrowButton onClick={() => onNavigate('goals')} label="Buka Target Tabungan" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {state.goals.slice(0, 3).map((g) => {
                const pct =
                  g.targetAmount > 0
                    ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                    : 0;
                return (
                  <div
                    key={g.id}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23]"
                  >
                    <CircularProgressRing
                      percentage={pct}
                      size={74}
                      strokeWidth={7}
                      color={g.color}
                      label={`${pct}%`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#181E1A] dark:text-white leading-snug">
                        {g.name}
                      </p>
                      <p className="text-xs font-extrabold text-[#1E8E52] dark:text-[#4ADE80] tabular-nums mt-1">
                        {formatIDR(g.currentAmount, hide)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        Target {formatIDR(g.targetAmount, hide)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
