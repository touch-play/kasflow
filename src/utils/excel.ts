import * as XLSX from 'xlsx';
import type { Category, Transaction, Wallet } from '../types/finance';
import { getTodayISO } from './format';

export function exportTransactionsToExcel(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  filename = 'KasFlow_Transaksi.xlsx'
) {
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => {
      const wallet = wallets.find((w) => w.id === tx.walletId)?.name || '';
      const toWallet = tx.toWalletId
        ? wallets.find((w) => w.id === tx.toWalletId)?.name || ''
        : '';
      const category = categories.find((c) => c.id === tx.categoryId)?.name || '';
      return {
        Tanggal: tx.date,
        Tipe:
          tx.type === 'income'
            ? 'Pemasukan'
            : tx.type === 'expense'
            ? 'Pengeluaran'
            : 'Transfer',
        Kategori: tx.type === 'transfer' ? 'Transfer' : category,
        Dompet: tx.type === 'transfer' ? `${wallet} -> ${toWallet}` : wallet,
        Nominal: tx.amount,
        'Biaya Admin': tx.fee || 0,
        Catatan: tx.note,
      };
    });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Transaksi');
  XLSX.writeFile(wb, filename);
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  filename = 'KasFlow_Transaksi.csv'
) {
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => {
      const wallet = wallets.find((w) => w.id === tx.walletId)?.name || '';
      const toWallet = tx.toWalletId
        ? wallets.find((w) => w.id === tx.toWalletId)?.name || ''
        : '';
      const category = categories.find((c) => c.id === tx.categoryId)?.name || '';
      return {
        Tanggal: tx.date,
        Tipe: tx.type,
        Kategori: tx.type === 'transfer' ? 'Transfer' : category,
        Dompet: tx.type === 'transfer' ? `${wallet} -> ${toWallet}` : wallet,
        Nominal: tx.amount,
        Catatan: tx.note,
      };
    });

  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadSampleImportCSV() {
  const sample = [
    'Tanggal,Keterangan,Debit,Kredit',
    '2026-12-01,Transfer Gaji Bulanan,0,10500000',
    '2026-12-02,GoFood Ayam Bakar + Kopi Kenangan,68000,0',
    '2026-12-02,Pertamina Pertamax,120000,0',
    '2026-12-03,Indomaret Belanja Harian,85500,0',
    '2026-12-03,Tagihan Internet IndiHome,350000,0',
  ].join('\n');
  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Template_Mutasi_KasFlow.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export async function parseSpreadsheetFile(
  file: File
): Promise<{ headers: string[]; rows: Record<string, unknown>[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  const ws = wb.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  const headers = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  return { headers, rows: rawRows };
}

export function parseFlexibleDate(val: unknown): string {
  if (!val) return getTodayISO();
  if (typeof val === 'number' && val > 25000 && val < 80000) {
    // Excel serial date
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  // YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (dmyMatch) {
    const year = dmyMatch[3].length === 2 ? `20${dmyMatch[3]}` : dmyMatch[3];
    return `${year}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return getTodayISO();
}

export function parseFlexibleAmount(val: unknown): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  let str = String(val).trim();
  const isNegative = str.startsWith('-') || str.includes('DB') || str.startsWith('(');
  str = str.replace(/Rp|IDR|\s|\(|\)|DB|CR/gi, '');

  // Handle Indonesian format 1.250.000,00 vs US format 1,250,000.00
  if (str.includes('.') && str.includes(',')) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (str.includes('.')) {
    const parts = str.split('.');
    if (parts[parts.length - 1].length === 3) {
      str = str.replace(/\./g, '');
    }
  } else if (str.includes(',')) {
    const parts = str.split(',');
    if (parts[parts.length - 1].length === 3) {
      str = str.replace(/,/g, '');
    } else {
      str = str.replace(',', '.');
    }
  }

  const num = parseFloat(str.replace(/[^0-9.-]/g, ''));
  if (isNaN(num)) return 0;
  return isNegative ? -Math.abs(num) : num;
}

export function autoMatchCategory(
  description: string,
  type: 'expense' | 'income',
  categories: Category[]
): string {
  const lower = description.toLowerCase();
  const pool = categories.filter((c) => c.type === type);
  for (const cat of pool) {
    if (cat.keywords && cat.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return cat.id;
    }
  }
  return pool.find((c) => c.id === (type === 'expense' ? 'cat_lainnya' : 'cat_bonus'))?.id || pool[0]?.id || '';
}
