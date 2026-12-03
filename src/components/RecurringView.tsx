import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Plus,
  Trash2,
  X,
  Clock,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import type { RecurrenceFrequency } from '../types/finance';
import {
  formatIDR,
  formatMonthLabel,
  formatNumberInput,
  parseNumberInput,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export const RecurringView: React.FC = () => {
  const {
    state,
    selectedMonth,
    addRecurringBill,
    deleteRecurringBill,
    payRecurringBill,
  } = useFinance();

  const hide = state.privacyMode;
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [dueDay, setDueDay] = useState('1');
  const [frequency] = useState<RecurrenceFrequency>('monthly');
  const [categoryId, setCategoryId] = useState('cat_tagihan');
  const [walletId, setWalletId] = useState(state.wallets[0]?.id || '');

  const totalMonthlyBills = useMemo(
    () =>
      state.recurringBills
        .filter((b) => b.active && b.type === 'expense')
        .reduce((s, b) => s + b.amount, 0),
    [state.recurringBills]
  );

  const paidMonthlyBills = useMemo(
    () =>
      state.recurringBills
        .filter((b) => b.active && b.type === 'expense' && b.paidMonths.includes(selectedMonth))
        .reduce((s, b) => s + b.amount, 0),
    [state.recurringBills, selectedMonth]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseNumberInput(amountStr);
    if (!name.trim() || amount <= 0) return;
    addRecurringBill({
      name: name.trim(),
      type,
      amount,
      dueDay: Math.min(31, Math.max(1, Number(dueDay) || 1)),
      frequency,
      categoryId,
      walletId: walletId || state.wallets[0]?.id || '',
      active: true,
    });
    setName('');
    setAmountStr('');
    setShowAdd(false);
  };

  const sortedBills = [...state.recurringBills].sort((a, b) => a.dueDay - b.dueDay);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            Status {formatMonthLabel(selectedMonth)}
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            Tagihan & Transaksi Berulang
          </h2>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition shadow-sm self-start sm:self-auto"
        >
          <Plus size={15} /> Tambah Tagihan Rutin
        </button>
      </div>

      {/* 12-Col Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-4 bento-card p-5">
          <p className="text-xs font-bold text-slate-500">Total Tagihan Rutin / Bln</p>
          <p className="text-2xl font-extrabold text-[#181E1A] dark:text-white tabular-nums mt-1">
            {formatIDR(totalMonthlyBills, hide)}
          </p>
        </div>
        <div className="md:col-span-4 bento-card p-5">
          <p className="text-xs font-bold text-slate-500">Sudah Dibayar</p>
          <p className="text-2xl font-extrabold text-[#1E8E52] dark:text-[#4ADE80] tabular-nums mt-1">
            {formatIDR(paidMonthlyBills, hide)}
          </p>
        </div>
        <div className="md:col-span-4 bento-dark-focus p-5 text-white">
          <p className="text-xs font-bold text-slate-400">Sisa Belum Dibayar</p>
          <p className="text-2xl font-extrabold text-amber-300 tabular-nums mt-1">
            {formatIDR(Math.max(0, totalMonthlyBills - paidMonthlyBills), hide)}
          </p>
        </div>
      </div>

      {/* Bills Bento Grid */}
      {sortedBills.length === 0 ? (
        <div className="bento-card p-12 text-center">
          <CalendarClock size={32} className="mx-auto text-slate-400 mb-2" />
          <p className="text-base font-extrabold text-[#181E1A] dark:text-white">
            Belum ada tagihan atau transaksi berulang
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Masukkan kost, listrik, internet, cicilan, atau langganan biar gak pernah telat bayar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {sortedBills.map((bill) => {
            const isPaid = bill.paidMonths.includes(selectedMonth);
            const cat = state.categories.find((c) => c.id === bill.categoryId);
            const wallet = state.wallets.find((w) => w.id === bill.walletId);
            return (
              <div
                key={bill.id}
                className={`md:col-span-6 bento-card p-6 flex flex-col justify-between gap-4 ${
                  isPaid ? 'opacity-80' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat?.color || '#eab308' }}
                    >
                      <CategoryIcon name={cat?.icon || 'Zap'} size={18} />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white leading-snug">
                        {bill.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tiap tgl {bill.dueDay} • {wallet?.name || 'Dompet'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteRecurringBill(bill.id)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8F0EB] dark:border-[#243029]">
                  <div>
                    <p className="text-xl font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(bill.amount, hide)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isPaid
                          ? 'bg-[#E6F4EC] text-[#1E8E52] dark:bg-[#1E8E52]/20 dark:text-[#4ADE80]'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 size={12} /> Lunas bulan ini
                        </>
                      ) : (
                        <>
                          <Clock size={12} /> Belum dibayar
                        </>
                      )}
                    </span>
                  </div>

                  {!isPaid && (
                    <button
                      onClick={() => payRecurringBill(bill.id, selectedMonth)}
                      className="px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition shadow-sm"
                    >
                      Catat Bayar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bento-card p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white">
                Tambah Tagihan / Rutin
              </h3>
              <button
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nama Tagihan / Rutin</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Internet Wi-Fi, Cicilan Motor, Kost"
                  className="w-full px-4 py-2.5 text-sm rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Tipe</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'expense' | 'income')}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    <option value="expense">Pengeluaran</option>
                    <option value="income">Pemasukan Rutin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Jatuh Tempo (Tgl 1–31)</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nominal (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(formatNumberInput(e.target.value))}
                  placeholder="350.000"
                  className="w-full px-4 py-2.5 text-base font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Kategori</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {state.categories
                      .filter((c) => c.type === type)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Dompet Sumber</label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {state.wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                Simpan Tagihan Rutin
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
