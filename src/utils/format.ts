import { Account, Debt, DebtKind, Kind, OTHER_ACCOUNT, TYPE_LABELS } from '../types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

/** টাকার ফরম্যাট, যেমন ৳ ১,২৫০ */
export function tk(v: number): string {
  const rounded = Math.round(Object.is(v, -0) ? 0 : v);
  const absFormatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  const prefix = rounded < 0 ? '-' : '';
  return `৳ ${toBnDigits(prefix + absFormatted)}`;
}

/** তারিখ দিন-মাস-বছর, বাংলা সংখ্যায়: "2026-11-02T..." -> "০২-১১-২০২৬" */
export function fmtDate(iso: string): string {
  const datePart = iso.slice(0, 10);
  const p = datePart.split('-');
  const text = p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : datePart;
  return toBnDigits(text);
}

/** তারিখ dd-mm-yy আকারে (বাংলা অঙ্কে), যেমন ২৪-১১-২৬ */
export function fmtDateShort(iso: string): string {
  const datePart = iso.slice(0, 10);
  const p = datePart.split('-');
  const text = p.length === 3 ? `${p[2]}-${p[1]}-${p[0].slice(-2)}` : datePart;
  return toBnDigits(text);
}

const MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

/** "2026-11" -> "নভেম্বর ২০২৬" */
export function monthLabel(ym: string): string {
  const p = ym.split('-');
  const m = Number.parseInt(p[1] ?? '', 10);
  if (Number.isNaN(m)) return ym;
  const year = toBnDigits(p[0] ?? '');
  const idx = Math.max(0, Math.min(11, m - 1));
  return `${MONTHS_BN[idx]} ${year}`;
}

export function todayLocalDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function nowLocalIso(dateStr?: string): string {
  const d = new Date();
  const y = dateStr ? dateStr.slice(0, 10) : todayLocalDateStr();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${y}T${hh}:${mm}:${ss}.${ms}`;
}

export function withDateKeepingTime(oldIso: string | undefined | null, newDateStr: string): string {
  const timePart = oldIso && oldIso.length > 11 && oldIso[10] === 'T' ? oldIso.slice(11) : null;
  if (timePart) return `${newDateStr.slice(0, 10)}T${timePart}`;
  return nowLocalIso(newDateStr);
}

export function typeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type;
}

export function withMoney(accounts: Account[]): Account[] {
  return accounts.filter((a) => a.balance > 0 || a.name === OTHER_ACCOUNT);
}

export function debtLabel(kind: string): string {
  return kind === Kind.LENT ? 'ধার দিয়েছি' : 'ধার নিয়েছি';
}

export function repayLabel(kind: string): string {
  return kind === Kind.LENT ? 'ফেরত নিছি' : 'ফেরত দিয়েছি';
}

export function debtTotal(net: number): [string, number] {
  return net >= 0 ? ['মোট দিয়েছি', net] : ['মোট নিয়েছি', -net];
}

export function debtNets(debts: Record<DebtKind, Debt[]>): Map<string, number> {
  const out = new Map<string, number>();
  for (const d of debts[Kind.LENT] ?? []) {
    out.set(d.person, (out.get(d.person) ?? 0) + d.remaining);
  }
  for (const d of debts[Kind.LOAN] ?? []) {
    out.set(d.person, (out.get(d.person) ?? 0) - d.remaining);
  }
  return out;
}
