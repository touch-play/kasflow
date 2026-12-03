export function formatIDR(amount: number, hideValue = false): string {
  if (hideValue) return 'Rp •••••••';
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return `${amount < 0 ? '-' : ''}Rp ${formatted}`;
}

export function formatCompactIDR(amount: number, hideValue = false): string {
  if (hideValue) return 'Rp •••';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return `${sign}Rp ${Math.round(abs)}`;
}

export function formatNumberInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('id-ID').format(Number(digits));
}

export function parseNumberInput(value: string): number {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const BULAN_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${BULAN_ID[(m || 1) - 1]} ${y}`;
}

export function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${BULAN_SHORT[(m || 1) - 1]} ${String(y).slice(-2)}`;
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${BULAN_SHORT[(m || 1) - 1]} ${y}`;
}

export function getDaysRemainingInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const now = new Date();
  const currentKey = getCurrentMonthKey();
  if (monthKey === currentKey) {
    return Math.max(1, lastDay - now.getDate() + 1);
  }
  return lastDay;
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function getCycleDateRange(
  monthKey: string,
  paydayStartDay = 1
): { startISO: string; endISO: string; label: string; totalDays: number } {
  const [y, m] = monthKey.split('-').map(Number);
  const startDay = Math.min(28, Math.max(1, paydayStartDay || 1));

  if (startDay === 1) {
    const lastDay = new Date(y, m, 0).getDate();
    const startISO = `${y}-${String(m).padStart(2, '0')}-01`;
    const endISO = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return {
      startISO,
      endISO,
      label: formatMonthLabel(monthKey),
      totalDays: lastDay,
    };
  }

  // e.g. paydayStartDay = 25 for 2026-12 => 2026-11-25 to 2026-12-24
  const startDate = new Date(y, m - 2, startDay);
  const endDate = new Date(y, m - 1, startDay - 1);
  const toISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const startISO = toISO(startDate);
  const endISO = toISO(endDate);
  const totalDays = Math.max(
    1,
    Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1
  );
  const label = `${startDate.getDate()} ${BULAN_SHORT[startDate.getMonth()]} – ${endDate.getDate()} ${BULAN_SHORT[endDate.getMonth()]}`;
  return { startISO, endISO, label, totalDays };
}

export function isDateInCycle(isoDate: string, monthKey: string, paydayStartDay = 1): boolean {
  if ((paydayStartDay || 1) === 1) {
    return isoDate.startsWith(monthKey);
  }
  const { startISO, endISO } = getCycleDateRange(monthKey, paydayStartDay);
  return isoDate >= startISO && isoDate <= endISO;
}

export function formatWeekdayDateID(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return `${days[dt.getDay()]}, ${d} ${BULAN_SHORT[(m || 1) - 1]} ${y}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
