import type { Category, FinanceState, Wallet } from '../types/finance';
import { getCurrentMonthKey, shiftMonthKey } from '../utils/format';

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense categories
  {
    id: 'cat_makan',
    name: 'Makan & Minum',
    type: 'expense',
    icon: 'Utensils',
    color: '#f97316',
    keywords: ['gofood', 'grabfood', 'shopeefood', 'kopi', 'coffee', 'starbucks', 'warung', 'resto', 'cafe', 'makan', 'bakso', 'mie', 'kfc', 'mcd', 'hokben', 'fore', 'kenangan', 'indomaret', 'alfamart'],
  },
  {
    id: 'cat_transport',
    name: 'Transportasi',
    type: 'expense',
    icon: 'Car',
    color: '#3b82f6',
    keywords: ['gojek', 'grab', 'maxim', 'pertamina', 'shell', 'bensin', 'bbm', 'parkir', 'tol', 'mrt', 'krl', 'transjakarta', 'kai', 'tiket'],
  },
  {
    id: 'cat_belanja',
    name: 'Belanja & Kebutuhan',
    type: 'expense',
    icon: 'ShoppingBag',
    color: '#ec4899',
    keywords: ['tokopedia', 'shopee', 'lazada', 'blibli', 'superindo', 'hypermart', 'transmart', 'uniqlo', 'ikea', 'miniso', 'groceries', 'belanja'],
  },
  {
    id: 'cat_tagihan',
    name: 'Tagihan & Utilitas',
    type: 'expense',
    icon: 'Zap',
    color: '#eab308',
    keywords: ['pln', 'listrik', 'token', 'pdam', 'air', 'indihome', 'biznet', 'firstmedia', 'telkomsel', 'xl', 'indosat', 'pulsa', 'paket data', 'kost', 'sewa', 'kontrakan', 'ipl'],
  },
  {
    id: 'cat_hiburan',
    name: 'Hiburan & Langganan',
    type: 'expense',
    icon: 'Gamepad2',
    color: '#8b5cf6',
    keywords: ['netflix', 'spotify', 'youtube', 'disney', 'xxi', 'cgv', 'steam', 'playstation', 'game', 'konser', 'nonton', 'apple', 'google one'],
  },
  {
    id: 'cat_kesehatan',
    name: 'Kesehatan & Gym',
    type: 'expense',
    icon: 'HeartPulse',
    color: '#ef4444',
    keywords: ['apotek', 'kimia farma', 'halodoc', 'rs', 'klinik', 'dokter', 'obat', 'gym', 'fitness', 'bpjs', 'asuransi'],
  },
  {
    id: 'cat_pendidikan',
    name: 'Edukasi & Self-Dev',
    type: 'expense',
    icon: 'GraduationCap',
    color: '#06b6d4',
    keywords: ['buku', 'gramedia', 'kursus', 'udemy', 'coursera', 'seminar', 'workshop'],
  },
  {
    id: 'cat_cicilan',
    name: 'Cicilan & Utang',
    type: 'expense',
    icon: 'CreditCard',
    color: '#dc2626',
    keywords: ['cicilan', 'kpr', 'paylater', 'kredivo', 'akulaku', 'kartu kredit', 'cc', 'angsuran'],
  },
  {
    id: 'cat_sosial',
    name: 'Keluarga & Sosial',
    type: 'expense',
    icon: 'Gift',
    color: '#14b8a6',
    keywords: ['orang tua', 'ortu', 'zakat', 'sedekah', 'donasi', 'kado', 'hadiah', 'kondangan'],
  },
  {
    id: 'cat_lainnya',
    name: 'Lainnya',
    type: 'expense',
    icon: 'MoreHorizontal',
    color: '#64748b',
    keywords: ['admin', 'biaya', 'lain'],
  },

  // Income categories
  {
    id: 'cat_gaji',
    name: 'Gaji Bulanan',
    type: 'income',
    icon: 'Briefcase',
    color: '#10b981',
    keywords: ['gaji', 'salary', 'payroll', 'thr'],
  },
  {
    id: 'cat_freelance',
    name: 'Freelance & Proyek',
    type: 'income',
    icon: 'Laptop',
    color: '#0ea5e9',
    keywords: ['freelance', 'project', 'invoice', 'klien', 'fee', 'komisi'],
  },
  {
    id: 'cat_investasi',
    name: 'Dividen & Investasi',
    type: 'income',
    icon: 'TrendingUp',
    color: '#6366f1',
    keywords: ['dividen', 'bunga', 'kupon', 'sbn', 'reksadana', 'return', 'profit'],
  },
  {
    id: 'cat_bonus',
    name: 'Bonus & Cashback',
    type: 'income',
    icon: 'Sparkles',
    color: '#f59e0b',
    keywords: ['bonus', 'cashback', 'refund', 'reward', 'hadiah'],
  },
];

export const DEFAULT_WALLETS: Wallet[] = [
  { id: 'w_bca', name: 'Bank BCA', type: 'bank', initialBalance: 0, color: '#0284c7', accountNumber: '•••• 4821' },
  { id: 'w_jago', name: 'Bank Jago', type: 'savings', initialBalance: 0, color: '#f59e0b', accountNumber: 'Kantong Utama' },
  { id: 'w_gopay', name: 'GoPay', type: 'ewallet', initialBalance: 0, color: '#10b981' },
  { id: 'w_cash', name: 'Dompet Tunai', type: 'cash', initialBalance: 0, color: '#64748b' },
];

export function createEmptyState(): FinanceState {
  return {
    version: 1,
    isDemoData: false,
    privacyMode: false,
    darkMode: false,
    trackingMode: 'expense_only',
    paydayStartDay: 1,
    wallets: DEFAULT_WALLETS,
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    budgets: [],
    recurringBills: [],
    goals: [],
    templates: [
      {
        id: 'tpl_kopi',
        name: 'Kopi Pagi',
        type: 'expense',
        amount: 25_000,
        walletId: 'w_gopay',
        categoryId: 'cat_makan',
        note: 'Kopi Pagi',
      },
      {
        id: 'tpl_makan',
        name: 'Makan Siang',
        type: 'expense',
        amount: 35_000,
        walletId: 'w_gopay',
        categoryId: 'cat_makan',
        note: 'Makan Siang',
      },
    ],
    debts: [],
  };
}

export function createDemoState(): FinanceState {
  const m0 = getCurrentMonthKey();
  const m1 = shiftMonthKey(m0, -1);
  const m2 = shiftMonthKey(m0, -2);
  const m3 = shiftMonthKey(m0, -3);

  const wallets: Wallet[] = [
    { id: 'w_bca', name: 'Bank BCA', type: 'bank', initialBalance: 8_500_000, color: '#0284c7', accountNumber: '•••• 4821' },
    { id: 'w_jago', name: 'Bank Jago (Tabungan)', type: 'savings', initialBalance: 16_000_000, color: '#f59e0b', accountNumber: 'Dana Darurat' },
    { id: 'w_gopay', name: 'GoPay', type: 'ewallet', initialBalance: 4_850_000, color: '#10b981' },
    { id: 'w_cash', name: 'Dompet Tunai', type: 'cash', initialBalance: 450_000, color: '#64748b' },
  ];

  const transactions = [
    // Current month
    { id: 'tx_1', type: 'income' as const, amount: 11_500_000, date: `${m0}-01`, walletId: 'w_bca', categoryId: 'cat_gaji', note: 'Gaji Bulanan', createdAt: `${m0}-01T08:00:00Z` },
    { id: 'tx_2', type: 'expense' as const, amount: 2_200_000, date: `${m0}-01`, walletId: 'w_bca', categoryId: 'cat_tagihan', note: 'Bayar Kost Bulanan', recurringId: 'rec_kost', createdAt: `${m0}-01T09:00:00Z` },
    { id: 'tx_3', type: 'transfer' as const, amount: 1_000_000, fee: 1000, date: `${m0}-02`, walletId: 'w_bca', toWalletId: 'w_gopay', note: 'Top up GoPay bulanan', createdAt: `${m0}-02T09:30:00Z` },
    { id: 'tx_4', type: 'transfer' as const, amount: 2_500_000, date: `${m0}-02`, walletId: 'w_bca', toWalletId: 'w_jago', note: 'Setor Dana Darurat', goalId: 'goal_darurat', createdAt: `${m0}-02T10:00:00Z` },
    { id: 'tx_5', type: 'expense' as const, amount: 65_000, date: `${m0}-02`, walletId: 'w_gopay', categoryId: 'cat_makan', note: 'Makan siang + Kopi Kenangan', createdAt: `${m0}-02T12:30:00Z` },
    { id: 'tx_6', type: 'expense' as const, amount: 420_000, date: `${m0}-02`, walletId: 'w_bca', categoryId: 'cat_belanja', note: 'Belanja bulanan Superindo', createdAt: `${m0}-02T18:10:00Z` },
    { id: 'tx_7', type: 'expense' as const, amount: 150_000, date: `${m0}-03`, walletId: 'w_cash', categoryId: 'cat_transport', note: 'Isi bensin Pertamax & parkir', createdAt: `${m0}-03T07:45:00Z` },
    { id: 'tx_8', type: 'expense' as const, amount: 54_000, date: `${m0}-03`, walletId: 'w_gopay', categoryId: 'cat_makan', note: 'GoFood Ayam Geprek', createdAt: `${m0}-03T12:15:00Z` },
    { id: 'tx_9', type: 'income' as const, amount: 1_850_000, date: `${m0}-03`, walletId: 'w_bca', categoryId: 'cat_freelance', note: 'Fee desain landing page klien', createdAt: `${m0}-03T14:00:00Z` },

    // Last month (m1)
    { id: 'tx_10', type: 'income' as const, amount: 11_500_000, date: `${m1}-01`, walletId: 'w_bca', categoryId: 'cat_gaji', note: 'Gaji Bulanan', createdAt: `${m1}-01T08:00:00Z` },
    { id: 'tx_11', type: 'expense' as const, amount: 2_200_000, date: `${m1}-02`, walletId: 'w_bca', categoryId: 'cat_tagihan', note: 'Bayar Kost', createdAt: `${m1}-02T09:00:00Z` },
    { id: 'tx_12', type: 'expense' as const, amount: 1_850_000, date: `${m1}-12`, walletId: 'w_gopay', categoryId: 'cat_makan', note: 'Total makan & ngopi bulan lalu', createdAt: `${m1}-12T12:00:00Z` },
    { id: 'tx_13', type: 'expense' as const, amount: 720_000, date: `${m1}-15`, walletId: 'w_bca', categoryId: 'cat_transport', note: 'Transportasi & BBM', createdAt: `${m1}-15T12:00:00Z` },
    { id: 'tx_14', type: 'expense' as const, amount: 980_000, date: `${m1}-18`, walletId: 'w_bca', categoryId: 'cat_belanja', note: 'Kebutuhan bulanan & skincare', createdAt: `${m1}-18T15:00:00Z` },
    { id: 'tx_15', type: 'expense' as const, amount: 465_000, date: `${m1}-20`, walletId: 'w_bca', categoryId: 'cat_tagihan', note: 'Listrik & Internet', createdAt: `${m1}-20T10:00:00Z` },
    { id: 'tx_16', type: 'expense' as const, amount: 340_000, date: `${m1}-24`, walletId: 'w_gopay', categoryId: 'cat_hiburan', note: 'Nonton bioskop & Spotify', createdAt: `${m1}-24T19:00:00Z` },

    // Two months ago (m2)
    { id: 'tx_17', type: 'income' as const, amount: 11_500_000, date: `${m2}-01`, walletId: 'w_bca', categoryId: 'cat_gaji', note: 'Gaji Bulanan', createdAt: `${m2}-01T08:00:00Z` },
    { id: 'tx_18', type: 'income' as const, amount: 2_400_000, date: `${m2}-14`, walletId: 'w_bca', categoryId: 'cat_freelance', note: 'Proyek Freelance', createdAt: `${m2}-14T10:00:00Z` },
    { id: 'tx_19', type: 'expense' as const, amount: 2_650_000, date: `${m2}-05`, walletId: 'w_bca', categoryId: 'cat_tagihan', note: 'Kost + Listrik + Internet', createdAt: `${m2}-05T09:00:00Z` },
    { id: 'tx_20', type: 'expense' as const, amount: 2_100_000, date: `${m2}-19`, walletId: 'w_gopay', categoryId: 'cat_makan', note: 'Makan & Minum', createdAt: `${m2}-19T13:00:00Z` },
    { id: 'tx_21', type: 'expense' as const, amount: 1_450_000, date: `${m2}-25`, walletId: 'w_bca', categoryId: 'cat_belanja', note: 'Belanja keperluan rumah', createdAt: `${m2}-25T16:00:00Z` },

    // Three months ago (m3)
    { id: 'tx_22', type: 'income' as const, amount: 11_000_000, date: `${m3}-01`, walletId: 'w_bca', categoryId: 'cat_gaji', note: 'Gaji Bulanan', createdAt: `${m3}-01T08:00:00Z` },
    { id: 'tx_23', type: 'expense' as const, amount: 5_900_000, date: `${m3}-15`, walletId: 'w_bca', categoryId: 'cat_tagihan', note: 'Total pengeluaran rutin', createdAt: `${m3}-15T10:00:00Z` },
  ];

  const budgets = [
    { id: 'b_1', categoryId: 'cat_makan', month: m0, limit: 2_000_000 },
    { id: 'b_2', categoryId: 'cat_transport', month: m0, limit: 800_000 },
    { id: 'b_3', categoryId: 'cat_belanja', month: m0, limit: 1_200_000 },
    { id: 'b_4', categoryId: 'cat_tagihan', month: m0, limit: 2_700_000 },
    { id: 'b_5', categoryId: 'cat_hiburan', month: m0, limit: 500_000 },
  ];

  const recurringBills = [
    {
      id: 'rec_kost',
      name: 'Sewa Kost Bulanan',
      type: 'expense' as const,
      amount: 2_200_000,
      categoryId: 'cat_tagihan',
      walletId: 'w_bca',
      dueDay: 1,
      frequency: 'monthly' as const,
      paidMonths: [m1, m0],
      active: true,
      note: 'Transfer ke rekening ibu kost',
    },
    {
      id: 'rec_internet',
      name: 'Internet Wi-Fi & Kuota',
      type: 'expense' as const,
      amount: 350_000,
      categoryId: 'cat_tagihan',
      walletId: 'w_bca',
      dueDay: 10,
      frequency: 'monthly' as const,
      paidMonths: [m1],
      active: true,
    },
    {
      id: 'rec_listrik',
      name: 'Token Listrik PLN',
      type: 'expense' as const,
      amount: 200_000,
      categoryId: 'cat_tagihan',
      walletId: 'w_gopay',
      dueDay: 15,
      frequency: 'monthly' as const,
      paidMonths: [m1],
      active: true,
    },
    {
      id: 'rec_spotify',
      name: 'Spotify & Cloud Storage',
      type: 'expense' as const,
      amount: 85_000,
      categoryId: 'cat_hiburan',
      walletId: 'w_gopay',
      dueDay: 20,
      frequency: 'monthly' as const,
      paidMonths: [m1],
      active: true,
    },
  ];

  const goals = [
    {
      id: 'goal_darurat',
      name: 'Dana Darurat (6x Pengeluaran)',
      targetAmount: 42_000_000,
      currentAmount: 18_500_000,
      deadline: '2027-12-31',
      color: '#10b981',
      icon: 'ShieldCheck',
      walletId: 'w_jago',
    },
    {
      id: 'goal_laptop',
      name: 'Upgrade Laptop Kerja',
      targetAmount: 18_000_000,
      currentAmount: 6_500_000,
      deadline: '2027-06-30',
      color: '#3b82f6',
      icon: 'Laptop',
      walletId: 'w_jago',
    },
    {
      id: 'goal_liburan',
      name: 'Sinking Fund Liburan',
      targetAmount: 8_000_000,
      currentAmount: 3_200_000,
      deadline: '2027-08-15',
      color: '#f59e0b',
      icon: 'Plane',
      walletId: 'w_jago',
    },
  ];

  return {
    version: 1,
    isDemoData: true,
    privacyMode: false,
    darkMode: false,
    trackingMode: 'expense_only',
    paydayStartDay: 1,
    wallets,
    categories: DEFAULT_CATEGORIES,
    transactions,
    budgets,
    recurringBills,
    goals,
    templates: [
      {
        id: 'tpl_kopi',
        name: 'Kopi Pagi',
        type: 'expense',
        amount: 25_000,
        walletId: 'w_gopay',
        categoryId: 'cat_makan',
        note: 'Kopi Pagi',
      },
      {
        id: 'tpl_makan',
        name: 'Makan Siang',
        type: 'expense',
        amount: 35_000,
        walletId: 'w_gopay',
        categoryId: 'cat_makan',
        note: 'Makan Siang',
      },
      {
        id: 'tpl_bensin',
        name: 'Isi Bensin',
        type: 'expense',
        amount: 100_000,
        walletId: 'w_cash',
        categoryId: 'cat_transport',
        note: 'Isi Bensin Pertamax',
      },
    ],
    debts: [
      {
        id: 'debt_1',
        kind: 'receivable',
        person: 'Raka',
        amount: 125_000,
        date: `${m0}-02`,
        note: 'Nalangin makan siang bareng',
        settled: false,
      },
    ],
  };
}
