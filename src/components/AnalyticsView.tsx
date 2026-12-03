import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { Download, HeartPulse, Sparkles } from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import {
  formatCompactIDR,
  formatDateID,
  formatIDR,
  formatMonthShort,
  isDateInCycle,
  shiftMonthKey,
} from '../utils/format';
import { exportTransactionsToExcel } from '../utils/excel';
import { CircularProgressRing, SegmentedBentoBar } from './BentoPrimitives';

export const AnalyticsView: React.FC = () => {
  const {
    state,
    selectedMonth,
    monthlyStats,
    monthlyReport,
    financialHealth,
    totalMonthlyBudgetLimit,
  } = useFinance();
  const hide = state.privacyMode;
  const paydayStartDay = state.paydayStartDay || 1;
  const isExpenseOnly = (state.trackingMode || 'expense_only') === 'expense_only';
  const [compareMode, setCompareMode] = useState<'sameDay' | 'fullMonth'>('sameDay');

  const trendData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => shiftMonthKey(selectedMonth, i - 5));
    return months.map((m) => {
      let income = 0;
      let expense = 0;
      for (const tx of state.transactions) {
        if (!tx.date.startsWith(m)) continue;
        if (tx.type === 'income') income += tx.amount;
        else if (tx.type === 'expense') expense += tx.amount;
        else if (tx.type === 'transfer' && tx.fee) expense += tx.fee;
      }
      return {
        month: formatMonthShort(m),
        Pemasukan: income,
        Pengeluaran: expense,
      };
    });
  }, [state.transactions, selectedMonth]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of state.transactions) {
      if (tx.type === 'expense' && isDateInCycle(tx.date, selectedMonth, paydayStartDay)) {
        const key = tx.categoryId || 'cat_lainnya';
        map[key] = (map[key] || 0) + tx.amount;
      }
    }
    const total = Object.values(map).reduce((s, v) => s + v, 0);
    return Object.entries(map)
      .map(([catId, value]) => {
        const cat = state.categories.find((c) => c.id === catId);
        return {
          id: catId,
          name: cat?.name || 'Lainnya',
          color: cat?.color || '#64748b',
          value,
          pct: total > 0 ? Math.round((value / total) * 100) : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [state.transactions, state.categories, selectedMonth, paydayStartDay]);

  const activeDeltaPct =
    compareMode === 'sameDay'
      ? monthlyReport.expenseDeltaSameDayPct
      : monthlyReport.expenseDeltaPct;
  const activePrevExpense =
    compareMode === 'sameDay' ? monthlyReport.prevExpenseSameDay : monthlyReport.prevExpense;

  const handleExportMonth = () => {
    const monthTxs = state.transactions.filter((t) =>
      isDateInCycle(t.date, selectedMonth, paydayStartDay)
    );
    exportTransactionsToExcel(
      monthTxs,
      state.wallets,
      state.categories,
      `KasFlow_Laporan_${selectedMonth}.xlsx`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            Siklus {monthlyReport.cycleLabel}
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            Analitik & Kesehatan Finansial
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Apple-to-Apple Comparison Toggle (Catatu style) */}
          <div className="inline-flex p-1 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029]">
            <button
              onClick={() => setCompareMode('sameDay')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition ${
                compareMode === 'sameDay'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Hari ke-1–{monthlyReport.elapsedDays}
            </button>
            <button
              onClick={() => setCompareMode('fullMonth')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition ${
                compareMode === 'fullMonth'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Bulan Penuh
            </button>
          </div>

          <button
            onClick={handleExportMonth}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition shadow-sm"
          >
            <Download size={15} /> Export Excel
          </button>
        </div>
      </div>

      {/* Ollo-Inspired Financial Health Score Card (0-100) */}
      <div className="bento-card p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex items-center gap-5">
          <CircularProgressRing
            percentage={financialHealth.score}
            size={120}
            strokeWidth={11}
            color={
              financialHealth.score >= 80
                ? '#1E8E52'
                : financialHealth.score >= 60
                ? '#f59e0b'
                : '#ef4444'
            }
            label={`${financialHealth.score}`}
            sublabel="dari 100"
          />
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <HeartPulse size={13} className="text-[#1E8E52]" />{' '}
              {isExpenseOnly ? 'Skor Kontrol Pengeluaran' : 'Skor Finansial'}
            </span>
            <h3 className="text-xl font-extrabold text-[#181E1A] dark:text-white mt-0.5">
              {financialHealth.status}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {isExpenseOnly
                ? 'Dihitung dari kepatuhan budget, tren hemat, & konsistensi nyatet.'
                : 'Dihitung dari 4 pilar kesehatan arus kas & ketahanan aset.'}
            </p>
          </div>
        </div>

        <div className="md:col-span-8 space-y-3.5">
          {isExpenseOnly ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>
                    Kepatuhan Budget ({financialHealth.pillars.budgetsWithinLimit}/
                    {financialHealth.pillars.budgetsTotal})
                  </span>
                  <span className="tabular-nums">{financialHealth.pillars.budgetScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Budget', pct: financialHealth.pillars.budgetScore, tone: 'accent' }]}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Tren vs Siklus Lalu</span>
                  <span className="tabular-nums">{financialHealth.pillars.trendScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Tren', pct: financialHealth.pillars.trendScore, tone: 'dark' }]}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Konsistensi Catat</span>
                  <span className="tabular-nums">{financialHealth.pillars.consistencyScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Konsistensi', pct: financialHealth.pillars.consistencyScore, tone: 'accent' }]}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Rasio Menabung ({monthlyStats.savingsRate}%)</span>
                  <span className="tabular-nums">{financialHealth.pillars.savingsScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Menabung', pct: financialHealth.pillars.savingsScore, tone: 'accent' }]}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Dana Darurat ({financialHealth.pillars.emergencyMonths} bln)</span>
                  <span className="tabular-nums">{financialHealth.pillars.emergencyScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Darurat', pct: financialHealth.pillars.emergencyScore, tone: 'dark' }]}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Beban Utang</span>
                  <span className="tabular-nums">{financialHealth.pillars.debtScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Utang', pct: financialHealth.pillars.debtScore, tone: 'accent' }]}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>
                    Kepatuhan Budget ({financialHealth.pillars.budgetsWithinLimit}/
                    {financialHealth.pillars.budgetsTotal})
                  </span>
                  <span className="tabular-nums">{financialHealth.pillars.budgetScore}/100</span>
                </div>
                <SegmentedBentoBar
                  heightClass="h-2.5"
                  segments={[{ label: 'Budget', pct: financialHealth.pillars.budgetScore, tone: 'dark' }]}
                />
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 px-4 py-2.5 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23] text-xs font-semibold text-[#181E1A] dark:text-slate-200">
            <Sparkles size={15} className="text-[#1E8E52] shrink-0 mt-0.5" />
            <span>{financialHealth.advice}</span>
          </div>
        </div>
      </div>

      {/* Key Metrics Bento Row (Rapor Bulanan + Burn Rate Projection) */}
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3 bento-card p-5">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pengeluaran</p>
          <p className="text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums mt-1.5">
            {formatIDR(monthlyStats.expense, hide)}
          </p>
          {activeDeltaPct !== null ? (
            <p className="text-[11px] font-bold text-slate-500 mt-1">
              {activeDeltaPct > 0 ? '▲ Naik' : '▼ Turun'} {Math.abs(activeDeltaPct)}% vs{' '}
              {formatCompactIDR(activePrevExpense, hide)}
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 mt-1">Belum ada pembanding</p>
          )}
        </div>
        <div className="lg:col-span-3 bento-card p-5">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Rata-rata / Hari</p>
          <p className="text-lg sm:text-xl font-extrabold text-[#181E1A] dark:text-white tabular-nums mt-1.5">
            {formatIDR(monthlyReport.avgDailyExpense, hide)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Hari ke-{monthlyReport.elapsedDays} dari {monthlyReport.totalDays}
          </p>
        </div>
        <div className="lg:col-span-3 bento-card p-5">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Estimasi Akhir Bln</p>
          <p className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums mt-1.5">
            {formatIDR(monthlyReport.projectedMonthEndExpense, hide)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {monthlyReport.highestDay
              ? `Puncak: ${formatDateID(monthlyReport.highestDay.date)}`
              : 'Proyeksi burn rate'}
          </p>
        </div>
        <div className="lg:col-span-3 bento-dark-focus p-5 text-white">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {isExpenseOnly ? 'Sisa Kuota Budget' : 'Savings Rate'}
          </p>
          <p className="text-lg sm:text-xl font-extrabold text-[#4ADE80] tabular-nums mt-1.5">
            {isExpenseOnly
              ? totalMonthlyBudgetLimit > 0
                ? formatIDR(totalMonthlyBudgetLimit - monthlyStats.expense, hide)
                : 'Belum diatur'
              : `${monthlyStats.savingsRate}%`}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {isExpenseOnly
              ? `Plafon: ${formatIDR(totalMonthlyBudgetLimit, hide)}`
              : `Masuk: ${formatIDR(monthlyStats.income, hide)}`}
          </p>
        </div>
      </div>

      {/* 12-Col Charts Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* 6-Month Bar Chart */}
        <div className="md:col-span-7 bento-card p-6">
          <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white mb-0.5">
            Tren Cashflow 6 Bulan Terakhir
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Perbandingan Pemasukan vs Pengeluaran
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 14, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2ebe5" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  width={74}
                  tickFormatter={(v) => formatCompactIDR(Number(v), hide)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => formatIDR(Number(val), hide)}
                  contentStyle={{
                    borderRadius: '16px',
                    border: 'none',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                    fontSize: '12px',
                  }}
                />
                {!isExpenseOnly && (
                  <Bar dataKey="Pemasukan" fill="#1E8E52" radius={[8, 8, 0, 0]} maxBarSize={28} />
                )}
                <Bar
                  dataKey="Pengeluaran"
                  fill={isExpenseOnly ? '#1E8E52' : '#181E1A'}
                  radius={[8, 8, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Donut Chart */}
        <div className="md:col-span-5 bento-card p-6 flex flex-col">
          <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white mb-0.5">
            Komposisi Pengeluaran
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            {monthlyReport.cycleLabel}
          </p>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-xs text-slate-400">
              Belum ada data pengeluaran di bulan ini.
            </div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatIDR(Number(val), hide)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {categoryBreakdown.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-bold text-[#181E1A] dark:text-slate-200">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-extrabold text-[#181E1A] dark:text-white">
                        {formatIDR(item.value, hide)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-[11px] font-bold text-slate-500">
                        {item.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
