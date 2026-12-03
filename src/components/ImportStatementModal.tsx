import React, { useMemo, useState } from 'react';
import {
  Upload,
  X,
  FileSpreadsheet,
  CheckCircle2,
  Download,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import {
  autoMatchCategory,
  downloadSampleImportCSV,
  parseFlexibleAmount,
  parseFlexibleDate,
  parseSpreadsheetFile,
} from '../utils/excel';
import { formatDateID, formatIDR } from '../utils/format';

interface ImportStatementModalProps {
  open: boolean;
  onClose: () => void;
}

export const ImportStatementModal: React.FC<ImportStatementModalProps> = ({
  open,
  onClose,
}) => {
  const { state, addTransactionsBulk } = useFinance();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [fileName, setFileName] = useState('');
  const [walletId, setWalletId] = useState(state.wallets[0]?.id || '');

  const [dateCol, setDateCol] = useState('');
  const [descCol, setDescCol] = useState('');
  const [mode, setMode] = useState<'single' | 'debitCredit'>('debitCredit');
  const [amountCol, setAmountCol] = useState('');
  const [debitCol, setDebitCol] = useState('');
  const [creditCol, setCreditCol] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setError('File kosong atau format kolom tidak terbaca.');
        return;
      }
      setFileName(file.name);
      setHeaders(parsed.headers);
      setRows(parsed.rows);

      const findCol = (pats: string[]) =>
        parsed.headers.find((h) => pats.some((p) => h.toLowerCase().includes(p))) || '';

      setDateCol(findCol(['tanggal', 'tgl', 'date', 'waktu']) || parsed.headers[0]);
      setDescCol(findCol(['keterangan', 'deskripsi', 'catatan', 'uraian', 'desc', 'memo', 'note']) || parsed.headers[1] || parsed.headers[0]);

      const dCol = findCol(['debit', 'keluar', 'pengeluaran', 'out']);
      const cCol = findCol(['kredit', 'credit', 'masuk', 'pemasukan', 'in']);
      const aCol = findCol(['nominal', 'jumlah', 'amount', 'mutasi', 'nilai']);

      if (dCol || cCol) {
        setMode('debitCredit');
        setDebitCol(dCol);
        setCreditCol(cCol);
      } else {
        setMode('single');
        setAmountCol(aCol || parsed.headers[parsed.headers.length - 1]);
      }
      setStep(2);
    } catch {
      setError('Gagal membaca file. Gunakan format .csv, .xlsx, atau .xls.');
    }
  };

  const previewItems = useMemo(() => {
    if (rows.length === 0) return [];
    const results: {
      date: string;
      note: string;
      type: 'expense' | 'income';
      amount: number;
      categoryId: string;
    }[] = [];

    for (const row of rows) {
      const date = parseFlexibleDate(row[dateCol]);
      const note = String(row[descCol] || '').trim() || 'Mutasi Import';

      let type: 'expense' | 'income' = 'expense';
      let amount = 0;

      if (mode === 'debitCredit') {
        const debit = Math.abs(parseFlexibleAmount(debitCol ? row[debitCol] : 0));
        const credit = Math.abs(parseFlexibleAmount(creditCol ? row[creditCol] : 0));
        if (credit > 0 && debit === 0) {
          type = 'income';
          amount = credit;
        } else if (debit > 0) {
          type = 'expense';
          amount = debit;
        }
      } else {
        const val = parseFlexibleAmount(amountCol ? row[amountCol] : 0);
        if (val > 0) {
          type = 'income';
          amount = val;
        } else if (val < 0) {
          type = 'expense';
          amount = Math.abs(val);
        }
      }

      if (amount > 0) {
        results.push({
          date,
          note,
          type,
          amount: Math.round(amount),
          categoryId: autoMatchCategory(note, type, state.categories),
        });
      }
    }
    return results;
  }, [rows, dateCol, descCol, mode, amountCol, debitCol, creditCol, state.categories]);

  if (!open) return null;

  const resetAndClose = () => {
    setStep(1);
    setHeaders([]);
    setRows([]);
    setFileName('');
    setError('');
    onClose();
  };

  const handleImport = () => {
    if (previewItems.length === 0 || !walletId) return;
    addTransactionsBulk(
      previewItems.map((item) => ({
        type: item.type,
        amount: item.amount,
        date: item.date,
        walletId,
        categoryId: item.categoryId,
        note: item.note,
      }))
    );
    resetAndClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl bento-card rounded-b-none sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header + Step Pills */}
        <div className="px-6 pt-5 pb-4 border-b border-[#E8F0EB] dark:border-[#243029] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] flex items-center justify-center">
                <FileSpreadsheet size={18} />
              </span>
              <h2 className="text-base font-extrabold text-[#181E1A] dark:text-white">
                Import Mutasi CSV / Excel
              </h2>
            </div>
            <button
              onClick={resetAndClose}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
            >
              <X size={17} />
            </button>
          </div>

          {/* 3-Step Wizard Indicator */}
          <div className="flex items-center gap-2 text-[11px] font-bold">
            {[
              { n: 1, label: '1. Upload File' },
              { n: 2, label: '2. Mapping Kolom' },
              { n: 3, label: '3. Pratinjau & Import' },
            ].map((s) => (
              <span
                key={s.n}
                className={`px-3 py-1 rounded-full transition ${
                  step === s.n
                    ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                    : step > s.n
                    ? 'bg-[#E6F4EC] text-[#1E8E52] dark:bg-[#1E8E52]/20 dark:text-[#4ADE80]'
                    : 'bg-[#F4F8F6] dark:bg-[#202B24] text-slate-400'
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>

        {/* Wizard Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 1 && (
            <div className="py-6 flex flex-col items-center text-center gap-4 rounded-3xl border-2 border-dashed border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23]/50 px-6">
              <span className="w-14 h-14 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] flex items-center justify-center">
                <Upload size={24} />
              </span>
              <div>
                <p className="text-base font-extrabold text-[#181E1A] dark:text-white">
                  Upload Mutasi Bank atau E-Wallet
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  Mendukung file <strong>.csv, .xlsx, dan .xls</strong>. Kategori akan dicocokkan otomatis berdasarkan kata kunci (GoFood, Pertamina, PLN, IndiHome, dll).
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={downloadSampleImportCSV}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white dark:bg-[#171E1A] border border-[#DCE7E0] dark:border-[#2A382F] text-xs font-bold text-[#181E1A] dark:text-slate-200"
                >
                  <Download size={14} /> Download Template CSV
                </button>
                <label className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold cursor-pointer transition">
                  <Upload size={14} /> Pilih File Mutasi
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
              {error && (
                <p className="text-xs font-bold text-rose-600">{error}</p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="px-4 py-2.5 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-xs font-bold text-[#1E8E52] dark:text-[#4ADE80]">
                File terbaca: {fileName} ({rows.length} baris)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Masukkan ke Dompet</label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {state.wallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Format Nominal</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'single' | 'debitCredit')}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    <option value="debitCredit">Kolom Debit & Kredit Terpisah</option>
                    <option value="single">1 Kolom Nominal (+/-)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Kolom Tanggal</label>
                  <select
                    value={dateCol}
                    onChange={(e) => setDateCol(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Kolom Keterangan</label>
                  <select
                    value={descCol}
                    onChange={(e) => setDescCol(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                  >
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>

                {mode === 'debitCredit' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1.5">Kolom Debit (Keluar)</label>
                      <select
                        value={debitCol}
                        onChange={(e) => setDebitCol(e.target.value)}
                        className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                      >
                        <option value="">-- Tidak ada --</option>
                        {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1.5">Kolom Kredit (Masuk)</label>
                      <select
                        value={creditCol}
                        onChange={(e) => setCreditCol(e.target.value)}
                        className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                      >
                        <option value="">-- Tidak ada --</option>
                        {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Kolom Nominal (Negatif = Keluar, Positif = Masuk)</label>
                    <select
                      value={amountCol}
                      onChange={(e) => setAmountCol(e.target.value)}
                      className="w-full px-4 py-2.5 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                    >
                      {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#181E1A] dark:text-slate-200">
                Siap mengimport <span className="text-[#1E8E52]">{previewItems.length} transaksi</span> ke dompet{' '}
                <strong>{state.wallets.find((w) => w.id === walletId)?.name}</strong>:
              </p>
              <div className="max-h-64 overflow-y-auto rounded-2xl border border-[#E2EBE5] dark:border-[#243029]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Tanggal</th>
                      <th className="py-2.5 px-3">Keterangan</th>
                      <th className="py-2.5 px-3">Kategori</th>
                      <th className="py-2.5 px-3 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8F0EB] dark:divide-[#243029]">
                    {previewItems.slice(0, 50).map((it, idx) => {
                      const cat = state.categories.find((c) => c.id === it.categoryId);
                      return (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 whitespace-nowrap">{formatDateID(it.date)}</td>
                          <td className="py-2.5 px-3">{it.note}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap">{cat?.name || '-'}</td>
                          <td
                            className={`py-2.5 px-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                              it.type === 'income' ? 'text-[#1E8E52]' : 'text-rose-600'
                            }`}
                          >
                            {it.type === 'income' ? '+' : '-'}
                            {formatIDR(it.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Wizard Footer */}
        <div className="px-6 py-4 border-t border-[#E8F0EB] dark:border-[#243029] flex items-center justify-between gap-2 bg-white/95 dark:bg-[#171E1A]/95">
          {step > 1 ? (
            <button
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#F2F6F4] dark:bg-[#202B24] text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <ChevronLeft size={15} /> Kembali
            </button>
          ) : (
            <button
              onClick={resetAndClose}
              className="px-4 py-2.5 rounded-full bg-[#F2F6F4] dark:bg-[#202B24] text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              Batal
            </button>
          )}

          {step === 2 && (
            <button
              disabled={previewItems.length === 0}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] disabled:opacity-40 text-white text-xs font-bold transition"
            >
              Lanjut Pratinjau ({previewItems.length}) <ChevronRight size={15} />
            </button>
          )}

          {step === 3 && (
            <button
              disabled={previewItems.length === 0}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] disabled:opacity-40 text-white text-xs font-bold transition"
            >
              <CheckCircle2 size={15} /> Import {previewItems.length} Transaksi
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
