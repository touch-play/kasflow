import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Check,
  Mic,
  MicOff,
  Delete,
  Calendar,
  ChevronDown,
  BookmarkPlus,
  Calculator,
  Settings,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import type { QuickTemplate, Transaction, TransactionType } from '../types/finance';
import {
  formatCompactIDR,
  formatDateID,
  getTodayISO,
  getYesterdayISO,
} from '../utils/format';
import {
  parseIndonesianVoiceMulti,
  type ParsedVoiceTx,
} from '../utils/voiceParser';
import { CategoryIcon } from './CategoryIcon';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  editingTx?: Transaction | null;
  defaultType?: TransactionType;
  defaultWalletId?: string;
  startWithVoice?: boolean;
  onManageCategories?: () => void;
}

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function evaluateSimpleExpr(expr: string): number {
  const cleaned = expr.replace(/[^0-9+\-]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.match(/[+-]?\d+/g);
  if (!parts) return 0;
  const total = parts.reduce((sum, token) => sum + parseInt(token, 10), 0);
  return Math.max(0, total);
}

function formatExprDisplay(expr: string): string {
  if (!expr) return '0';
  return expr.replace(/\d+/g, (num) => new Intl.NumberFormat('id-ID').format(Number(num)));
}

const CATEGORY_SUBTAGS: Record<string, string[]> = {
  cat_makan: ['Sarapan', 'Makan Siang', 'Makan Malam', 'Ngopi', 'Jajan'],
  cat_transport: ['Bensin', 'Parkir', 'Ojol', 'Tol', 'KRL/MRT'],
  cat_belanja: ['Groceries', 'Online Shop', 'Skincare', 'Kebutuhan'],
  cat_tagihan: ['Kost', 'Listrik', 'Internet', 'Pulsa'],
  cat_hiburan: ['Nonton', 'Langganan', 'Nongkrong'],
};
const UNIVERSAL_TAGS = ['Reimburse', 'Split Bill', 'CC/Paylater'];

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  onClose,
  editingTx,
  defaultType = 'expense',
  defaultWalletId,
  startWithVoice = false,
  onManageCategories,
}) => {
  const {
    state,
    addTransaction,
    addTransactionsBulk,
    updateTransaction,
    addTemplate,
    deleteTemplate,
  } = useFinance();

  const [type, setType] = useState<TransactionType>(defaultType);
  const [expr, setExpr] = useState('');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  // Compact popovers
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [noteFocused, setNoteFocused] = useState(false);

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const [voiceBatch, setVoiceBatch] = useState<ParsedVoiceTx[]>([]);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);

  const filteredCategories = state.categories.filter((c) => c.type === type);
  const templates = state.templates || [];
  const computedAmount = evaluateSimpleExpr(expr);
  const hasMathOp = /[+-]/.test(expr.slice(1));

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  };

  const startVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setVoiceFeedback('Browser ini belum mendukung input suara.');
      return;
    }

    stopVoice();
    const rec = new SR();
    rec.lang = 'id-ID';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        const items = parseIndonesianVoiceMulti(transcript, state.wallets, state.categories);
        if (items.length >= 2) {
          setVoiceBatch(items);
          setVoiceFeedback(`Terdeteksi ${items.length} transaksi sekaligus!`);
        } else {
          const parsed = items[0];
          setVoiceBatch([]);
          setType(parsed.type);
          if (parsed.amount > 0) setExpr(String(parsed.amount));
          if (parsed.walletId) setWalletId(parsed.walletId);
          if (parsed.categoryId) setCategoryId(parsed.categoryId);
          setNote(parsed.note);
          setVoiceFeedback(`"${transcript}"`);
        }
      }
    };

    rec.onerror = (e) => {
      setVoiceFeedback(
        e.error === 'not-allowed'
          ? 'Izin mic ditolak (butuh HTTPS di HP).'
          : 'Suara tidak terdeteksi, coba lagi.'
      );
      setIsListening(false);
    };
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setVoiceBatch([]);
    setVoiceFeedback('Mendengarkan... Misal: "Kopi 25rb dan parkir 5rb"');
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (!open) {
      stopVoice();
      setShowWalletPicker(false);
      setShowDatePicker(false);
      setNoteFocused(false);
      return;
    }
    setError('');
    setVoiceFeedback('');
    setVoiceBatch([]);
    setShowWalletPicker(false);
    setShowDatePicker(false);
    if (editingTx) {
      setType(editingTx.type);
      setExpr(String(editingTx.amount));
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId || '');
      setCategoryId(editingTx.categoryId || '');
      setDate(editingTx.date);
      setNote(editingTx.note);
    } else {
      setType(defaultType);
      setExpr('');
      const firstWallet = defaultWalletId || state.wallets[0]?.id || '';
      const secondWallet = state.wallets.find((w) => w.id !== firstWallet)?.id || '';
      setWalletId(firstWallet);
      setToWalletId(secondWallet);
      const firstCat = state.categories.find(
        (c) => c.type === (defaultType === 'transfer' ? 'expense' : defaultType)
      );
      setCategoryId(firstCat?.id || '');
      setDate(getTodayISO());
      setNote('');
      if (startWithVoice) {
        setTimeout(() => startVoice(), 150);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingTx, defaultType, defaultWalletId, startWithVoice]);

  useEffect(() => {
    if (type === 'transfer') return;
    const valid = state.categories.some((c) => c.id === categoryId && c.type === type);
    if (!valid) {
      const first = state.categories.find((c) => c.type === type);
      if (first) setCategoryId(first.id);
    }
  }, [type, categoryId, state.categories]);

  // Desktop physical keyboard support for numpad
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === '+' || e.key === '-') {
        e.preventDefault();
        handleOperator(e.key);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        stopVoice();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  const handleDigit = (d: string) => {
    setError('');
    setExpr((prev) => {
      if (prev.length >= 14) return prev;
      if (prev === '' && (d === '0' || d === '000')) return '';
      return prev + d;
    });
  };

  const handleBackspace = () => {
    setExpr((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setExpr('');
  };

  const handleOperator = (op: '+' | '-') => {
    setExpr((prev) => {
      if (!prev) return '';
      if (prev.endsWith('+') || prev.endsWith('-')) return prev.slice(0, -1) + op;
      return prev + op;
    });
  };

  const handleEvalOrPlus = () => {
    if (hasMathOp) {
      const res = evaluateSimpleExpr(expr);
      setExpr(res > 0 ? String(res) : '');
    } else {
      handleOperator('+');
    }
  };

  const applyTemplate = (tpl: QuickTemplate) => {
    setType(tpl.type);
    setExpr(String(tpl.amount));
    if (state.wallets.some((w) => w.id === tpl.walletId)) setWalletId(tpl.walletId);
    if (state.categories.some((c) => c.id === tpl.categoryId)) setCategoryId(tpl.categoryId);
    setNote(tpl.note);
    setError('');
  };

  const handleSaveAsTemplate = () => {
    if (type === 'transfer' || computedAmount <= 0 || !categoryId || !walletId) {
      setError('Isi nominal & kategori dulu untuk simpan favorit.');
      return;
    }
    const name = note.trim() || state.categories.find((c) => c.id === categoryId)?.name || 'Favorit';
    addTemplate({
      name,
      type,
      amount: computedAmount,
      walletId,
      categoryId,
      note: name,
    });
    setVoiceFeedback(`Template "${name}" tersimpan!`);
    setTimeout(() => setVoiceFeedback(''), 2000);
  };

  const handleSubmit = () => {
    const amount = evaluateSimpleExpr(expr);
    if (amount <= 0) {
      setError('Masukkan nominal dulu');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet dulu');
      return;
    }
    if (type === 'transfer' && (!toWalletId || toWalletId === walletId)) {
      setError('Pilih dompet tujuan berbeda');
      return;
    }

    const payload = {
      type,
      amount,
      date,
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      categoryId: type === 'transfer' ? undefined : categoryId,
      note:
        note.trim() ||
        (type === 'transfer'
          ? `Transfer ke ${state.wallets.find((w) => w.id === toWalletId)?.name || 'Dompet'}`
          : state.categories.find((c) => c.id === categoryId)?.name || 'Transaksi'),
    };

    if (editingTx) {
      updateTransaction(editingTx.id, payload);
    } else {
      addTransaction(payload);
    }
    stopVoice();
    onClose();
  };

  const activeWallet = state.wallets.find((w) => w.id === walletId);
  const shortDateLabel =
    date === getTodayISO()
      ? 'Hari ini'
      : date === getYesterdayISO()
      ? 'Kemarin'
      : formatDateID(date).slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => {
        stopVoice();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[100vw] sm:max-w-[420px] bg-[#F5F9F6] dark:bg-[#131916] rounded-t-[28px] sm:rounded-[28px] shadow-2xl border border-[#E2EBE5] dark:border-[#243029] overflow-hidden flex flex-col max-h-[95dvh]"
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Top Bar: Compact Type Switcher + Voice & Close */}
        <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-2">
          <div className="inline-flex items-center p-1 rounded-full bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] shadow-2xs">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                type === 'expense'
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <ArrowUpRight size={14} />
              {type === 'expense' && <span>Pengeluaran</span>}
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                type === 'income'
                  ? 'bg-[#1E8E52] text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <ArrowDownLeft size={14} />
              {type === 'income' && <span>Pemasukan</span>}
            </button>
            <button
              type="button"
              onClick={() => setType('transfer')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                type === 'transfer'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <ArrowLeftRight size={14} />
              {type === 'transfer' && <span>Transfer</span>}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {!editingTx && (
              <button
                type="button"
                onClick={isListening ? stopVoice : startVoice}
                aria-label="Input Suara"
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition ${
                  isListening
                    ? 'bg-rose-500 border-rose-500 text-white animate-pulse'
                    : 'bg-white dark:bg-[#1C2520] border-[#E2EBE5] dark:border-[#28362E] text-[#1E8E52]'
                }`}
              >
                {isListening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopVoice();
                onClose();
              }}
              aria-label="Tutup"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-slate-500"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Category Horizontal Icon Row (Ollo Style) OR Transfer Wallet Picker */}
        <div className="px-4 pt-2 pb-1">
          {type === 'transfer' ? (
            <div className="p-3 rounded-2xl bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] flex items-center justify-between gap-2">
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="flex-1 text-xs font-bold bg-transparent text-[#181E1A] dark:text-white focus:outline-none"
              >
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id} className="text-slate-900">
                    Dari: {w.name}
                  </option>
                ))}
              </select>
              <ArrowLeftRight size={15} className="text-sky-600 shrink-0" />
              <select
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="flex-1 text-xs font-bold bg-transparent text-[#181E1A] dark:text-white focus:outline-none text-right"
              >
                {state.wallets
                  .filter((w) => w.id !== walletId)
                  .map((w) => (
                    <option key={w.id} value={w.id} className="text-slate-900">
                      Ke: {w.name}
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div className="flex items-start gap-3 overflow-x-auto no-scrollbar py-1">
              {filteredCategories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-[64px] group"
                  >
                    <span
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
                        selected
                          ? 'text-white scale-105 shadow-md ring-4 ring-[#1E8E52]/20'
                          : 'bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-slate-600 dark:text-slate-300'
                      }`}
                      style={selected ? { backgroundColor: cat.color } : undefined}
                    >
                      <CategoryIcon name={cat.icon} size={20} />
                    </span>
                    <span
                      className={`text-[10px] leading-tight text-center ${
                        selected
                          ? 'font-extrabold text-[#181E1A] dark:text-white'
                          : 'font-semibold text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {cat.name.split(' & ')[0]}
                    </span>
                  </button>
                );
              })}
              {onManageCategories && (
                <button
                  type="button"
                  onClick={onManageCategories}
                  className="flex flex-col items-center gap-1.5 shrink-0 w-[64px] group"
                >
                  <span className="w-12 h-12 rounded-full flex items-center justify-center border border-dashed border-[#1E8E52]/60 text-[#1E8E52] bg-[#E6F4EC]/50 dark:bg-[#1E8E52]/15">
                    <Settings size={18} />
                  </span>
                  <span className="text-[10px] leading-tight text-center font-bold text-[#1E8E52]">
                    Atur
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Light Quick Templates & Contextual Sub-Tags Strip */}
        {!editingTx && type !== 'transfer' && (
          <div className="px-4 py-1 space-y-1.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(state.categories.find((c) => c.id === categoryId)?.subTags?.length
                ? state.categories.find((c) => c.id === categoryId)!.subTags!
                : CATEGORY_SUBTAGS[categoryId] || []
              ).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNote((prev) => (prev ? `${prev} · ${tag}` : tag))}
                  className="px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold shrink-0 hover:brightness-95 transition"
                >
                  {tag}
                </button>
              ))}
              {UNIVERSAL_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNote((prev) => (prev.includes(tag) ? prev : prev ? `${prev} #${tag}` : `#${tag}`))}
                  className="px-2.5 py-1 rounded-full bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-slate-500 dark:text-slate-300 text-[11px] font-semibold shrink-0"
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {templates.map((tpl) => (
                <span
                  key={tpl.id}
                  className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-[11px] shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="font-bold text-[#181E1A] dark:text-slate-200 hover:text-[#1E8E52]"
                  >
                    {tpl.name}{' '}
                    <span className="text-slate-400 font-semibold tabular-nums">
                      {formatCompactIDR(tpl.amount).replace('Rp ', '')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTemplate(tpl.id)}
                    className="text-slate-300 hover:text-rose-500"
                    aria-label="Hapus favorit"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={handleSaveAsTemplate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-[#1E8E52]/50 text-[11px] font-bold text-[#1E8E52] shrink-0"
              >
                <BookmarkPlus size={12} /> Favorit
              </button>
            </div>
          </div>
        )}

        {/* Multi-Transaction Voice Batch Card */}
        {voiceBatch.length >= 2 && (
          <div className="mx-4 my-2 p-3.5 rounded-2xl bg-[#E6F4EC] dark:bg-[#1E8E52]/20 border border-[#1E8E52]/30 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#1E8E52] dark:text-[#4ADE80]">
              <span>{voiceBatch.length} transaksi terdeteksi dari suara</span>
              <button
                type="button"
                onClick={() => setVoiceBatch([])}
                className="text-slate-500 hover:text-rose-500"
              >
                <X size={14} />
              </button>
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {voiceBatch.map((it, idx) => (
                <div key={idx} className="flex justify-between text-xs font-bold text-[#181E1A] dark:text-white">
                  <span className="truncate pr-2">{it.note}</span>
                  <span className="tabular-nums shrink-0">
                    {formatCompactIDR(it.amount)}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                addTransactionsBulk(
                  voiceBatch.map((it) => ({
                    type: it.type,
                    amount: it.amount,
                    date,
                    walletId: it.walletId || walletId || state.wallets[0]?.id || '',
                    categoryId: it.categoryId || categoryId,
                    note: it.note,
                  }))
                );
                setVoiceBatch([]);
                stopVoice();
                onClose();
              }}
              className="w-full py-2 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold transition"
            >
              Simpan Semua ({voiceBatch.length} Transaksi)
            </button>
          </div>
        )}

        {/* Airy Centered Amount Display (Ollo Focal Point) */}
        <div className="px-5 py-4 sm:py-5 flex flex-col items-center justify-center text-center">
          <div className="flex items-center justify-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/25 text-[#1E8E52] dark:text-[#4ADE80] text-sm font-extrabold">
              Rp
            </span>
            <span className="text-4xl font-extrabold tracking-tight text-[#181E1A] dark:text-white tabular-nums break-all">
              {formatExprDisplay(expr)}
            </span>
          </div>
          {hasMathOp ? (
            <p className="text-xs font-bold text-[#1E8E52] mt-1 tabular-nums">
              = Rp {new Intl.NumberFormat('id-ID').format(computedAmount)}
            </p>
          ) : voiceFeedback ? (
            <p className="text-xs font-semibold text-[#1E8E52] mt-1">{voiceFeedback}</p>
          ) : error ? (
            <p className="text-xs font-bold text-rose-500 mt-1">{error}</p>
          ) : (
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              Masukkan jumlah lewat keypad di bawah
            </p>
          )}
        </div>

        {/* Inline Wallet Picker Popover */}
        {showWalletPicker && type !== 'transfer' && (
          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {state.wallets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setWalletId(w.id);
                  setShowWalletPicker(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                  walletId === w.id
                    ? 'bg-[#181E1A] text-white border-[#181E1A] dark:bg-[#1E8E52] dark:border-[#1E8E52]'
                    : 'bg-white dark:bg-[#1C2520] text-slate-700 dark:text-slate-200 border-[#E2EBE5] dark:border-[#28362E]'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: w.color }} />
                {w.name}
              </button>
            ))}
          </div>
        )}

        {/* Inline Date Picker Popover */}
        {showDatePicker && (
          <div className="px-4 pb-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDate(getTodayISO());
                setShowDatePicker(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                date === getTodayISO()
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'bg-white dark:bg-[#1C2520] text-slate-600 dark:text-slate-300'
              }`}
            >
              Hari ini
            </button>
            <button
              type="button"
              onClick={() => {
                setDate(getYesterdayISO());
                setShowDatePicker(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                date === getYesterdayISO()
                  ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                  : 'bg-white dark:bg-[#1C2520] text-slate-600 dark:text-slate-300'
              }`}
            >
              Kemarin
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setShowDatePicker(false);
              }}
              className="flex-1 px-3 py-1.5 rounded-full text-xs font-bold bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-[#181E1A] dark:text-white"
            />
          </div>
        )}

        {/* Compact Note + Wallet Pill Row */}
        <div className="px-4 pb-3 flex items-center gap-2">
          <input
            type="text"
            value={note}
            onFocus={() => setNoteFocused(true)}
            onBlur={() => setNoteFocused(false)}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                (e.target as HTMLInputElement).blur();
              }
            }}
            placeholder="Tambah catatan..."
            className="flex-1 min-w-0 px-4 py-2.5 text-xs font-medium rounded-full bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-[#181E1A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E8E52]"
          />
          {type !== 'transfer' && (
            <button
              type="button"
              onClick={() => {
                setShowWalletPicker((v) => !v);
                setShowDatePicker(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white dark:bg-[#1C2520] border border-[#E2EBE5] dark:border-[#28362E] text-xs font-bold text-[#181E1A] dark:text-slate-100 shrink-0"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeWallet?.color || '#1E8E52' }}
              />
              <span>{activeWallet?.name?.split(' ')[0] || 'Dompet'}</span>
              <ChevronDown size={13} className="text-slate-400" />
            </button>
          )}
        </div>

        {/* Built-in Ollo-Style 4x4 Custom Numpad (Hidden while typing note on mobile) */}
        <div
          className={`px-3 pb-4 pt-1 grid grid-cols-4 gap-2 ${
            noteFocused ? 'hidden sm:grid' : 'grid'
          }`}
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {/* Row 1 */}
          {['1', '2', '3'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] hover:bg-[#EAF3ED] dark:hover:bg-[#25332B] text-lg font-extrabold text-[#181E1A] dark:text-white shadow-2xs active:scale-95 transition"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus"
            className="h-12 sm:h-13 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center active:scale-95 transition"
          >
            <Delete size={20} />
          </button>

          {/* Row 2 */}
          {['4', '5', '6'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] hover:bg-[#EAF3ED] dark:hover:bg-[#25332B] text-lg font-extrabold text-[#181E1A] dark:text-white shadow-2xs active:scale-95 transition"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleEvalOrPlus}
            title="Tambah (+ / =)"
            className="h-12 sm:h-13 rounded-2xl bg-[#E6F4EC] dark:bg-[#1E8E52]/25 text-[#1E8E52] dark:text-[#4ADE80] font-extrabold text-base flex items-center justify-center active:scale-95 transition"
          >
            {hasMathOp ? '=' : <Calculator size={18} />}
          </button>

          {/* Row 3 */}
          {['7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] hover:bg-[#EAF3ED] dark:hover:bg-[#25332B] text-lg font-extrabold text-[#181E1A] dark:text-white shadow-2xs active:scale-95 transition"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setShowDatePicker((v) => !v);
              setShowWalletPicker(false);
            }}
            className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] text-[#181E1A] dark:text-slate-200 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition shadow-2xs"
          >
            <Calendar size={13} className="text-[#1E8E52]" />
            <span className="text-[10px] font-bold leading-none">{shortDateLabel}</span>
          </button>

          {/* Row 4 */}
          <button
            type="button"
            onClick={handleClear}
            className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] text-sm font-extrabold text-slate-400 hover:text-rose-500 active:scale-95 transition shadow-2xs"
          >
            C
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] hover:bg-[#EAF3ED] dark:hover:bg-[#25332B] text-lg font-extrabold text-[#181E1A] dark:text-white shadow-2xs active:scale-95 transition"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleDigit('000')}
            className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#1C2520] hover:bg-[#EAF3ED] dark:hover:bg-[#25332B] text-base font-extrabold text-[#1E8E52] dark:text-[#4ADE80] shadow-2xs active:scale-95 transition"
          >
            000
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            aria-label="Simpan Transaksi"
            className="h-12 sm:h-13 rounded-2xl bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#25A761] text-white flex items-center justify-center shadow-lg active:scale-95 transition"
          >
            <Check size={24} strokeWidth={2.75} />
          </button>
        </div>
      </div>
    </div>
  );
};
