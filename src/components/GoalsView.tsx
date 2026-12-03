import React, { useState } from 'react';
import { Plus, Target, Trash2, X, ArrowUpCircle } from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import {
  formatDateID,
  formatIDR,
  formatNumberInput,
  parseNumberInput,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { CircularProgressRing } from './BentoPrimitives';

const GOAL_ICONS = ['ShieldCheck', 'Laptop', 'Plane', 'Home', 'Smartphone', 'PiggyBank', 'Target'];
const GOAL_COLORS = ['#1E8E52', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

function monthsUntil(isoDate?: string): number {
  if (!isoDate) return 0;
  const now = new Date();
  const target = new Date(isoDate);
  const diff = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(1, diff);
}

export const GoalsView: React.FC = () => {
  const { state, addGoal, deleteGoal, contributeToGoal } = useFinance();
  const hide = state.privacyMode;

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [currentStr, setCurrentStr] = useState('');
  const [deadline, setDeadline] = useState('');
  const [icon, setIcon] = useState(GOAL_ICONS[0]);
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [walletId, setWalletId] = useState(
    state.wallets.find((w) => w.type === 'savings')?.id || state.wallets[0]?.id || ''
  );

  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositStr, setDepositStr] = useState('');
  const [fromWalletId, setFromWalletId] = useState(state.wallets[0]?.id || '');
  const [recordTransfer, setRecordTransfer] = useState(true);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parseNumberInput(targetStr);
    if (!name.trim() || targetAmount <= 0) return;
    addGoal({
      name: name.trim(),
      targetAmount,
      currentAmount: parseNumberInput(currentStr),
      deadline: deadline || undefined,
      icon,
      color,
      walletId: walletId || undefined,
    });
    setName('');
    setTargetStr('');
    setCurrentStr('');
    setDeadline('');
    setShowAdd(false);
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoalId) return;
    const amount = parseNumberInput(depositStr);
    if (amount <= 0) return;
    contributeToGoal(depositGoalId, amount, fromWalletId, recordTransfer);
    setDepositGoalId(null);
    setDepositStr('');
  };

  const totalSaved = state.goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.targetAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            Terkumpul {formatIDR(totalSaved, hide)} / {formatIDR(totalTarget, hide)}
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            Target Tabungan & Sinking Fund
          </h2>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition shadow-sm self-start sm:self-auto"
        >
          <Plus size={15} /> Buat Target Baru
        </button>
      </div>

      {state.goals.length === 0 ? (
        <div className="bento-card p-12 text-center">
          <Target size={32} className="mx-auto text-slate-400 mb-2" />
          <p className="text-base font-extrabold text-[#181E1A] dark:text-white">
            Belum ada target tabungan / sinking fund
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Mulai dari Dana Darurat, upgrade gadget, atau dana liburan biar terencana tanpa utang.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {state.goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            const months = monthsUntil(g.deadline);
            const perMonth = months > 0 && remaining > 0 ? Math.ceil(remaining / months) : 0;

            return (
              <div
                key={g.id}
                className="md:col-span-6 lg:col-span-4 bento-card p-6 flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: g.color }}
                    >
                      <CategoryIcon name={g.icon} size={18} />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white leading-snug">
                        {g.name}
                      </h3>
                      {g.deadline && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Target: {formatDateID(g.deadline)}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm(`Hapus target "${g.name}"?`)) deleteGoal(g.id);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Circular SVG Progress Ring + Amounts */}
                <div className="flex items-center gap-4">
                  <CircularProgressRing
                    percentage={pct}
                    size={96}
                    strokeWidth={9}
                    color={g.color}
                    label={`${pct}%`}
                  />
                  <div className="space-y-1">
                    <p className="text-lg font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(g.currentAmount, hide)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Target: {formatIDR(g.targetAmount, hide)}
                    </p>
                    {remaining > 0 ? (
                      <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        Kurang {formatIDR(remaining, hide)}
                      </p>
                    ) : (
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E6F4EC] text-[#1E8E52] text-[11px] font-bold">
                        Tercapai! 🎉
                      </span>
                    )}
                  </div>
                </div>

                {perMonth > 0 && (
                  <p className="text-xs px-3.5 py-2 rounded-full bg-[#F4F8F6] dark:bg-[#1F2A23] text-slate-600 dark:text-slate-300 text-center">
                    Saran nabung: <strong className="text-[#181E1A] dark:text-white tabular-nums">{formatIDR(perMonth, hide)}/bln</strong>
                  </p>
                )}

                <button
                  onClick={() => {
                    setDepositGoalId(g.id);
                    setDepositStr('');
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white text-xs font-bold transition"
                >
                  <ArrowUpCircle size={15} /> Setor ke Target
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Goal Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bento-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white">Buat Target Tabungan</h3>
              <button
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nama Target</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Dana Darurat, DP Rumah, Liburan"
                  className="w-full px-4 py-2.5 text-sm rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Target (Rp)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={targetStr}
                    onChange={(e) => setTargetStr(formatNumberInput(e.target.value))}
                    placeholder="10.000.000"
                    className="w-full px-4 py-2.5 text-sm font-bold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Terkumpul (Rp)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={currentStr}
                    onChange={(e) => setCurrentStr(formatNumberInput(e.target.value))}
                    placeholder="0"
                    className="w-full px-4 py-2.5 text-sm font-bold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Deadline (Opsional)</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Dompet Tujuan</label>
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
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Ikon & Warna</label>
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {GOAL_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center border transition ${
                        icon === ic
                          ? 'border-[#181E1A] bg-[#181E1A] text-white dark:border-[#1E8E52] dark:bg-[#1E8E52]'
                          : 'border-[#DCE7E0] dark:border-[#2A382F] text-slate-500'
                      }`}
                    >
                      <CategoryIcon name={ic} size={17} />
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  {GOAL_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full ${color === c ? 'ring-2 ring-offset-2 ring-[#181E1A] dark:ring-white' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                Simpan Target
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {depositGoalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bento-card p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
              Setor ke Target Tabungan
            </h3>
            <form onSubmit={handleDeposit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nominal Setoran (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  required
                  value={depositStr}
                  onChange={(e) => setDepositStr(formatNumberInput(e.target.value))}
                  placeholder="500.000"
                  className="w-full px-4 py-3 text-lg font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Dari Dompet</label>
                <select
                  value={fromWalletId}
                  onChange={(e) => setFromWalletId(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                >
                  {state.wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordTransfer}
                  onChange={(e) => setRecordTransfer(e.target.checked)}
                  className="rounded accent-[#1E8E52]"
                />
                Catat juga sebagai transfer ke dompet tabungan
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDepositGoalId(null)}
                  className="flex-1 py-2.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-xs font-bold text-white"
                >
                  Setor Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
