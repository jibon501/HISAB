import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { HisabDb, SheetData } from '../db/hisabDb';
import { AppSettings } from '../state/appSettings';
import {
  Account,
  Category,
  Debt,
  DebtKind,
  HistoryItem,
  Kind,
  MonthItem,
  Note,
  SplitPair,
  Summary,
  Txn,
} from '../types';
import { parseXlsxBytes } from '../utils/excelIO';
import { todayLocalDateStr } from '../utils/format';

interface ToastMsg {
  id: number;
  text: string;
}

interface Snapshot {
  accounts: Account[];
  txns: Txn[];
  monthExpenses: MonthItem[];
  categories: Category[];
  usedCategories: string[];
  debts: Record<DebtKind, Debt[]>;
  notes: Note[];
  summary: Summary;
}

interface HisabContextValue extends Snapshot {
  filter: string | null;
  dark: boolean;
  hasPin: boolean;
  biometric: boolean;
  refreshSettings: () => void;
  updateDark: (val: boolean) => void;
  toast: (msg: string) => void;
  applyFilter: (category: string | null) => void;
  addTxn: (
    type: 'credit' | 'debit',
    amount: number,
    accountId: number,
    category: string,
    note: string,
  ) => void;
  addTxns: (
    type: 'credit' | 'debit',
    splits: SplitPair[],
    category: string,
    note: string,
    dateStr: string,
  ) => void;
  personHistory: (person: string) => HistoryItem[];
  accountTxns: (accountId: number) => Txn[];
  txnsFor: (category: string | null) => Txn[];
  addNote: (text: string) => void;
  updateNote: (id: number, text: string) => void;
  deleteNote: (id: number) => void;
  addBakiExpense: (amount: number, category: string, note: string, dateStr: string) => void;
  addCategory: (name: string, kind: 'expense' | 'income') => void;
  renameCategory: (id: number, newName: string) => void;
  deleteCategory: (id: number) => void;
  deleteTxn: (id: number) => void;
  editTxn: (id: number, amount: number, dateStr: string) => void;
  editHistoryEntry: (
    ref: number,
    amount: number,
    dateStr: string,
    accountId: number | null,
  ) => void;
  transfer: (fromId: number, toId: number, amount: number) => void;
  addAccount: (name: string, type: string, opening: number, icon: string) => void;
  updateAccount: (id: number, name: string, icon: string) => void;
  deleteAccount: (id: number) => boolean;
  addDebt: (
    kind: DebtKind,
    person: string,
    note: string,
    splits: SplitPair[],
    dateStr: string,
  ) => void;
  deleteDebt: (id: number) => void;
  deletePerson: (person: string) => void;
  savePersonEdit: (
    oldName: string,
    newName: string,
    payKind: DebtKind,
    splits: { accountId: number; amount: number }[],
  ) => void;
  addDebtForPerson: (
    oldName: string,
    newName: string,
    kind: DebtKind,
    note: string,
    splits: SplitPair[],
  ) => void;
  pay: (debt: Debt, amount: number, accountId: number) => void;
  exportSheets: () => SheetData[];
  importXlsxBuffer: (buf: ArrayBuffer) => boolean;
}

const HisabContext = createContext<HisabContextValue | null>(null);

function loadSnapshot(db: HisabDb, filter: string | null): Snapshot {
  const { accounts, debts, monthExpenses, summary } = db.computeSummary();
  return {
    accounts,
    txns: db.txns(filter),
    monthExpenses,
    categories: db.categories(),
    usedCategories: db.usedCategories(),
    debts,
    notes: db.notes(),
    summary,
  };
}

export const HisabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dbRef = useRef<HisabDb | null>(null);
  if (!dbRef.current) dbRef.current = new HisabDb();
  const db = dbRef.current;

  const [filter, setFilter] = useState<string | null>(null);
  const [snap, setSnap] = useState<Snapshot>(() => loadSnapshot(db, null));
  const [settingsState, setSettingsState] = useState(() => {
    const s = AppSettings.getState();
    AppSettings.applyTheme(s.dark);
    return s;
  });
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastSeq = useRef(0);

  const toast = useCallback((text: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const refresh = useCallback(
    (activeFilter: string | null = filter) => {
      setSnap(loadSnapshot(db, activeFilter));
    },
    [db, filter],
  );

  const refreshSettings = useCallback(() => {
    const s = AppSettings.getState();
    AppSettings.applyTheme(s.dark);
    setSettingsState(s);
  }, []);

  const updateDark = useCallback((val: boolean) => {
    AppSettings.updateDark(val);
    setSettingsState(AppSettings.getState());
  }, []);

  const applyFilter = useCallback(
    (category: string | null) => {
      setFilter(category);
      refresh(category);
    },
    [refresh],
  );

  const value = useMemo<HisabContextValue>(
    () => ({
      ...snap,
      filter,
      ...settingsState,
      refreshSettings,
      updateDark,
      toast,
      applyFilter,
      addTxn: (type, amount, accountId, category, note) => {
        db.addTxn(type, amount, accountId, category, note);
        refresh();
      },
      addTxns: (type, splits, category, note, dateStr) => {
        db.addTxns(type, splits, category, note, dateStr);
        refresh();
      },
      personHistory: (person) => db.personHistory(person),
      accountTxns: (accountId) => db.accountTxns(accountId),
      txnsFor: (cat) => db.txns(cat),
      addNote: (text) => {
        db.addNote(text);
        refresh();
      },
      updateNote: (id, text) => {
        db.updateNote(id, text);
        refresh();
      },
      deleteNote: (id) => {
        db.deleteNote(id);
        refresh();
      },
      addBakiExpense: (amount, category, note, dateStr) => {
        db.addBakiExpense(amount, category, note, dateStr);
        refresh();
      },
      addCategory: (name, kind) => {
        db.addCategory(name, kind);
        refresh();
      },
      renameCategory: (id, newName) => {
        db.renameCategory(id, newName);
        refresh();
      },
      deleteCategory: (id) => {
        db.deleteCategory(id);
        refresh();
      },
      deleteTxn: (id) => {
        db.deleteTxn(id);
        refresh();
      },
      editTxn: (id, amount, dateStr) => {
        db.updateTxn(id, amount, dateStr);
        refresh();
      },
      editHistoryEntry: (ref, amount, dateStr, accountId) => {
        if (ref < 0) db.updateDebtEntry(-ref, amount, dateStr, accountId);
        else db.updateTxn(ref, amount, dateStr, accountId);
        refresh();
      },
      transfer: (fromId, toId, amount) => {
        db.transfer(fromId, toId, amount);
        refresh();
      },
      addAccount: (name, type, opening, icon) => {
        db.addAccount(name, type, opening, icon);
        refresh();
      },
      updateAccount: (id, name, icon) => {
        db.updateAccount(id, name, icon);
        refresh();
      },
      deleteAccount: (id) => {
        const ok = db.deleteAccount(id);
        refresh();
        return ok;
      },
      addDebt: (kind, person, note, splits, dateStr) => {
        db.addDebt(kind, person, note, splits, dateStr);
        refresh();
      },
      deleteDebt: (id) => {
        db.deleteDebt(id);
        refresh();
      },
      deletePerson: (person) => {
        [Kind.LENT, Kind.LOAN].forEach((k) => {
          db.debts(k)
            .filter((d) => d.person === person)
            .forEach((d) => db.deleteDebt(d.id));
        });
        refresh();
      },
      savePersonEdit: (oldName, newName, payKind, splits) => {
        if (newName !== oldName) {
          db.renameDebtPerson(Kind.LENT, oldName, newName);
          db.renameDebtPerson(Kind.LOAN, oldName, newName);
        }
        const left = db
          .debts(payKind)
          .filter((d) => d.person === newName)
          .sort((a, b) => a.id - b.id)
          .map((d) => ({ debt: d, rem: d.remaining }));
        for (const s of splits) {
          let rest = s.amount;
          for (const item of left) {
            if (rest <= 0.0001) break;
            if (item.rem <= 0.0001) continue;
            const part = Math.min(rest, item.rem);
            db.pay(item.debt, part, s.accountId);
            item.rem -= part;
            rest -= part;
          }
          if (rest > 0.0001 && left.length > 0) {
            db.pay(left[left.length - 1].debt, rest, s.accountId);
          }
        }
        refresh();
      },
      addDebtForPerson: (oldName, newName, kind, note, splits) => {
        if (newName !== oldName) {
          db.renameDebtPerson(Kind.LENT, oldName, newName);
          db.renameDebtPerson(Kind.LOAN, oldName, newName);
        }
        db.addDebt(kind, newName, note, splits, todayLocalDateStr());
        refresh();
      },
      pay: (debt, amount, accountId) => {
        db.pay(debt, amount, accountId);
        refresh();
      },
      exportSheets: () => db.exportSheets(),
      importXlsxBuffer: (buf) => {
        try {
          const parsed = parseXlsxBytes(buf);
          db.replaceAll(parsed);
          refresh();
          return true;
        } catch {
          return false;
        }
      },
    }),
    [snap, filter, settingsState, refreshSettings, updateDark, toast, applyFilter, db, refresh],
  );

  return (
    <HisabContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 pointer-events-none px-4 w-full max-w-sm items-center">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium shadow-xl border border-slate-700/60 dark:border-slate-300 text-center"
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </HisabContext.Provider>
  );
};

export function useHisab(): HisabContextValue {
  const ctx = useContext(HisabContext);
  if (!ctx) throw new Error('useHisab must be used inside HisabProvider');
  return ctx;
}
