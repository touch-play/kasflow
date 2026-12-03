import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ReceiptText,
  Wallet as WalletIcon,
  PieChart,
  CalendarClock,
  Target,
  BarChart3,
  Settings,
  Plus,
  Eye,
  EyeOff,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  X,
  Users,
} from 'lucide-react';
import { FinanceProvider, useFinance } from './store/useFinanceStore';
import type { NavTab, Transaction, TransactionType } from './types/finance';
import { formatMonthLabel, formatMonthShort, shiftMonthKey } from './utils/format';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { WalletsView } from './components/WalletsView';
import { BudgetsView } from './components/BudgetsView';
import { RecurringView } from './components/RecurringView';
import { GoalsView } from './components/GoalsView';
import { DebtsView } from './components/DebtsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { QuickAddModal } from './components/QuickAddModal';
import { ImportStatementModal } from './components/ImportStatementModal';

const MAIN_NAV: { id: NavTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Beranda', shortLabel: 'Beranda', icon: <LayoutDashboard size={17} /> },
  { id: 'transactions', label: 'Transaksi', shortLabel: 'Transaksi', icon: <ReceiptText size={17} /> },
  { id: 'wallets', label: 'Dompet', shortLabel: 'Dompet', icon: <WalletIcon size={17} /> },
  { id: 'budgets', label: 'Budget', shortLabel: 'Budget', icon: <PieChart size={17} /> },
  { id: 'recurring', label: 'Tagihan', shortLabel: 'Tagihan', icon: <CalendarClock size={17} /> },
  { id: 'goals', label: 'Target', shortLabel: 'Target', icon: <Target size={17} /> },
  { id: 'debts', label: 'Utang', shortLabel: 'Utang', icon: <Users size={17} /> },
  { id: 'analytics', label: 'Analitik', shortLabel: 'Analitik', icon: <BarChart3 size={17} /> },
];

const MORE_MENU_ITEMS: { id: NavTab; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'wallets', label: 'Dompet & Bank', desc: 'Saldo rekening, e-wallet & transfer', icon: <WalletIcon size={19} /> },
  { id: 'debts', label: 'Utang, Piutang & Split Bill', desc: 'Catat talangan & bagi tagihan nongkrong', icon: <Users size={19} /> },
  { id: 'recurring', label: 'Tagihan Rutin', desc: 'Kost, listrik, internet & cicilan', icon: <CalendarClock size={19} /> },
  { id: 'goals', label: 'Target Tabungan', desc: 'Dana darurat & sinking fund', icon: <Target size={19} /> },
  { id: 'analytics', label: 'Analitik & Laporan', desc: 'Grafik tren & export Excel', icon: <BarChart3 size={19} /> },
  { id: 'settings', label: 'Pengaturan & Backup', desc: 'Kategori, backup JSON & reset', icon: <Settings size={19} /> },
];

const KasFlowShell: React.FC = () => {
  const {
    state,
    selectedMonth,
    setSelectedMonth,
    togglePrivacyMode,
    toggleDarkMode,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [quickAddType, setQuickAddType] = useState<TransactionType>('expense');
  const [quickAddWalletId, setQuickAddWalletId] = useState<string | undefined>(undefined);
  const [quickAddVoice, setQuickAddVoice] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openQuickAdd = (
    tx?: Transaction,
    type: TransactionType = 'expense',
    walletId?: string,
    voice = false
  ) => {
    setEditingTx(tx || null);
    setQuickAddType(tx?.type || type);
    setQuickAddWalletId(walletId);
    setQuickAddVoice(voice);
    setQuickAddOpen(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openQuickAdd();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isMoreActive = ['wallets', 'debts', 'recurring', 'goals', 'analytics', 'settings'].includes(activeTab);

  return (
    <div className="min-h-[100dvh] luminous-canvas text-[#181E1A] dark:text-slate-100 flex flex-col overflow-x-hidden">
      {/* Top Floating Pill Navigation Bar */}
      <header className="sticky top-0 z-30 pt-3 pb-2 px-3 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Brand Pill */}
          <button
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2 pl-1.5 pr-3 sm:pl-2 sm:pr-4 py-1.5 rounded-full bg-white/90 dark:bg-[#171E1A]/90 backdrop-blur-md border border-[#E2EBE5] dark:border-[#243029] shadow-[0_6px_20px_-8px_rgba(24,30,26,0.08)] hover:border-[#1E8E52]/40 transition shrink-0"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#181E1A] dark:bg-[#1E8E52] text-white flex items-center justify-center font-black text-xs sm:text-sm">
              K
            </span>
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[#181E1A] dark:text-white">
              KasFlow
            </span>
          </button>

          {/* Center: Floating Capsule Menu (Desktop xl+) */}
          <nav className="hidden xl:flex items-center gap-0.5 p-1 rounded-full bg-white/90 dark:bg-[#171E1A]/90 backdrop-blur-md border border-[#E2EBE5] dark:border-[#243029] shadow-[0_8px_24px_-10px_rgba(24,30,26,0.08)]">
            {MAIN_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52] shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#F0F5F2] dark:hover:bg-[#222D26] hover:text-[#181E1A] dark:hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Month Chip + Circular Icon Buttons + Desktop CTA */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Month Switcher Pill (Compact on mobile so nothing overflows) */}
            <div className="flex items-center gap-0.5 p-1 rounded-full bg-white/90 dark:bg-[#171E1A]/90 backdrop-blur-md border border-[#E2EBE5] dark:border-[#243029] shadow-2xs">
              <button
                onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, -1))}
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-slate-500 hover:bg-[#F0F5F2] dark:hover:bg-[#222D26] transition"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1.5 sm:px-2 text-[11px] sm:text-xs font-bold text-[#181E1A] dark:text-slate-100 whitespace-nowrap">
                <span className="sm:hidden">{formatMonthShort(selectedMonth)}</span>
                <span className="hidden sm:inline">{formatMonthLabel(selectedMonth)}</span>
              </span>
              <button
                onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, 1))}
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-slate-500 hover:bg-[#F0F5F2] dark:hover:bg-[#222D26] transition"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Privacy Eye */}
            <button
              onClick={togglePrivacyMode}
              title={state.privacyMode ? 'Tampilkan Nominal' : 'Mode Privasi'}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border transition ${
                state.privacyMode
                  ? 'bg-[#1E8E52] border-[#1E8E52] text-white'
                  : 'bg-white/90 dark:bg-[#171E1A]/90 border-[#E2EBE5] dark:border-[#243029] text-slate-600 dark:text-slate-300 hover:border-[#1E8E52]/50'
              }`}
            >
              {state.privacyMode ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleDarkMode}
              title="Ganti Light / Dark Mode"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/90 dark:bg-[#171E1A]/90 border border-[#E2EBE5] dark:border-[#243029] text-slate-600 dark:text-slate-300 hover:border-[#1E8E52]/50 transition"
            >
              {state.darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {/* Settings (Desktop/Tablet; on Mobile it's in the Bottom Menu) */}
            <button
              onClick={() => setActiveTab('settings')}
              title="Pengaturan & Backup"
              className={`hidden sm:flex w-9 h-9 rounded-full items-center justify-center border transition ${
                activeTab === 'settings'
                  ? 'bg-[#181E1A] dark:bg-[#1E8E52] border-transparent text-white'
                  : 'bg-white/90 dark:bg-[#171E1A]/90 border-[#E2EBE5] dark:border-[#243029] text-slate-600 dark:text-slate-300 hover:border-[#1E8E52]/50'
              }`}
            >
              <Settings size={16} />
            </button>

            {/* Primary Charcoal CTA Pill (Desktop/Tablet) */}
            <button
              onClick={() => openQuickAdd()}
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] dark:hover:bg-[#187643] text-white text-xs font-bold shadow-md transition active:scale-95 whitespace-nowrap"
            >
              <Plus size={15} /> Catat
              <kbd className="hidden 2xl:inline-block ml-0.5 px-1.5 py-0.5 text-[10px] rounded-full bg-white/15 font-mono">
                N
              </kbd>
            </button>
          </div>
        </div>

        {/* Tablet-only Pill Bar (lg to xl) */}
        <div className="hidden lg:block xl:hidden max-w-7xl mx-auto mt-2.5 overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/85 dark:bg-[#171E1A]/85 backdrop-blur-md border border-[#E2EBE5] dark:border-[#243029]">
            {MAIN_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#F0F5F2] dark:hover:bg-[#222D26]'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 px-3 sm:px-6 lg:px-8 pt-3 pb-28 lg:pb-12">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigate={setActiveTab}
              onOpenQuickAdd={(tx) => openQuickAdd(tx)}
            />
          )}
          {activeTab === 'transactions' && (
            <TransactionsView
              onOpenQuickAdd={(tx) => openQuickAdd(tx)}
              onOpenImport={() => setImportOpen(true)}
            />
          )}
          {activeTab === 'wallets' && (
            <WalletsView
              onOpenTransfer={(fromId) => openQuickAdd(undefined, 'transfer', fromId)}
            />
          )}
          {activeTab === 'budgets' && <BudgetsView />}
          {activeTab === 'recurring' && <RecurringView />}
          {activeTab === 'goals' && <GoalsView />}
          {activeTab === 'debts' && <DebtsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'settings' && <SettingsView />}
        </div>
      </main>

      {/* Mobile Floating Bottom Pill Navigation Dock (Always Visible, Thumb-Friendly) */}
      <nav
        aria-label="Navigasi Mobile"
        className="lg:hidden fixed bottom-3 inset-x-3 z-40 max-w-md mx-auto"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-center justify-between px-2 py-1.5 rounded-full bg-white/95 dark:bg-[#171E1A]/95 backdrop-blur-xl border border-[#DCE7E0] dark:border-[#2A382F] shadow-[0_12px_32px_-8px_rgba(24,30,26,0.22)]">
          <button
            onClick={() => {
              setActiveTab('dashboard');
              setMobileMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[10px] font-bold transition ${
              activeTab === 'dashboard'
                ? 'text-[#181E1A] dark:text-[#4ADE80]'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <LayoutDashboard size={19} />
            <span>Beranda</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('transactions');
              setMobileMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[10px] font-bold transition ${
              activeTab === 'transactions'
                ? 'text-[#181E1A] dark:text-[#4ADE80]'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <ReceiptText size={19} />
            <span>Transaksi</span>
          </button>

          {/* Center Single Prominent Quick-Add Button */}
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              openQuickAdd(undefined, 'expense', undefined, false);
            }}
            aria-label="Catat Transaksi Cepat"
            className="mx-1 w-12 h-12 rounded-full bg-[#181E1A] hover:bg-[#1E8E52] dark:bg-[#1E8E52] text-white flex items-center justify-center shadow-lg shadow-[#181E1A]/25 active:scale-95 transition shrink-0"
          >
            <Plus size={24} />
          </button>

          <button
            onClick={() => {
              setActiveTab('budgets');
              setMobileMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[10px] font-bold transition ${
              activeTab === 'budgets'
                ? 'text-[#181E1A] dark:text-[#4ADE80]'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <PieChart size={19} />
            <span>Budget</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[10px] font-bold transition ${
              mobileMenuOpen || isMoreActive
                ? 'text-[#181E1A] dark:text-[#4ADE80]'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <Grid2x2 size={19} />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile "Menu Lainnya" Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full bento-card rounded-b-none rounded-t-3xl p-5 pb-24 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-base font-extrabold text-[#181E1A] dark:text-white">
                Menu Lainnya
              </h3>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4F8F6] dark:bg-[#202B24] text-slate-500"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {MORE_MENU_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl text-left transition ${
                      active
                        ? 'bg-[#181E1A] text-white dark:bg-[#1E8E52]'
                        : 'bg-[#F4F8F6] dark:bg-[#1F2A23] text-[#181E1A] dark:text-white'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'bg-white dark:bg-[#171E1A] text-[#1E8E52]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div>
                      <p className="text-sm font-extrabold leading-tight">{item.label}</p>
                      <p className={`text-xs mt-0.5 ${active ? 'text-white/75' : 'text-slate-500 dark:text-slate-400'}`}>
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        editingTx={editingTx}
        defaultType={quickAddType}
        defaultWalletId={quickAddWalletId}
        startWithVoice={quickAddVoice}
        onManageCategories={() => {
          setQuickAddOpen(false);
          setActiveTab('settings');
        }}
      />
      <ImportStatementModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <KasFlowShell />
    </FinanceProvider>
  );
}
