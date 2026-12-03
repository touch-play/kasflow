import React, { useMemo, useState } from 'react';
import {
  Search,
  Upload,
  Download,
  Trash2,
  Edit3,
  ArrowLeftRight,
  Plus,
  List,
  CalendarDays,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import type { Transaction } from '../types/finance';
import {
  formatCompactIDR,
  formatDateID,
  formatIDR,
  formatMonthLabel,
  formatWeekdayDateID,
  getDaysInMonth,
  getTodayISO,
  isDateInCycle,
} from '../utils/format';
import { exportTransactionsToCSV, exportTransactionsToExcel } from '../utils/excel';
import { CategoryIcon } from './CategoryIcon';

interface TransactionsViewProps {
  onOpenQuickAdd: (tx?: Transaction) => void;
  onOpenImport: () => void;
}

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onOpenQuickAdd,
  onOpenImport,
}) => {
  const { state, selectedMonth, monthlyReport, deleteTransaction } = useFinance();
  const hide = state.privacyMode;
  const paydayStartDay = state.paydayStartDay || 1;

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [allMonths, setAllMonths] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...state.transactions]
      .filter((tx) => {
        if (viewMode === 'calendar') {
          if (!tx.date.startsWith(selectedMonth)) return false;
          if (selectedDay && tx.date !== selectedDay) return false;
        } else {
          if (!allMonths && !isDateInCycle(tx.date, selectedMonth, paydayStartDay)) return false;
        }
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (walletFilter !== 'all' && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter)
          return false;
        if (q) {
          const cat = state.categories.find((c) => c.id === tx.categoryId)?.name.toLowerCase() || '';
          const w = state.wallets.find((x) => x.id === tx.walletId)?.name.toLowerCase() || '';
          if (!tx.note.toLowerCase().includes(q) && !cat.includes(q) && !w.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [
    state.transactions,
    state.categories,
    state.wallets,
    selectedMonth,
    paydayStartDay,
    allMonths,
    typeFilter,
    walletFilter,
    query,
    viewMode,
    selectedDay,
  ]);

  // Group filtered transactions by day with daily subtotal (Ollo style)
  const groupedByDay = useMemo(() => {
    const groups: { date: string; items: Transaction[]; dayExpense: number; dayIncome: number }[] = [];
    const map = new Map<string, { date: string; items: Transaction[]; dayExpense: number; dayIncome: number }>();

    for (const tx of filtered) {
      let g = map.get(tx.date);
      if (!g) {
        g = { date: tx.date, items: [], dayExpense: 0, dayIncome: 0 };
        map.set(tx.date, g);
        groups.push(g);
      }
      g.items.push(tx);
      if (tx.type === 'expense') g.dayExpense += tx.amount;
      else if (tx.type === 'income') g.dayIncome += tx.amount;
    }
    return groups;
  }, [filtered]);

  // Build heatmap calendar cells for selectedMonth
  const { calendarCells, maxDailyExpense } = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const firstWeekday = new Date(y, m - 1, 1).getDay();
    const totalDays = getDaysInMonth(selectedMonth);

    const byDate: Record<string, { income: number; expense: number }> = {};
    let maxExp = 0;
    for (const tx of state.transactions) {
      if (!tx.date.startsWith(selectedMonth)) continue;
      if (!byDate[tx.date]) byDate[tx.date] = { income: 0, expense: 0 };
      if (tx.type === 'income') byDate[tx.date].income += tx.amount;
      else if (tx.type === 'expense') {
        byDate[tx.date].expense += tx.amount;
        if (byDate[tx.date].expense > maxExp) maxExp = byDate[tx.date].expense;
      }
    }

    const cells: ({ day: number; iso: string; income: number; expense: number } | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${selectedMonth}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        iso,
        income: byDate[iso]?.income || 0,
        expense: byDate[iso]?.expense || 0,
      });
    }
    return { calendarCells: cells, maxDailyExpense: maxExp };
  }, [state.transactions, selectedMonth]);

  const getHeatmapClass = (expense: number): string => {
    if (expense <= 0 || maxDailyExpense <= 0) {
      return 'bg-[#F6FAF7] dark:bg-[#1F2A23]/70 text-[#181E1A] dark:text-slate-200';
    }
    const ratio = expense / maxDailyExpense;
    if (ratio >= 0.75) return 'bg-rose-500/85 text-white';
    if (ratio >= 0.45) return 'bg-rose-300/80 dark:bg-rose-500/55 text-rose-950 dark:text-white';
    if (ratio >= 0.2) return 'bg-rose-200/75 dark:bg-rose-500/35 text-rose-950 dark:text-rose-100';
    return 'bg-rose-100/80 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200';
  };

  const todayISO = getTodayISO();

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            {filtered.length} transaksi •{' '}
            {allMonths && viewMode === 'list' ? 'Semua Waktu' : monthlyReport.cycleLabel}
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            Riwayat Transaksi
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029]">
            <button
              onClick={() => {
                setViewMode('list');
                setSelectedDay(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                viewMode === 'list'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              <List size={14} /> Daftar
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                viewMode === 'calendar'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              <CalendarDays size={14} /> Kalender
            </button>
          </div>

          <button
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029] text-[#181E1A] dark:text-slate-200 text-xs font-bold hover:border-[#1E8E52]/50 transition"
          >
            <Upload size={14} /> Import
          </button>
          <button
            onClick={() =>
              exportTransactionsToExcel(
                filtered,
                state.wallets,
                state.categories,
                `KasFlow_${allMonths ? 'Semua' : selectedMonth}.xlsx`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029] text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-[#1E8E52]/50 transition"
          >
            <Download size={14} /> Excel
          </button>
          <button
            onClick={() =>
              exportTransactionsToCSV(
                filtered,
                state.wallets,
                state.categories,
                `KasFlow_${allMonths ? 'Semua' : selectedMonth}.csv`
              )
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029] text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-[#1E8E52]/50 transition"
          >
            <Download size={14} /> CSV
          </button>
          <button
            onClick={() => onOpenQuickAdd()}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold transition shadow-sm"
          >
            <Plus size={14} /> Catat
          </button>
        </div>
      </div>

      {/* Heatmap Calendar View */}
      {viewMode === 'calendar' && (
        <div className="bento-card p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#181E1A] dark:text-white">
              Heatmap Pengeluaran • {formatMonthLabel(selectedMonth)}
            </h3>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
              <span>Sedikit</span>
              <span className="w-3 h-3 rounded bg-rose-100 dark:bg-rose-500/20" />
              <span className="w-3 h-3 rounded bg-rose-200 dark:bg-rose-500/35" />
              <span className="w-3 h-3 rounded bg-rose-300 dark:bg-rose-500/55" />
              <span className="w-3 h-3 rounded bg-rose-500" />
              <span>Banyak</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
            {DAY_HEADERS.map((d) => (
              <div key={d} className="text-[11px] font-bold text-slate-400 py-1">
                {d}
              </div>
            ))}
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isSelected = selectedDay === cell.iso;
              const isToday = cell.iso === todayISO;
              const heatCls = getHeatmapClass(cell.expense);
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedDay(isSelected ? null : cell.iso)}
                  className={`min-h-[56px] sm:min-h-[68px] p-1.5 rounded-2xl border flex flex-col items-center justify-start gap-0.5 transition ${
                    isSelected
                      ? 'border-[#181E1A] bg-[#181E1A] text-white dark:border-[#1E8E52] dark:bg-[#1E8E52] ring-2 ring-[#181E1A]/20'
                      : `${heatCls} ${isToday ? 'border-[#1E8E52] ring-1 ring-[#1E8E52]' : 'border-transparent'}`
                  }`}
                >
                  <span className="text-xs font-extrabold">{cell.day}</span>
                  {cell.expense > 0 && (
                    <span className="text-[9px] sm:text-[10px] font-bold tabular-nums leading-tight opacity-90">
                      -{formatCompactIDR(cell.expense, hide).replace('Rp ', '')}
                    </span>
                  )}
                  {cell.income > 0 && (
                    <span
                      className={`text-[9px] sm:text-[10px] font-bold tabular-nums leading-tight ${
                        isSelected ? 'text-emerald-200' : 'text-[#1E8E52] dark:text-[#4ADE80]'
                      }`}
                    >
                      +{formatCompactIDR(cell.income, hide).replace('Rp ', '')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div className="flex justify-end">
              <button
                onClick={() => setSelectedDay(null)}
                className="px-3.5 py-1.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-xs font-bold text-[#1E8E52]"
              >
                Reset Filter Tanggal ({formatDateID(selectedDay)})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Capsule Filters Bento Strip (List Mode) */}
      {viewMode === 'list' && (
        <div className="bento-card p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 relative">
            <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari catatan, kategori, atau dompet..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-full bg-[#F4F8F6] dark:bg-[#1F2A23] border border-[#DCE7E0] dark:border-[#2A382F] text-[#181E1A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E8E52]"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'expense' | 'income' | 'transfer')}
              className="w-full px-4 py-2.5 text-xs font-bold rounded-full bg-[#F4F8F6] dark:bg-[#1F2A23] border border-[#DCE7E0] dark:border-[#2A382F] text-[#181E1A] dark:text-slate-200"
            >
              <option value="all">Semua Tipe</option>
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <select
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
              className="w-full px-4 py-2.5 text-xs font-bold rounded-full bg-[#F4F8F6] dark:bg-[#1F2A23] border border-[#DCE7E0] dark:border-[#2A382F] text-[#181E1A] dark:text-slate-200"
            >
              <option value="all">Semua Dompet</option>
              {state.wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 flex items-center">
            <button
              type="button"
              onClick={() => setAllMonths(!allMonths)}
              className={`w-full py-2.5 px-4 rounded-full text-xs font-bold border transition ${
                allMonths
                  ? 'border-[#181E1A] bg-[#181E1A] text-white dark:border-[#1E8E52] dark:bg-[#1E8E52]'
                  : 'border-[#DCE7E0] dark:border-[#2A382F] text-slate-600 dark:text-slate-300 hover:bg-[#F4F8F6]'
              }`}
            >
              {allMonths ? 'Semua Bulan ✓' : 'Siklus Ini'}
            </button>
          </div>
        </div>
      )}

      {/* Daily Grouped Transactions List with Subtotals */}
      {groupedByDay.length === 0 ? (
        <div className="bento-card py-14 text-center">
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
            {selectedDay
              ? `Belum ada transaksi pada ${formatDateID(selectedDay)}.`
              : 'Tidak ada transaksi yang cocok dengan filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDay.map((group) => (
            <div key={group.date} className="bento-card overflow-hidden">
              {/* Daily Header with Subtotal */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#F4F8F6] dark:bg-[#1D2721] border-b border-[#E8F0EB] dark:border-[#243029]">
                <span className="text-xs font-extrabold text-[#181E1A] dark:text-white">
                  {formatWeekdayDateID(group.date)}
                </span>
                <div className="flex items-center gap-2.5 text-xs font-extrabold tabular-nums">
                  {group.dayIncome > 0 && (
                    <span className="text-[#1E8E52] dark:text-[#4ADE80]">
                      +{formatIDR(group.dayIncome, hide)}
                    </span>
                  )}
                  {group.dayExpense > 0 && (
                    <span className="text-rose-600 dark:text-rose-400">
                      -{formatIDR(group.dayExpense, hide)}
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#E8F0EB] dark:divide-[#243029]">
                {group.items.map((tx) => {
                  const cat = state.categories.find((c) => c.id === tx.categoryId);
                  const wallet = state.wallets.find((w) => w.id === tx.walletId);
                  const toWallet = tx.toWalletId
                    ? state.wallets.find((w) => w.id === tx.toWalletId)
                    : null;

                  return (
                    <div
                      key={tx.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F6FAF7] dark:hover:bg-[#1E2922]/60 transition"
                    >
                      <div className="flex items-start sm:items-center gap-3.5">
                        <span
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 mt-0.5 sm:mt-0"
                          style={{
                            backgroundColor:
                              tx.type === 'transfer' ? '#0284c7' : cat?.color || '#64748b',
                          }}
                        >
                          {tx.type === 'transfer' ? (
                            <ArrowLeftRight size={17} />
                          ) : (
                            <CategoryIcon name={cat?.icon || 'MoreHorizontal'} size={17} />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-[#181E1A] dark:text-white leading-snug">
                            {tx.note}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {tx.type === 'transfer'
                              ? `${wallet?.name} → ${toWallet?.name}`
                              : `${cat?.name || 'Lainnya'} · ${wallet?.name || ''}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0 shrink-0">
                        <div className="sm:text-right">
                          <p
                            className={`text-sm font-extrabold tabular-nums ${
                              tx.type === 'income'
                                ? 'text-[#1E8E52] dark:text-[#4ADE80]'
                                : tx.type === 'expense'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-sky-600 dark:text-sky-400'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                            {formatIDR(tx.amount, hide)}
                          </p>
                          {tx.fee ? (
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              Admin: {formatIDR(tx.fee, hide)}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onOpenQuickAdd(tx)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-[#1E8E52] hover:bg-[#E6F4EC] dark:hover:bg-[#1E8E52]/20 transition"
                            title="Edit"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Hapus transaksi ini?')) deleteTransaction(tx.id);
                            }}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                            title="Hapus"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
