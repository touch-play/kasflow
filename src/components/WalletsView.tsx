import React, { useState } from 'react';
import {
  Plus,
  Building2,
  Smartphone,
  Banknote,
  PiggyBank,
  Trash2,
  Scale,
  ArrowLeftRight,
  X,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import type { WalletType } from '../types/finance';
import { formatIDR, formatNumberInput, parseNumberInput } from '../utils/format';

interface WalletsViewProps {
  onOpenTransfer: (fromWalletId?: string) => void;
}

const WALLET_TYPES: { value: WalletType; label: string; icon: React.ReactNode }[] = [
  { value: 'bank', label: 'Rekening Bank', icon: <Building2 size={16} /> },
  { value: 'ewallet', label: 'E-Wallet', icon: <Smartphone size={16} /> },
  { value: 'cash', label: 'Tunai / Cash', icon: <Banknote size={16} /> },
  { value: 'savings', label: 'Tabungan / Investasi', icon: <PiggyBank size={16} /> },
];

const COLORS = ['#1E8E52', '#0284c7', '#f59e0b', '#8b5cf6', '#ec4899', '#ef4444', '#64748b'];

export const WalletsView: React.FC<WalletsViewProps> = ({ onOpenTransfer }) => {
  const {
    state,
    walletBalances,
    walletMonthlyExpense,
    totalNetWorth,
    monthlyStats,
    addWallet,
    deleteWallet,
    reconcileWalletBalance,
  } = useFinance();

  const hide = state.privacyMode;
  const isExpenseOnly = (state.trackingMode || 'expense_only') === 'expense_only';
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [initialBalanceStr, setInitialBalanceStr] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [accountNumber, setAccountNumber] = useState('');

  const [reconcileTarget, setReconcileTarget] = useState<string | null>(null);
  const [actualBalanceStr, setActualBalanceStr] = useState('');

  const handleAddWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addWallet({
      name: name.trim(),
      type,
      initialBalance: parseNumberInput(initialBalanceStr),
      color,
      accountNumber: accountNumber.trim() || undefined,
    });
    setName('');
    setInitialBalanceStr('');
    setAccountNumber('');
    setShowAdd(false);
  };

  const handleReconcile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcileTarget) return;
    reconcileWalletBalance(reconcileTarget, parseNumberInput(actualBalanceStr));
    setReconcileTarget(null);
    setActualBalanceStr('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            {isExpenseOnly
              ? `Total Keluar Siklus Ini: ${formatIDR(monthlyStats.expense, hide)}`
              : `Total Saldo: ${formatIDR(totalNetWorth, hide)}`}
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            {isExpenseOnly ? 'Sumber Bayar & Dompet' : 'Dompet & Rekening'}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onOpenTransfer()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029] text-[#181E1A] dark:text-slate-200 text-xs font-bold hover:border-[#1E8E52]/50 transition"
          >
            <ArrowLeftRight size={15} /> Transfer Antar Dompet
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition shadow-sm"
          >
            <Plus size={15} /> Tambah Dompet
          </button>
        </div>
      </div>

      {/* 12-Col Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {state.wallets.map((w) => {
          const bal = walletBalances[w.id] ?? 0;
          const spent = walletMonthlyExpense[w.id] ?? 0;
          const sharePct =
            monthlyStats.expense > 0 ? Math.round((spent / monthlyStats.expense) * 100) : 0;
          const meta = WALLET_TYPES.find((t) => t.value === w.type);
          return (
            <div
              key={w.id}
              className="md:col-span-6 lg:col-span-4 bento-card p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className="w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: w.color }}
                  >
                    {meta?.icon}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white leading-snug">
                      {w.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {meta?.label} {w.accountNumber ? `• ${w.accountNumber}` : ''}
                    </p>
                  </div>
                </div>
                {state.wallets.length > 1 && (
                  <button
                    onClick={() => {
                      if (confirm(`Hapus dompet "${w.name}"?`)) deleteWallet(w.id);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition shrink-0"
                    title="Hapus Dompet"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>

              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {isExpenseOnly ? 'Keluar Siklus Ini' : 'Saldo Saat Ini'}
                </p>
                <div className="flex items-baseline justify-between gap-2 mt-1">
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                    {formatIDR(isExpenseOnly ? spent : bal, hide)}
                  </p>
                  {isExpenseOnly && sharePct > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-xs font-bold text-slate-500 tabular-nums">
                      {sharePct}%
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-[#E8F0EB] dark:border-[#243029]">
                <button
                  onClick={() => onOpenTransfer(w.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] hover:bg-[#E6F4EC] dark:hover:bg-[#1E8E52]/25 text-xs font-bold text-[#181E1A] dark:text-slate-200 transition"
                >
                  <ArrowLeftRight size={13} /> Transfer
                </button>
                {!isExpenseOnly && (
                  <button
                    onClick={() => {
                      setReconcileTarget(w.id);
                      setActualBalanceStr(formatNumberInput(String(Math.max(0, Math.round(bal)))));
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-xs font-bold text-white transition"
                  >
                    <Scale size={13} /> Sesuaikan
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Wallet Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bento-card rounded-b-none sm:rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white">
                Tambah Dompet / Rekening
              </h3>
              <button
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleAddWallet} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nama Dompet / Bank</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Bank Mandiri, OVO, Dana"
                  className="w-full px-4 py-2.5 text-sm rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  {WALLET_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setType(t.value)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-full border text-xs font-bold transition ${
                        type === t.value
                          ? 'border-[#181E1A] bg-[#181E1A] text-white dark:border-[#1E8E52] dark:bg-[#1E8E52]'
                          : 'border-[#DCE7E0] dark:border-[#2A382F] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t.icon} {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Saldo Awal (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={initialBalanceStr}
                  onChange={(e) => setInitialBalanceStr(formatNumberInput(e.target.value))}
                  placeholder="0"
                  className="w-full px-4 py-2.5 text-sm font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Catatan / 4 Digit Terakhir (Opsional)</label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Contoh: •••• 1234"
                  className="w-full px-4 py-2.5 text-sm rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Warna Kartu</label>
                <div className="flex gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full transition ${
                        color === c ? 'ring-2 ring-offset-2 ring-[#181E1A] dark:ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                Simpan Dompet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reconcile Modal */}
      {reconcileTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bento-card p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
              Sesuaikan Saldo Asli
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Masukkan saldo aktual di aplikasi bank/e-wallet kamu sekarang. Selisihnya dicatat otomatis.
            </p>
            <form onSubmit={handleReconcile} className="mt-4 space-y-4">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={actualBalanceStr}
                  onChange={(e) => setActualBalanceStr(formatNumberInput(e.target.value))}
                  className="w-full pl-11 pr-4 py-3 text-lg font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReconcileTarget(null)}
                  className="flex-1 py-2.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-xs font-bold text-white"
                >
                  Terapkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
