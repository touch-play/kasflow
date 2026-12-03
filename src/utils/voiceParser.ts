import type { Category, Wallet } from '../types/finance';
import { autoMatchCategory } from './excel';

export interface ParsedVoiceTx {
  type: 'expense' | 'income';
  amount: number;
  walletId?: string;
  categoryId?: string;
  note: string;
  rawTranscript: string;
}

const INCOME_KEYWORDS = [
  'gaji', 'terima', 'masuk', 'dapat', 'dapet', 'bonus', 'freelance', 'transfer masuk', 'cashback', 'refund', 'dividen', 'pendapatan',
];

export function parseIndonesianVoiceInput(
  transcript: string,
  wallets: Wallet[],
  categories: Category[]
): ParsedVoiceTx {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();

  // 1. Detect type
  const isIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));
  const type: 'expense' | 'income' = isIncome ? 'income' : 'expense';

  // 2. Extract amount (supports "25 ribu", "25rb", "1,5 juta", "1.5 jt", "35000", "35.000")
  let amount = 0;

  const jutaMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/);
  const ribuMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:ribu|rb|k)\b/);
  const ratusMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*ratus\b/);
  const plainMatch = lower.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,9})\b/);

  if (jutaMatch) {
    amount = Math.round(parseFloat(jutaMatch[1].replace(',', '.')) * 1_000_000);
  } else if (ribuMatch) {
    amount = Math.round(parseFloat(ribuMatch[1].replace(',', '.')) * 1_000);
  } else if (ratusMatch) {
    amount = Math.round(parseFloat(ratusMatch[1].replace(',', '.')) * 100);
  } else if (plainMatch) {
    amount = parseInt(plainMatch[1].replace(/[.,]/g, ''), 10);
  }

  // 3. Match wallet by name or common alias
  let walletId: string | undefined;
  for (const w of wallets) {
    const wLower = w.name.toLowerCase();
    const tokens = wLower.split(/\s+/).filter((t) => t.length >= 3 && t !== 'bank' && t !== 'dompet');
    if (lower.includes(wLower) || tokens.some((t) => lower.includes(t))) {
      walletId = w.id;
      break;
    }
  }
  if (!walletId && (lower.includes('cash') || lower.includes('tunai'))) {
    walletId = wallets.find((w) => w.type === 'cash')?.id;
  }

  // 4. Match category using existing keyword rules
  const categoryId = autoMatchCategory(clean, type, categories);

  // 5. Clean note (capitalize first letter)
  const note = clean.charAt(0).toUpperCase() + clean.slice(1);

  return {
    type,
    amount,
    walletId,
    categoryId,
    note,
    rawTranscript: clean,
  };
}

export function parseIndonesianVoiceMulti(
  transcript: string,
  wallets: Wallet[],
  categories: Category[]
): ParsedVoiceTx[] {
  const segments = transcript
    .split(/\s+(?:dan|terus|sama|plus)\s+|,\s*/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  if (segments.length <= 1) {
    return [parseIndonesianVoiceInput(transcript, wallets, categories)];
  }

  const parsedSegments = segments
    .map((seg) => parseIndonesianVoiceInput(seg, wallets, categories))
    .filter((item) => item.amount > 0);

  if (parsedSegments.length >= 2) {
    return parsedSegments;
  }

  return [parseIndonesianVoiceInput(transcript, wallets, categories)];
}
