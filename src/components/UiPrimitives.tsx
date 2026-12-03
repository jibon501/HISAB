import React, { useEffect, useRef, useState } from 'react';
import {
  Banknote,
  Building2,
  ChevronDown,
  CreditCard,
  Home,
  Mountain,
  PiggyBank,
  Plus,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { Account, HistoryItem } from '../types';
import { bankNameFor, bankSuggestions, resolveAccountLogoUrl } from '../utils/bankData';
import { debtTotal, fmtDate, fmtDateShort, tk, todayLocalDateStr } from '../utils/format';
import { useHisab } from '../context/HisabContext';

export const ModalShell: React.FC<{
  onDismiss: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ onDismiss, children, maxWidthClass = 'max-w-md' }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
      onClick={onDismiss}
    >
      <div
        className={`modal-3d w-full ${maxWidthClass} rounded-2xl p-5 text-slate-900 dark:text-slate-100 max-h-[88vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};

export const FormDialog: React.FC<{
  title: string;
  confirmText: string;
  onDismiss: () => void;
  onConfirm: () => void;
  centerTitle?: boolean;
  onDelete?: () => void;
  children: React.ReactNode;
}> = ({ title, confirmText, onDismiss, onConfirm, centerTitle = false, onDelete, children }) => {
  return (
    <ModalShell onDismiss={onDismiss}>
      <h2
        className={`text-lg font-bold text-slate-900 dark:text-slate-100 mb-3 ${
          centerTitle ? 'text-center' : ''
        }`}
      >
        {title}
      </h2>
      <div className="flex-1 overflow-y-auto pr-0.5 space-y-3 py-1">{children}</div>
      <div className="flex items-center justify-end gap-2 mt-4 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            মুছুন
          </button>
        ) : (
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            বাতিল
          </button>
        )}
        <button
          type="button"
          onClick={onConfirm}
          className="btn-3d px-5 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
        >
          {confirmText}
        </button>
      </div>
    </ModalShell>
  );
};

export const ConfirmDialog: React.FC<{
  title: string;
  text?: string;
  confirmText?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
}> = ({
  title,
  text,
  confirmText = 'মুছুন',
  destructive = true,
  onConfirm,
  onDismiss,
}) => (
  <ModalShell onDismiss={onDismiss} maxWidthClass="max-w-sm">
    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
    {text && (
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
        {text}
      </p>
    )}
    <div className="flex items-center justify-end gap-2 mt-5">
      <button
        type="button"
        onClick={onDismiss}
        className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        বাতিল
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className={`btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white ${
          destructive
            ? 'bg-red-600 hover:bg-red-500'
            : 'bg-emerald-600 hover:bg-emerald-500'
        }`}
      >
        {confirmText}
      </button>
    </div>
  </ModalShell>
);

const BorderLabelBox: React.FC<{
  label: string;
  focused?: boolean;
  children: React.ReactNode;
}> = ({ label, focused = false, children }) => (
  <div className="relative pt-2 w-full">
    <span
      className={`absolute left-3 top-0 z-10 px-1.5 text-[11px] font-semibold rounded bg-white dark:bg-[#202c3f] truncate max-w-[85%] ${
        focused ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
      }`}
    >
      {label}
    </span>
    <div
      className={`h-12 w-full rounded-xl px-3.5 flex items-center bg-white/80 dark:bg-slate-900/60 transition-all ${
        focused
          ? 'border-2 border-emerald-600 dark:border-emerald-400 shadow-sm'
          : 'border border-slate-300 dark:border-slate-600 groove-3d'
      }`}
    >
      {children}
    </div>
  </div>
);

export const MoneyField: React.FC<{
  value: string;
  onChange: (val: string) => void;
  label?: string;
}> = ({ value, onChange, label = 'টাকার পরিমাণ' }) => {
  const [focused, setFocused] = useState(false);
  return (
    <BorderLabelBox label={label} focused={focused}>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const s = e.target.value;
          if (/^[0-9]*\.?[0-9]*$/.test(s)) onChange(s);
        }}
        className="w-full bg-transparent outline-none text-base text-slate-900 dark:text-slate-100 tabular-nums"
      />
    </BorderLabelBox>
  );
};

export const TextInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  label: string;
  onFocusChange?: (f: boolean) => void;
}> = ({ value, onChange, label, onFocusChange }) => {
  const [focused, setFocused] = useState(false);
  return (
    <BorderLabelBox label={label} focused={focused}>
      <input
        type="text"
        value={value}
        onFocus={() => {
          setFocused(true);
          onFocusChange?.(true);
        }}
        onBlur={() => {
          setFocused(false);
          onFocusChange?.(false);
        }}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent outline-none text-base text-slate-900 dark:text-slate-100"
      />
    </BorderLabelBox>
  );
};

export function Picker<T>({
  label,
  options,
  selected,
  text,
  fieldText = text,
  onSelect,
}: {
  label: string;
  options: T[];
  selected: T | null;
  text: (item: T) => string;
  fieldText?: (item: T) => string;
  onSelect: (item: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left"
      >
        <BorderLabelBox label={label} focused={open}>
          <div className="flex items-center justify-between w-full gap-2">
            <span className="truncate text-sm text-slate-900 dark:text-slate-100">
              {selected != null ? fieldText(selected) : ''}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          </div>
        </BorderLabelBox>
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-1 z-50 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl py-1">
          {options.map((o, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onSelect(o);
                setOpen(false);
              }}
              className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
            >
              {text(o)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export const DateButtonField: React.FC<{
  date: string;
  onChange: (dateStr: string) => void;
}> = ({ date, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const maxDate = todayLocalDateStr();
  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => {
          const el = inputRef.current;
          if (!el) return;
          if ('showPicker' in el && typeof (el as HTMLInputElement & { showPicker?: () => void }).showPicker === 'function') {
            try {
              (el as HTMLInputElement & { showPicker: () => void }).showPicker();
            } catch {
              el.focus();
            }
          } else {
            el.focus();
          }
        }}
        className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-semibold text-slate-700 dark:text-slate-200 card-3d flex items-center justify-center"
      >
        তারিখ: {fmtDate(date)}
      </button>
      <input
        ref={inputRef}
        type="date"
        max={maxDate}
        value={date}
        onChange={(e) => {
          if (e.target.value && e.target.value <= maxDate) {
            onChange(e.target.value);
          }
        }}
        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        aria-label="তারিখ বাছুন"
      />
    </div>
  );
};

// ---------- Account Icons & Logos ----------
export interface AccIconDef {
  key: string;
  color: string;
  Icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}

export const ACC_ICONS: AccIconDef[] = [
  { key: 'cash', color: '#2E7D32', Icon: Banknote },
  { key: 'phone', color: '#D81B60', Icon: Smartphone },
  { key: 'phone2', color: '#EF6C00', Icon: Smartphone },
  { key: 'bank', color: '#1565C0', Icon: Building2 },
  { key: 'bank2', color: '#00838F', Icon: Building2 },
  { key: 'card', color: '#6A1B9A', Icon: CreditCard },
  { key: 'wallet', color: '#546E7A', Icon: Wallet },
  { key: 'savings', color: '#3949AB', Icon: PiggyBank },
  { key: 'savings2', color: '#00897B', Icon: PiggyBank },
  { key: 'land', color: '#6D4C41', Icon: Mountain },
  { key: 'home', color: '#F9A825', Icon: Home },
];

export function defaultIconKey(type: string): string {
  switch (type) {
    case 'cash':
      return 'cash';
    case 'mobile':
      return 'phone';
    case 'bank':
      return 'bank';
    case 'dps':
      return 'savings';
    case 'asset':
      return 'land';
    default:
      return 'wallet';
  }
}

export function iconFor(a: Account): AccIconDef {
  return (
    ACC_ICONS.find((ic) => ic.key === a.icon) ??
    ACC_ICONS.find((ic) => ic.key === defaultIconKey(a.type)) ??
    ACC_ICONS[6]
  );
}

export const AccountBadge: React.FC<{ ic: AccIconDef; sizePx?: number }> = ({
  ic,
  sizePx = 36,
}) => {
  const { Icon, color } = ic;
  return (
    <div
      style={{
        width: sizePx,
        height: sizePx,
        backgroundColor: `${color}26`,
      }}
      className="rounded-full flex items-center justify-center shrink-0 icon-well-3d"
    >
      <Icon className="w-5 h-5" style={{ color }} />
    </div>
  );
};

export const AccountAvatar: React.FC<{ account: Account; sizePx?: number }> = ({
  account,
  sizePx = 34,
}) => {
  const [imgErr, setImgErr] = useState(false);
  const logoUrl = resolveAccountLogoUrl(account.name);

  if (logoUrl && !imgErr) {
    return (
      <div
        style={{ width: Math.round(sizePx * 1.45), height: sizePx }}
        className="rounded-lg bg-white p-1 flex items-center justify-center shrink-0 shadow-sm border border-slate-200/80"
      >
        <img
          src={logoUrl}
          alt={account.name}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }
  return <AccountBadge ic={iconFor(account)} sizePx={sizePx} />;
};

export const BankNameField: React.FC<{
  type: string;
  name: string;
  onChange: (val: string) => void;
}> = ({ type, name, onChange }) => {
  const shown = bankSuggestions(type, name);
  return (
    <div className="space-y-1.5">
      <TextInput value={name} onChange={onChange} label="অ্যাকাউন্টের নাম" />
      {shown.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
          {shown.map((b) => {
            const display = bankNameFor(b, name);
            return (
              <button
                key={b.logo}
                type="button"
                onClick={() => onChange(display)}
                className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
              >
                <div className="w-12 h-7 rounded bg-white p-0.5 flex items-center justify-center border border-slate-200 shrink-0">
                  <img
                    src={`/logos/${b.logo}.png`}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                  {display}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const CategoryField: React.FC<{
  options: string[];
  value: string;
  onChange: (val: string) => void;
}> = ({ options, value, onChange }) => {
  const [focused, setFocused] = useState(false);
  const q = value.trim();
  const shown = !focused
    ? []
    : options
        .filter((opt) => !q || opt.toLowerCase().includes(q.toLowerCase()))
        .filter((opt) => opt.toLowerCase() !== q.toLowerCase())
        .sort((a, b) => {
          const aS = a.toLowerCase().startsWith(q.toLowerCase()) ? 1 : 0;
          const bS = b.toLowerCase().startsWith(q.toLowerCase()) ? 1 : 0;
          return bS - aS;
        })
        .slice(0, q ? 5 : 9);

  const isNew = q.length > 0 && !options.some((o) => o.toLowerCase() === q.toLowerCase());

  return (
    <div className="space-y-1.5">
      <TextInput
        value={value}
        onChange={onChange}
        label="খাত"
        onFocusChange={(f) => {
          if (f) setFocused(true);
          else setTimeout(() => setFocused(false), 160);
        }}
      />
      {shown.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
          {shown.map((n) => (
            <button
              key={n}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(n);
                setFocused(false);
              }}
              className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {isNew && (
        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          নতুন খাত হিসেবে সেভ হবে
        </p>
      )}
    </div>
  );
};

// ---------- SplitLines ----------
export interface SplitLineState {
  acc: Account | null;
  amount: string;
}

export function extractSplits(lines: SplitLineState[]): { acc: Account | null; amount: number }[] {
  return lines
    .map((l) => ({ acc: l.acc, amount: Number.parseFloat(l.amount) }))
    .filter((x) => Number.isFinite(x.amount) && x.amount > 0);
}

export const SplitLines: React.FC<{
  accounts: Account[];
  lines: SplitLineState[];
  onChange: (next: SplitLineState[]) => void;
  accountLabel: string;
}> = ({ accounts, lines, onChange, accountLabel }) => {
  const total = lines.reduce((s, l) => s + (Number.parseFloat(l.amount) || 0), 0);
  return (
    <div className="space-y-2.5">
      {lines.map((line, i) => {
        const options = accounts.filter(
          (a) => a.id === line.acc?.id || !lines.some((other) => other.acc?.id === a.id),
        );
        return (
          <div key={i} className="flex items-center gap-2">
            <div className="flex-[1.25] min-w-0">
              <Picker
                label={lines.length > 1 ? `${accountLabel} (${i + 1})` : accountLabel}
                options={options}
                selected={line.acc}
                text={(a) => `${a.name} (${tk(a.balance)})`}
                fieldText={(a) => a.name}
                onSelect={(sel) => {
                  const copy = [...lines];
                  copy[i] = { ...line, acc: sel };
                  onChange(copy);
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <MoneyField
                value={line.amount}
                onChange={(v) => {
                  const copy = [...lines];
                  copy[i] = { ...line, amount: v };
                  onChange(copy);
                }}
                label="টাকা"
              />
            </div>
            {lines.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(lines.filter((_, idx) => idx !== i))}
                className="p-2 mt-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="বাদ দিন"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => onChange([...lines, { acc: null, amount: '' }])}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline py-1"
      >
        <Plus className="w-4 h-4" />
        আরেকটি অ্যাকাউন্ট
      </button>
      {lines.length > 1 && (
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          মোট: {tk(total)}
        </div>
      )}
    </div>
  );
};

// ---------- DebtTable ----------
export const DebtTable: React.FC<{
  person: string;
  entries: HistoryItem[];
  onEntryClick?: (item: HistoryItem) => void;
}> = ({ person, entries, onEntryClick }) => {
  const total = entries.reduce((s, e) => s + e.delta, 0);
  const [label, amount] = debtTotal(total);

  return (
    <div className="w-full space-y-2">
      <h3 className="text-center text-base font-bold text-slate-900 dark:text-slate-100">
        {person}
      </h3>
      <hr className="border-slate-200 dark:border-slate-700" />
      <div className="grid grid-cols-12 text-xs text-slate-500 dark:text-slate-400 font-medium pb-1">
        <span className="col-span-4">তারিখ</span>
        <span className="col-span-4">ধরন</span>
        <span className="col-span-4 text-right">পরিমাণ</span>
      </div>
      <div className="space-y-1">
        {entries.map((h, idx) => {
          const green = h.payment;
          return (
            <div
              key={`${h.ref}-${idx}`}
              onClick={onEntryClick ? () => onEntryClick(h) : undefined}
              className={`grid grid-cols-12 items-center text-[13px] py-1 rounded-lg px-1 ${
                onEntryClick
                  ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors'
                  : ''
              } ${green ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-100'}`}
            >
              <span className="col-span-4 tabular-nums">{fmtDate(h.date)}</span>
              <span className="col-span-4 truncate">{h.label}</span>
              <span className="col-span-4 text-right font-bold tabular-nums">{tk(h.amount)}</span>
            </div>
          );
        })}
      </div>
      <hr className="border-slate-200 dark:border-slate-700" />
      <div className="flex justify-end text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
        {Math.abs(total) <= 0.0001 ? 'সমস্ত দেনা-পাওনা ক্লিয়ার' : `${label}=${tk(amount)}`}
      </div>
      {entries
        .filter((h) => h.comment.trim().length > 0)
        .map((h, idx) => (
          <p key={idx} className="text-xs text-slate-500 dark:text-slate-400">
            {fmtDateShort(h.date)} - {h.comment}
          </p>
        ))}
    </div>
  );
};

// ---------- EditEntryDialog ----------
export const EditEntryDialog: React.FC<{
  title: string;
  initialAmount: number;
  initialDate: string;
  accounts?: Account[];
  initialAccountId?: number | null;
  accountLabel?: string;
  onDelete?: () => void;
  onDismiss: () => void;
  onSave: (amount: number, dateStr: string, accountId: number | null) => void;
}> = ({
  title,
  initialAmount,
  initialDate,
  accounts = [],
  initialAccountId = null,
  accountLabel = 'অ্যাকাউন্ট',
  onDelete,
  onDismiss,
  onSave,
}) => {
  const { toast } = useHisab();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [account, setAccount] = useState<Account | null>(
    () => accounts.find((a) => a.id === initialAccountId) ?? null,
  );
  const [amount, setAmount] = useState(() =>
    initialAmount % 1 === 0 ? String(Math.round(initialAmount)) : String(initialAmount),
  );
  const [date, setDate] = useState(() =>
    initialDate.length >= 10 ? initialDate.slice(0, 10) : todayLocalDateStr(),
  );

  return (
    <>
      <FormDialog
        title={title}
        centerTitle
        confirmText="সংরক্ষণ"
        onDismiss={onDismiss}
        onDelete={onDelete ? () => setConfirmDelete(true) : undefined}
        onConfirm={() => {
          const a = Number.parseFloat(amount);
          if (!Number.isFinite(a) || a <= 0) {
            toast('সঠিক পরিমাণ দিন');
          } else {
            onSave(a, date, account?.id ?? null);
          }
        }}
      >
        <MoneyField value={amount} onChange={setAmount} />
        {account != null && (
          <Picker
            label={accountLabel}
            options={accounts}
            selected={account}
            text={(a) => `${a.name} (${tk(a.balance)})`}
            fieldText={(a) => a.name}
            onSelect={setAccount}
          />
        )}
        <DateButtonField date={date} onChange={setDate} />
      </FormDialog>

      {confirmDelete && onDelete && (
        <ConfirmDialog
          title="এই লাইনটি মুছবেন?"
          text="মুছলে অ্যাকাউন্টের ব্যালেন্স আগের অবস্থায় ফিরবে। প্রথম এন্ট্রি (ধার দেওয়া/নেওয়া) মুছলে সেই ধারের সব ফেরতও মুছে যাবে।"
          onConfirm={() => {
            setConfirmDelete(false);
            onDelete();
          }}
          onDismiss={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
};
