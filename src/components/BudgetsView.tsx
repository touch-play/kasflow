import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Plus,
  Trash2,
  CheckCircle2,
  X,
  Wand2,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import {
  formatIDR,
  formatMonthLabel,
  formatNumberInput,
  getDaysRemainingInMonth,
  isDateInCycle,
  parseNumberInput,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { SegmentedBentoBar } from './BentoPrimitives';

export const BudgetsView: React.FC = () => {
  const {
    state,
    selectedMonth,
    monthlyStats,
    upsertBudget,
    deleteBudget,
    copyBudgetsFromPreviousMonth,
  } = useFinance();

  const hide = state.privacyMode;
  const paydayStartDay = state.paydayStartDay || 1;
  const [showModal, setShowModal] = useState(false);
  const [showAutoModal, setShowAutoModal] = useState(false);
  const [autoIncomeStr, setAutoIncomeStr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [limitStr, setLimitStr] = useState('');
  const [toast, setToast] = useState('');

  const expenseCategories = state.categories.filter((c) => c.type === 'expense');
  const daysLeft = getDaysRemainingInMonth(selectedMonth);

  const budgetRows = useMemo(() => {
    const spentByCat: Record<string, number> = {};
    for (const tx of state.transactions) {
      if (tx.type === 'expense' && isDateInCycle(tx.date, selectedMonth, paydayStartDay) && tx.categoryId) {
        spentByCat[tx.categoryId] = (spentByCat[tx.categoryId] || 0) + tx.amount;
      }
    }
    return state.budgets
      .filter((b) => b.month === selectedMonth)
      .map((b) => {
        const cat = state.categories.find((c) => c.id === b.categoryId);
        const spent = spentByCat[b.categoryId] || 0;
        const remaining = b.limit - spent;
        const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
        const dailySafe = remaining > 0 ? Math.floor(remaining / daysLeft) : 0;
        return { ...b, cat, spent, remaining, pct, dailySafe };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [state.budgets, state.transactions, state.categories, selectedMonth, daysLeft]);

  const totals = useMemo(() => {
    const totalLimit = budgetRows.reduce((s, r) => s + r.limit, 0);
    const totalSpent = budgetRows.reduce((s, r) => s + r.spent, 0);
    const totalRemaining = totalLimit - totalSpent;
    const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    return { totalLimit, totalSpent, totalRemaining, pct };
  }, [budgetRows]);

  const openAdd = (prefillCatId?: string, prefillLimit?: number) => {
    setCategoryId(prefillCatId || expenseCategories[0]?.id || '');
    setLimitStr(prefillLimit ? formatNumberInput(String(prefillLimit)) : '');
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseNumberInput(limitStr);
    if (!categoryId || limit <= 0) return;
    upsertBudget(categoryId, selectedMonth, limit);
    setShowModal(false);
  };

  const handleCopyPrev = () => {
    const count = copyBudgetsFromPreviousMonth(selectedMonth);
    setToast(
      count > 0
        ? `Berhasil menyalin ${count} budget dari bulan sebelumnya.`
        : 'Tidak ada budget baru untuk disalin dari bulan lalu.'
    );
    setTimeout(() => setToast(''), 3000);
  };

  const openAutoBudget = () => {
    setAutoIncomeStr(
      monthlyStats.income > 0 ? formatNumberInput(String(monthlyStats.income)) : '10.000.000'
    );
    setShowAutoModal(true);
  };

  const autoIncomeVal = parseNumberInput(autoIncomeStr);
  const handleApplyAutoBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (autoIncomeVal <= 0) return;
    // 50% Kebutuhan Pokok (Tagihan 20%, Makan 15%, Belanja 10%, Transport 5%)
    // 30% Gaya Hidup & Fleksibel (Hiburan 10%, Kesehatan 8%, Edukasi 6%, Sosial 6%)
    // 20% Tabungan / Investasi (disisihkan!)
    const plan: [string, number][] = [
      ['cat_tagihan', Math.round(autoIncomeVal * 0.20)],
      ['cat_makan', Math.round(autoIncomeVal * 0.15)],
      ['cat_belanja', Math.round(autoIncomeVal * 0.10)],
      ['cat_transport', Math.round(autoIncomeVal * 0.05)],
      ['cat_hiburan', Math.round(autoIncomeVal * 0.10)],
      ['cat_kesehatan', Math.round(autoIncomeVal * 0.08)],
      ['cat_pendidikan', Math.round(autoIncomeVal * 0.06)],
      ['cat_sosial', Math.round(autoIncomeVal * 0.06)],
    ];
    for (const [catId, amt] of plan) {
      if (state.categories.some((c) => c.id === catId) && amt > 0) {
        upsertBudget(catId, selectedMonth, amt);
      }
    }
    setShowAutoModal(false);
    setToast('Auto-Budget 50/30/20 berhasil diterapkan! Kamu bisa ubah nominal tiap kategori kapan saja.');
    setTimeout(() => setToast(''), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            {formatMonthLabel(selectedMonth)} • Sisa {daysLeft} hari lagi
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            Budget Bulanan
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={openAutoBudget}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/25 text-[#1E8E52] dark:text-[#4ADE80] text-xs font-bold hover:bg-[#d4eedf] transition"
          >
            <Wand2 size={14} /> Auto-Budget 50/30/20
          </button>
          <button
            onClick={handleCopyPrev}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029] text-[#181E1A] dark:text-slate-200 text-xs font-bold hover:border-[#1E8E52]/50 transition"
          >
            <Copy size={14} /> Salin Bulan Lalu
          </button>
          <button
            onClick={() => openAdd()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition shadow-sm"
          >
            <Plus size={15} /> Atur Budget
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-3 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 border border-[#1E8E52]/30 text-xs font-bold text-[#1E8E52] dark:text-[#4ADE80]">
          {toast}
        </div>
      )}

      {/* Overall Summary Bento Card */}
      {budgetRows.length > 0 && (
        <div className="bento-card p-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Terpakai dari Budget
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#181E1A] dark:text-white tabular-nums mt-1">
                {formatIDR(totals.totalSpent, hide)}{' '}
                <span className="text-sm font-semibold text-slate-400">
                  / {formatIDR(totals.totalLimit, hide)}
                </span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {totals.totalRemaining >= 0 ? 'Sisa Budget Bulan Ini' : 'Melebihi Budget'}
              </p>
              <p
                className={`text-xl font-extrabold tabular-nums ${
                  totals.totalRemaining >= 0
                    ? 'text-[#1E8E52] dark:text-[#4ADE80]'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatIDR(Math.abs(totals.totalRemaining), hide)}
              </p>
            </div>
          </div>

          <SegmentedBentoBar
            heightClass="h-4"
            segments={[
              {
                label: 'Total Terpakai',
                pct: totals.pct,
                tone: totals.pct >= 100 ? 'danger' : totals.pct >= 75 ? 'warning' : 'accent',
              },
            ]}
          />

          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-bold">Terpakai {totals.pct}%</span>
            {totals.totalRemaining > 0 && (
              <span>
                Batas aman harian:{' '}
                <strong className="text-[#181E1A] dark:text-white tabular-nums">
                  {formatIDR(Math.floor(totals.totalRemaining / daysLeft), hide)}/hari
                </strong>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Per-Category 12-Col Bento Grid */}
      {budgetRows.length === 0 ? (
        <div className="bento-card p-12 text-center">
          <p className="text-base font-extrabold text-[#181E1A] dark:text-white">
            Belum ada budget untuk {formatMonthLabel(selectedMonth)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Tetapkan batas maksimal per kategori (misal Makan Rp 2 jt, Hiburan Rp 500 rb) supaya cashflow tetap aman.
          </p>
          <button
            onClick={() => openAdd()}
            className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] dark:bg-[#1E8E52] text-white text-xs font-bold transition"
          >
            <Plus size={15} /> Buat Budget Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {budgetRows.map((b) => {
            const isOver = b.pct >= 100;
            const isWarn = b.pct >= 75 && b.pct < 100;
            return (
              <div
                key={b.id}
                className={`md:col-span-6 bento-card p-6 space-y-4 ${
                  isOver
                    ? '!border-rose-300 dark:!border-rose-800/80'
                    : isWarn
                    ? '!border-amber-300 dark:!border-amber-800/80'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: b.cat?.color || '#64748b' }}
                    >
                      <CategoryIcon name={b.cat?.icon || 'MoreHorizontal'} size={18} />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white leading-snug">
                        {b.cat?.name || 'Kategori'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        Limit: {formatIDR(b.limit, hide)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => openAdd(b.categoryId, b.limit)}
                      className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#F4F8F6] dark:bg-[#202B24] text-[#181E1A] dark:text-slate-200 hover:bg-[#E6F4EC]"
                    >
                      Ubah
                    </button>
                    <button
                      onClick={() => deleteBudget(b.id)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="tabular-nums text-slate-700 dark:text-slate-200">
                      Terpakai: {formatIDR(b.spent, hide)}
                    </span>
                    <span
                      className={`tabular-nums ${
                        isOver
                          ? 'text-rose-600 dark:text-rose-400'
                          : isWarn
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-[#1E8E52] dark:text-[#4ADE80]'
                      }`}
                    >
                      {b.pct}%
                    </span>
                  </div>
                  <SegmentedBentoBar
                    heightClass="h-3"
                    segments={[
                      {
                        label: b.cat?.name || 'Terpakai',
                        pct: b.pct,
                        tone: isOver ? 'danger' : isWarn ? 'warning' : 'accent',
                      },
                    ]}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  {isOver ? (
                    <span className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400">
                      <AlertTriangle size={14} /> Overbudget {formatIDR(Math.abs(b.remaining), hide)}!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <CheckCircle2 size={14} className="text-[#1E8E52]" />
                      Sisa <strong className="text-[#181E1A] dark:text-white tabular-nums">{formatIDR(b.remaining, hide)}</strong>
                    </span>
                  )}
                  {!isOver && (
                    <span className="px-3 py-1 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      ≈ {formatIDR(b.dailySafe, hide)}/hari
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Budget Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bento-card p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white">
                Atur Limit Budget ({formatMonthLabel(selectedMonth)})
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Kategori Pengeluaran</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm font-semibold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Batas Maksimal Bulanan (Rp)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    required
                    value={limitStr}
                    onChange={(e) => setLimitStr(formatNumberInput(e.target.value))}
                    placeholder="Contoh: 2.000.000"
                    className="w-full pl-11 pr-4 py-3 text-lg font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                Simpan Limit Budget
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Auto-Budget 50/30/20 Modal */}
      {showAutoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bento-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white flex items-center gap-2">
                <Wand2 size={18} className="text-[#1E8E52]" /> Auto-Budget 50/30/20
              </h3>
              <button
                onClick={() => setShowAutoModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Masukkan estimasi pemasukan bulananmu. KasFlow otomatis membagi ke amplop kategori sesuai rumus sehat 50/30/20.
            </p>
            <form onSubmit={handleApplyAutoBudget} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Pemasukan Bulanan (Rp)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={autoIncomeStr}
                    onChange={(e) => setAutoIncomeStr(formatNumberInput(e.target.value))}
                    className="w-full pl-11 pr-4 py-3 text-lg font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>

              {autoIncomeVal > 0 && (
                <div className="p-4 rounded-2xl bg-[#F4F8F6] dark:bg-[#1F2A23] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-600 dark:text-slate-300">50% Kebutuhan Pokok</span>
                    <span className="font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(Math.round(autoIncomeVal * 0.5))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-600 dark:text-slate-300">30% Gaya Hidup & Fleksibel</span>
                    <span className="font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(Math.round(autoIncomeVal * 0.3))}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E2EBE5] dark:border-[#2A382F]">
                    <span className="font-bold text-[#1E8E52]">20% Target Tabungan / Investasi</span>
                    <span className="font-extrabold text-[#1E8E52] tabular-nums">
                      {formatIDR(Math.round(autoIncomeVal * 0.2))}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                Terapkan Auto-Budget Sekarang
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
