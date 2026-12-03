export interface Account {
  id: number;
  name: string;
  type: string;
  balance: number;
  icon: string;
}

export interface RawAccount {
  id: number;
  name: string;
  type: string;
  opening: number;
  icon: string;
}

export interface RawTxn {
  id: number;
  type: 'credit' | 'debit';
  amount: number;
  account_id: number;
  category: string;
  note: string;
  date: string;
  debt_id: number | null;
  is_payment: number; // 0 | 1
  ref: string | null;
}

export interface RawDebt {
  id: number;
  kind: DebtKind;
  person: string;
  total: number;
  note: string;
  date: string;
  is_expense: number; // 0 | 1
  category: string;
}

export interface Txn {
  id: number;
  type: 'credit' | 'debit';
  amount: number;
  account: string;
  category: string;
  note: string;
  date: string;
  baki: boolean;
  cleared: boolean;
}

export interface Note {
  id: number;
  text: string;
  date: string;
}

export interface Debt {
  id: number;
  kind: DebtKind;
  person: string;
  total: number;
  remaining: number;
  date: string;
}

export interface Category {
  id: number;
  name: string;
  kind: 'expense' | 'income';
}

export interface HistoryItem {
  date: string;
  label: string;
  amount: number;
  payment: boolean;
  delta: number;
  accountId: number | null;
  comment: string;
  ref: number;
}

export interface MonthItem {
  title: string;
  amount: number;
  remaining: number;
  debtId: number;
}

export interface Summary {
  cash: number;
  loan: number;
  lent: number;
  shop: number;
  dps: number;
  asset: number;
  monthExpense: number;
  monthBaki: number;
  other: number;
}

export const Kind = {
  LOAN: 'loan',
  LENT: 'lent',
  SHOP: 'shop',
} as const;

export type DebtKind = (typeof Kind)[keyof typeof Kind];

export const OTHER_ACCOUNT = 'অন্যান্য';

export const DEFAULT_EXPENSE_CATS = [
  'খাবার',
  'বাজার',
  'বাসা ভাড়া',
  'যাতায়াত',
  'বিল',
  'চিকিৎসা',
  'শিক্ষা',
  'বিনোদন',
  'অন্যান্য',
];

export const DEFAULT_INCOME_CATS = ['বেতন', 'ব্যবসা', 'উপহার', 'অন্যান্য আয়'];

export const SYSTEM_CATS = [
  'ট্রান্সফার',
  'ধার নিছি',
  'ধার দিছি',
  'লোন পরিশোধ',
  'ধার ফেরত',
  'দোকান বাকি পরিশোধ',
];

export const DEBT_CATS = new Set([
  'ধার নিছি',
  'ধার দিছি',
  'লোন পরিশোধ',
  'ধার ফেরত',
  'দোকান বাকি পরিশোধ',
]);

export const TYPE_LABELS: Record<string, string> = {
  asset: 'সম্পদ',
  dps: 'ডিপিএস',
  bank: 'ব্যাংক',
  mobile: 'মোবাইল',
  cash: 'নগদ',
  other: 'অন্যান্য',
};

export const ASSET_EXCLUDED_TYPES = new Set(['cash', 'mobile', 'bank', 'dps']);

export interface SplitPair {
  accountId: number | null;
  amount: number;
}
