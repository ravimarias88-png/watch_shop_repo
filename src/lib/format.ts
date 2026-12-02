// Formatting & date helpers shared across the app.

export const formatLKR = (amount: number | null | undefined): string =>
  `LKR ${Math.round(Number(amount || 0)).toLocaleString('en-US')}`;

export const formatNumber = (n: number | null | undefined): string =>
  Math.round(Number(n || 0)).toLocaleString('en-US');

export const pad = (n: number, len = 2) => String(n).padStart(len, '0');

/** Local YYYY-MM-DD */
export const toDateKey = (d: Date | number | string): string => {
  const date = d instanceof Date ? d : new Date(d);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const todayKey = () => toDateKey(new Date());

export const formatDateTime = (d: Date | number | string): string => {
  const date = d instanceof Date ? d : new Date(d);
  return `${toDateKey(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const formatTime = (d: Date | number | string): string => {
  const date = d instanceof Date ? d : new Date(d);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const formatLongDate = (d: Date | number | string): string => {
  const date = d instanceof Date ? d : new Date(d);
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

export const startOfDay = (d: Date | number = new Date()): number => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

export const endOfDay = (d: Date | number = new Date()): number => {
  const date = new Date(d);
  date.setHours(23, 59, 59, 999);
  return date.getTime();
};

export const DAY_MS = 86_400_000;

export const daysBetween = (a: number, b: number) => Math.floor((b - a) / DAY_MS);

export const relativeTime = (ts: number | null | undefined): string => {
  if (!ts) return '—';
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'Just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  if (ts >= startOfDay()) return `Today ${formatDateTime(ts).slice(11)}`;
  const days = Math.floor((startOfDay() - startOfDay(ts)) / DAY_MS);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return '1 week ago';
  if (days < 31) return `${Math.floor(days / 7)} weeks ago`;
  return toDateKey(ts);
};

export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

export const toArray = <T>(rec: Record<string, T> | null | undefined): T[] =>
  rec ? Object.values(rec) : [];

/** Build and download a CSV file from rows */
export const downloadCSV = (filename: string, headers: string[], rows: Array<Array<string | number>>) => {
  const escape = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
  downloadBlob(filename, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
};

export const downloadBlob = (filename: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

