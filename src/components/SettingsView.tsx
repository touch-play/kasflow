import React, { useState } from 'react';
import {
  Download,
  Upload,
  Trash2,
  Plus,
  Shield,
  Smartphone,
  RotateCcw,
  Sparkles,
  CalendarRange,
  Edit3,
  X,
} from 'lucide-react';
import { useFinance } from '../store/useFinanceStore';
import type { Category, CategoryType } from '../types/finance';
import { exportTransactionsToExcel } from '../utils/excel';
import { CategoryIcon } from './CategoryIcon';

const CAT_COLORS = [
  '#1E8E52', '#f97316', '#3b82f6', '#ec4899', '#8b5cf6',
  '#eab308', '#ef4444', '#06b6d4', '#14b8a6', '#dc2626',
  '#6366f1', '#64748b',
];

const CAT_ICONS = [
  'Utensils', 'Coffee', 'Car', 'ShoppingBag', 'Zap', 'Gamepad2',
  'HeartPulse', 'GraduationCap', 'CreditCard', 'Gift', 'Home',
  'Smartphone', 'Plane', 'Briefcase', 'Laptop', 'TrendingUp',
  'Sparkles', 'PiggyBank', 'Target', 'ShieldCheck', 'MoreHorizontal',
];

export const SettingsView: React.FC = () => {
  const {
    state,
    setTrackingMode,
    setPaydayStartDay,
    addCategory,
    updateCategory,
    deleteCategory,
    exportBackupJSON,
    importBackupJSON,
    startFreshEmpty,
    loadDemoData,
  } = useFinance();

  const [catTab, setCatTab] = useState<CategoryType>('expense');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<CategoryType>('expense');
  const [catIcon, setCatIcon] = useState('Utensils');
  const [catColor, setCatColor] = useState(CAT_COLORS[0]);
  const [catSubTagsStr, setCatSubTagsStr] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatType(catTab);
    setCatIcon(catTab === 'income' ? 'Sparkles' : 'ShoppingBag');
    setCatColor(CAT_COLORS[0]);
    setCatSubTagsStr('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatType(cat.type);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatSubTagsStr((cat.subTags || []).join(', '));
    setCatModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const subTags = catSubTagsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingCat) {
      updateCategory(editingCat.id, {
        name: catName.trim(),
        type: catType,
        icon: catIcon,
        color: catColor,
        subTags: subTags.length > 0 ? subTags : undefined,
      });
    } else {
      addCategory({
        name: catName.trim(),
        type: catType,
        icon: catIcon,
        color: catColor,
        subTags: subTags.length > 0 ? subTags : undefined,
      });
    }
    setCatModalOpen(false);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KasFlow_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON berhasil diunduh! Simpan di Google Drive / iCloud kamu biar aman.');
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJSON(text);
    setStatusMsg(res.ok ? 'Data berhasil dipulihkan dari file backup!' : res.error || 'Gagal restore.');
  };

  const visibleCategories = state.categories.filter((c) => c.type === catTab);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="px-1">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] dark:text-[#4ADE80] text-[11px] font-bold">
          100% Lokal & Privat · Tanpa Langganan
        </span>
        <h2 className="text-2xl font-extrabold text-[#181E1A] dark:text-white mt-2">
          Pengaturan, Kategori & Backup Data
        </h2>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 border border-[#1E8E52]/30 text-xs font-bold text-[#1E8E52] dark:text-[#4ADE80]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Tracking Mode Selector Bento Card */}
        <div className="md:col-span-12 bento-card p-6 space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
              Mode Pencatatan Keuangan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pilih gaya pencatatan yang paling nyaman buatmu—bisa diubah kapan saja tanpa menghapus data.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTrackingMode('expense_only')}
              className={`p-4 rounded-2xl border text-left transition ${
                (state.trackingMode || 'expense_only') === 'expense_only'
                  ? 'border-[#1E8E52] bg-[#E6F4EC]/70 dark:bg-[#1E8E52]/20 ring-1 ring-[#1E8E52]'
                  : 'border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#181E1A] dark:text-white">
                  Fokus Pengeluaran
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1E8E52] text-white text-[10px] font-bold shrink-0">
                  Privasi Maksimal
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                Gak perlu masukin gaji atau saldo bank asli. Fokus penuh ke total pengeluaran, plafon budget, batas aman/hari, dan sumber bayar (tanpa angka saldo minus).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTrackingMode('full_cashflow')}
              className={`p-4 rounded-2xl border text-left transition ${
                state.trackingMode === 'full_cashflow'
                  ? 'border-[#181E1A] bg-[#181E1A]/5 dark:border-[#1E8E52] dark:bg-[#1E8E52]/20 ring-1 ring-[#181E1A] dark:ring-[#1E8E52]'
                  : 'border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#181E1A] dark:text-white">
                  Cashflow Penuh (Net Worth)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold shrink-0">
                  Lengkap
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                Catat saldo awal rekening, pemasukan, pengeluaran, dan transfer untuk melacak Total Kekayaan (Net Worth), Rasio Tabungan, dan Ketahanan Dana Darurat.
              </p>
            </button>
          </div>
        </div>

        {/* Ollo-Style Full Category Manager */}
        <div className="md:col-span-12 bento-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
                Kelola Kategori (Nama, Ikon, Warna & Sub-Tag)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tap kategori mana saja untuk mengubah nama, ikon, warna, atau sub-tag cepatnya.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex p-1 rounded-full bg-[#F2F6F4] dark:bg-[#1F2A23]">
                <button
                  type="button"
                  onClick={() => setCatTab('expense')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                    catTab === 'expense'
                      ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                      : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  Pengeluaran
                </button>
                <button
                  type="button"
                  onClick={() => setCatTab('income')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                    catTab === 'income'
                      ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                      : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  Pemasukan
                </button>
              </div>
              <button
                type="button"
                onClick={openAddCategory}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold transition shrink-0"
              >
                <Plus size={14} /> Kategori Baru
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#F6FAF7] dark:bg-[#1F2A23] border border-[#E2EBE5] dark:border-[#2A382F]"
              >
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} size={18} />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-[#181E1A] dark:text-white leading-snug">
                      {cat.name}
                    </p>
                    {cat.subTags && cat.subTags.length > 0 && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {cat.subTags.slice(0, 3).join(' · ')}
                      </p>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-[#1E8E52] hover:bg-white dark:hover:bg-[#171E1A] transition"
                    title="Edit Kategori"
                  >
                    <Edit3 size={14} />
                  </button>
                  {visibleCategories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus kategori "${cat.name}"?`)) deleteCategory(cat.id);
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      title="Hapus Kategori"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Payday Cycle Card */}
        <div className="md:col-span-12 bento-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] flex items-center justify-center shrink-0">
              <CalendarRange size={19} />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
                Siklus Tanggal Gajian (Periode Pencatatan)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Atur tanggal mulai siklus budget bulananmu (misal Tgl 25 → siklus 25 bulan lalu s/d 24 bulan ini).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {[1, 25, 28].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setPaydayStartDay(d)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition ${
                  (state.paydayStartDay || 1) === d
                    ? 'bg-[#181E1A] text-white border-[#181E1A] dark:bg-[#1E8E52] dark:border-[#1E8E52]'
                    : 'bg-[#F4F8F6] dark:bg-[#202B24] border-[#DCE7E0] dark:border-[#2A382F] text-slate-700 dark:text-slate-200'
                }`}
              >
                Tgl {d}
              </button>
            ))}
            <select
              value={state.paydayStartDay || 1}
              onChange={(e) => setPaydayStartDay(Number(e.target.value))}
              className="px-3.5 py-2 text-xs font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
            >
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  Tgl {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Backup & Restore Bento Card */}
        <div className="md:col-span-7 bento-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#E6F4EC] dark:bg-[#1E8E52]/20 text-[#1E8E52] flex items-center justify-center">
              <Shield size={18} />
            </span>
            <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
              Backup, Restore & Export Data
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Semua data keuanganmu tersimpan langsung di penyimpanan browser perangkat ini. Biasakan klik <strong>Backup JSON</strong> sebulan sekali untuk cadangan.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white text-xs font-bold transition"
            >
              <Download size={15} /> Backup Full JSON
            </button>
            <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] border border-[#DCE7E0] dark:border-[#2A382F] text-[#181E1A] dark:text-slate-200 hover:border-[#1E8E52]/50 text-xs font-bold cursor-pointer transition">
              <Upload size={15} /> Restore JSON
              <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
            </label>
            <button
              onClick={() =>
                exportTransactionsToExcel(
                  state.transactions,
                  state.wallets,
                  state.categories,
                  'KasFlow_Semua_Transaksi.xlsx'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F4F8F6] dark:bg-[#202B24] border border-[#DCE7E0] dark:border-[#2A382F] text-[#181E1A] dark:text-slate-200 hover:border-[#1E8E52]/50 text-xs font-bold transition"
            >
              <Download size={15} /> Export Excel
            </button>
          </div>
        </div>

        {/* PWA Install Guide */}
        <div className="md:col-span-5 bento-dark-focus p-6 text-white space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-white/10 text-[#4ADE80] flex items-center justify-center">
              <Smartphone size={18} />
            </span>
            <h3 className="text-base font-extrabold text-white">
              Install ke HP (PWA)
            </h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong>Android (Chrome):</strong> Menu titik tiga (⋮) → <em>Install app</em> / <em>Tambahkan ke layar utama</em>.<br /><br />
            <strong>iPhone (Safari):</strong> Tekan tombol <em>Share</em> → pilih <em>Add to Home Screen</em>.
          </p>
        </div>

        {/* Reset / Demo Zone */}
        <div className="md:col-span-12 rounded-3xl p-6 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
              Reset Data atau Muat Contoh
            </h3>
            <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-0.5">
              Bersihkan semua transaksi untuk mulai dari nol, atau muat ulang data contoh untuk simulasi.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                if (confirm('Muat ulang data contoh (Demo Mode)? Data saat ini akan terganti.')) {
                  loadDemoData();
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <Sparkles size={14} /> Muat Data Demo
            </button>
            <button
              onClick={() => {
                if (confirm('Hapus semua transaksi & mulai kosong dari awal?')) {
                  startFreshEmpty();
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              <RotateCcw size={14} /> Reset Kosong
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bento-card rounded-b-none sm:rounded-3xl p-6 shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: catColor }}
                >
                  <CategoryIcon name={catIcon} size={18} />
                </span>
                <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
                  {editingCat ? 'Edit Kategori' : 'Kategori Baru'}
                </h3>
              </div>
              <button
                onClick={() => setCatModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Nama Kategori</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Contoh: Ngopi & Nongkrong, Skincare"
                  className="w-full px-4 py-2.5 text-sm font-bold rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCatType('expense')}
                    className={`py-2 rounded-full text-xs font-bold border transition ${
                      catType === 'expense'
                        ? 'bg-[#181E1A] text-white border-[#181E1A] dark:bg-[#1E8E52] dark:border-[#1E8E52]'
                        : 'border-[#DCE7E0] dark:border-[#2A382F] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatType('income')}
                    className={`py-2 rounded-full text-xs font-bold border transition ${
                      catType === 'income'
                        ? 'bg-[#1E8E52] text-white border-[#1E8E52]'
                        : 'border-[#DCE7E0] dark:border-[#2A382F] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Pemasukan
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Warna</label>
                <div className="flex flex-wrap gap-2">
                  {CAT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCatColor(c)}
                      className={`w-7 h-7 rounded-full transition ${
                        catColor === c ? 'ring-2 ring-offset-2 ring-[#181E1A] dark:ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Pilih Ikon</label>
                <div className="grid grid-cols-7 gap-1.5">
                  {CAT_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setCatIcon(ic)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center border transition ${
                        catIcon === ic
                          ? 'border-[#181E1A] bg-[#181E1A] text-white dark:border-[#1E8E52] dark:bg-[#1E8E52]'
                          : 'border-[#DCE7E0] dark:border-[#2A382F] text-slate-500 hover:bg-[#F4F8F6]'
                      }`}
                    >
                      <CategoryIcon name={ic} size={17} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">
                  Sub-Tag Cepat (pisahkan dengan koma, opsional)
                </label>
                <input
                  type="text"
                  value={catSubTagsStr}
                  onChange={(e) => setCatSubTagsStr(e.target.value)}
                  placeholder="Contoh: Sarapan, Makan Siang, Ngopi"
                  className="w-full px-4 py-2.5 text-xs rounded-full border border-[#DCE7E0] dark:border-[#2A382F] bg-[#F7FAF8] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white font-bold text-sm transition"
              >
                {editingCat ? 'Simpan Perubahan Kategori' : 'Tambah Kategori'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
