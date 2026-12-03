import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Trash2,
  X,
  Users,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import {
  formatDateID,
  formatIDR,
  formatNumberInput,
  getTodayISO,
  parseNumberInput,
} from '../utils/format';

export const DebtsView: React.FC = () => {
  const { state, addDebt, settleDebt, deleteDebt, addTransaction } = useFinance();
  const hide = state.privacyMode;
  const debts = state.debts || [];

  const [tab, setTab] = useState<'debts' | 'split'>('debts');
  const [showAdd, setShowAdd] = useState(false);
  const [kind, setKind] = useState<'receivable' | 'payable'>('receivable');
  const [person, setPerson] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());

  // Settle Modal
  const [settleId, setSettleId] = useState<string | null>(null);
  const [settleWalletId, setSettleWalletId] = useState(state.wallets[0]?.id || '');
  const [recordToWallet, setRecordToWallet] = useState(true);

  // Split Bill State
  const [billTitle, setBillTitle] = useState('');
  const [billTotalStr, setBillTotalStr] = useState('');
  const [taxPct, setTaxPct] = useState('10');
  const [servicePct, setServicePct] = useState('5');
  const [peopleCount, setPeopleCount] = useState('2');
  const [splitWalletId, setSplitWalletId] = useState(state.wallets[0]?.id || '');
  const [splitFriendName, setSplitFriendName] = useState('');
  const [splitToast, setSplitToast] = useState('');

  const summary = useMemo(() => {
    let receivable = 0;
    let payable = 0;
    for (const d of debts) {
      if (d.settled) continue;
      if (d.kind === 'receivable') receivable += d.amount;
      else payable += d.amount;
    }
    return { receivable, payable, net: receivable - payable };
  }, [debts]);

  const splitCalc = useMemo(() => {
    const subtotal = parseNumberInput(billTotalStr);
    const tax = Math.round(subtotal * (Math.max(0, Number(taxPct) || 0) / 100));
    const service = Math.round(subtotal * (Math.max(0, Number(servicePct) || 0) / 100));
    const grandTotal = subtotal + tax + service;
    const people = Math.max(1, Number(peopleCount) || 1);
    const perPerson = Math.ceil(grandTotal / people);
    const othersShare = Math.max(0, grandTotal - perPerson);
    return { subtotal, tax, service, grandTotal, people, perPerson, othersShare };
  }, [billTotalStr, taxPct, servicePct, peopleCount]);

  const handleAddDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseNumberInput(amountStr);
    if (!person.trim() || amount <= 0) return;
    addDebt({
      kind,
      person: person.trim(),
      amount,
      date,
      note: note.trim() || (kind === 'receivable' ? 'Piutang / Talangan' : 'Utang'),
    });
    setPerson('');
    setAmountStr('');
    setNote('');
    setShowAdd(false);
  };

  const handleConfirmSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleId) return;
    settleDebt(settleId, recordToWallet ? settleWalletId : undefined);
    setSettleId(null);
  };

  const handleSaveSplit = (alsoAddReceivable: boolean) => {
    if (splitCalc.perPerson <= 0) return;
    const label = billTitle.trim() || 'Split Bill Nongkrong';
    addTransaction({
      type: 'expense',
      amount: splitCalc.perPerson,
      date: getTodayISO(),
      walletId: splitWalletId || state.wallets[0]?.id || '',
      categoryId: 'cat_makan',
      note: `${label} (Porsi 1/${splitCalc.people})`,
    });

    if (alsoAddReceivable && splitCalc.othersShare > 0) {
      addDebt({
        kind: 'receivable',
        person: splitFriendName.trim() || `Teman (${splitCalc.people - 1} org)`,
        amount: splitCalc.othersShare,
        date: getTodayISO(),
        note: `Talangan ${label}`,
      });
    }

    setSplitToast(
      alsoAddReceivable
        ? `Porsi lu (${formatIDR(splitCalc.perPerson)}) dicatat ke Pengeluaran & sisa ${formatIDR(splitCalc.othersShare)} masuk ke Piutang!`
        : `Porsi lu (${formatIDR(splitCalc.perPerson)}) berhasil dicatat ke Pengeluaran!`
    );
    setBillTitle('');
    setBillTotalStr('');
    setSplitFriendName('');
    setTimeout(() => setSplitToast(''), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
            Terpisah dari Statistik Pengeluaran Pribadi
          </span>
          <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
            Utang, Piutang & Split Bill
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-full bg-white/90 dark:bg-[#171E1A] border border-[#E2EBE5] dark:border-[#243029]">
            <button
              onClick={() => setTab('debts')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition ${
                tab === 'debts'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              <Users size={14} /> Utang & Piutang
            </button>
            <button
              onClick={() => setTab('split')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition ${
                tab === 'split'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              <Receipt size={14} /> Split Bill
            </button>
          </div>

          {tab === 'debts' && (
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold transition shadow-sm"
            >
              <Plus size={15} /> Catat Baru
            </button>
          )}
        </div>
      </div>

      {tab === 'debts' ? (
        <>
          {/* Summary Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-4 bento-card p-5">
              <p className="text-xs font-bold text-slate-500 inline-flex items-center gap-1">
                <ArrowDownLeft size={14} className="text-[#1E8E52]" /> Piutang (Orang Utang ke Lu)
              </p>
              <p className="text-2xl font-extrabold text-[#1E8E52] dark:text-[#4ADE80] tabular-nums mt-1.5">
                {formatIDR(summary.receivable, hide)}
              </p>
            </div>
            <div className="md:col-span-4 bento-card p-5">
              <p className="text-xs font-bold text-slate-500 inline-flex items-center gap-1">
                <ArrowUpRight size={14} className="text-rose-500" /> Utang (Lu Utang ke Orang)
              </p>
              <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums mt-1.5">
                {formatIDR(summary.payable, hide)}
              </p>
            </div>
            <div className="md:col-span-4 bento-dark-focus p-5 text-white">
              <p className="text-xs font-bold text-slate-400">Selisih Bersih</p>
              <p className="text-2xl font-extrabold text-[#4ADE80] tabular-nums mt-1.5">
                {summary.net >= 0 ? '+' : ''}
                {formatIDR(summary.net, hide)}
              </p>
            </div>
          </div>

          {/* List */}
          {debts.length === 0 ? (
            <div className="bento-card p-12 text-center">
              <Users size={32} className="mx-auto text-slate-400 mb-2" />
              <p className="text-base font-extrabold text-[#181E1A] dark:text-white">
                Belum ada catatan utang atau piutang
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Catat talangan makan bareng atau pinjaman di sini biar jelas siapa yang belum lunas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {debts.map((d) => (
                <div
                  key={d.id}
                  className={`md:col-span-6 bento-card p-5 flex flex-col justify-between gap-4 ${
                    d.settled ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          d.kind === 'receivable'
                            ? 'bg-[#E6F4EC] text-[#1E8E52] dark:bg-[#1E8E52]/20 dark:text-[#4ADE80]'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {d.kind === 'receivable' ? 'Piutang (Tagih)' : 'Utang (Bayar)'}
                      </span>
                      <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white mt-1.5">
                        {d.person}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {d.note} • {formatDateID(d.date)}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteDebt(d.id)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#E8F0EB] dark:border-[#243029]">
                    <p className="text-xl font-extrabold text-[#181E1A] dark:text-white tabular-nums">
                      {formatIDR(d.amount, hide)}
                    </p>
                    {d.settled ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-xs font-bold">
                        <CheckCircle2 size={14} /> Lunas
                      </span>
                    ) : (
                      <button
                        onClick={() => setSettleId(d.id)}
                        className="px-4 py-2 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold transition"
                      >
                        Tandai Lunas
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Split Bill Calculator */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 bento-card p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
              Kalkulator Split Bill Cepat
            </h3>
            {splitToast && (
              <div className="px-4 py-3 rounded-2xl bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-xs font-bold text-[#1E8E52] dark:text-[#4ADE80]">
                {splitToast}
              </div>
            )}
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nama Acara / Tempat</label>
                <input
                  type="text"
                  value={billTitle}
                  onChange={(e) => setBillTitle(e.target.value)}
                  placeholder="Contoh: Makan Malam Ramen Bareng"
                  className="w-full px-4 py-2.5 text-sm rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Subtotal Tagihan (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={billTotalStr}
                  onChange={(e) => setBillTotalStr(formatNumberInput(e.target.value))}
                  placeholder="250.000"
                  className="w-full px-4 py-3 text-lg font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Pajak (%)</label>
                  <input
                    type="number"
                    min={0}
                    value={taxPct}
                    onChange={(e) => setTaxPct(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Service (%)</label>
                  <input
                    type="number"
                    min={0}
                    value={servicePct}
                    onChange={(e) => setServicePct(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Jumlah Orang</label>
                  <input
                    type="number"
                    min={1}
                    value={peopleCount}
                    onChange={(e) => setPeopleCount(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Bayar Pakai Dompet</label>
                  <select
                    value={splitWalletId}
                    onChange={(e) => setSplitWalletId(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {state.wallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Nama Teman (Jika Lu Nalangin)</label>
                  <input
                    type="text"
                    value={splitFriendName}
                    onChange={(e) => setSplitFriendName(e.target.value)}
                    placeholder="Opsional (misal: Raka & Budi)"
                    className="w-full px-4 py-2 text-xs rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 bento-dark-focus p-6 text-white flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <span className="inline-flex px-3 py-1 rounded-full bg-white/10 text-[#4ADE80] text-[11px] font-bold">
                Hasil Bagi Rata
              </span>
              <div>
                <p className="text-xs text-slate-400">Per Orang ({splitCalc.people} org)</p>
                <p className="text-3xl font-extrabold text-[#4ADE80] tabular-nums mt-1">
                  {formatIDR(splitCalc.perPerson, hide)}
                </p>
              </div>
              <div className="space-y-1.5 pt-3 border-t border-white/10 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-bold">{formatIDR(splitCalc.subtotal, hide)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pajak + Service</span>
                  <span className="tabular-nums font-bold">{formatIDR(splitCalc.tax + splitCalc.service, hide)}</span>
                </div>
                <div className="flex justify-between text-white font-extrabold pt-1">
                  <span>Grand Total</span>
                  <span className="tabular-nums">{formatIDR(splitCalc.grandTotal, hide)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                disabled={splitCalc.perPerson <= 0}
                onClick={() => handleSaveSplit(false)}
                className="w-full py-3 rounded-full bg-[#1E8E52] hover:bg-[#25A761] disabled:opacity-40 text-white text-xs font-bold transition"
              >
                Catat Porsi Gue Saja ({formatIDR(splitCalc.perPerson, hide)})
              </button>
              <button
                disabled={splitCalc.othersShare <= 0}
                onClick={() => handleSaveSplit(true)}
                className="w-full py-3 rounded-full bg-white/12 hover:bg-white/20 disabled:opacity-40 text-white text-xs font-bold transition"
              >
                Gue Talangin Semua (Catat Sisa ke Piutang)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Debt Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bento-card p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#181E1A] dark:text-white">
                Catat Utang / Piutang
              </h3>
              <button
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleAddDebt} className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F2F6F4] dark:bg-[#1F2A23]">
                <button
                  type="button"
                  onClick={() => setKind('receivable')}
                  className={`py-2 rounded-full text-xs font-bold transition ${
                    kind === 'receivable'
                      ? 'bg-[#1E8E52] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Piutang (Orang Utang)
                </button>
                <button
                  type="button"
                  onClick={() => setKind('payable')}
                  className={`py-2 rounded-full text-xs font-bold transition ${
                    kind === 'payable'
                      ? 'bg-rose-500 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Utang (Gue Utang)
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Nama Orang</label>
                <input
                  type="text"
                  required
                  value={person}
                  onChange={(e) => setPerson(e.target.value)}
                  placeholder="Contoh: Raka, Budi, Ibu"
                  className="w-full px-4 py-2.5 text-sm rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Nominal (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(formatNumberInput(e.target.value))}
                  placeholder="100.000"
                  className="w-full px-4 py-2.5 text-base font-extrabold tabular-nums rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Catatan</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nalangin makan..."
                    className="w-full px-3.5 py-2 text-xs rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                Simpan Catatan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Settle Modal */}
      {settleId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bento-card p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
              Konfirmasi Pelunasan
            </h3>
            <form onSubmit={handleConfirmSettle} className="mt-4 space-y-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordToWallet}
                  onChange={(e) => setRecordToWallet(e.target.checked)}
                  className="rounded accent-[#1E8E52]"
                />
                Catat pelunasan ini ke saldo dompet
              </label>
              {recordToWallet && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Pilih Dompet</label>
                  <select
                    value={settleWalletId}
                    onChange={(e) => setSettleWalletId(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {state.wallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSettleId(null)}
                  className="flex-1 py-2.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-xs font-bold text-white"
                >
                  Tandai Lunas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
