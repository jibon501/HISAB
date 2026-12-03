import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { Account, DebtKind, HistoryItem, Kind, SplitPair } from '../types';
import { debtLabel, debtNets, fmtDate, repayLabel, tk, todayLocalDateStr, withMoney } from '../utils/format';
import { saveHistoryImage, shareHistory } from '../utils/historyShare';
import {
  ConfirmDialog,
  DateButtonField,
  DebtTable,
  EditEntryDialog,
  extractSplits,
  FormDialog,
  ModalShell,
  SplitLines,
  SplitLineState,
  TextInput,
} from './UiPrimitives';

interface PersonRow {
  person: string;
  net: number;
  date: string;
  lastId: number;
  clearedTotal: number;
}

const DebtAddScreen: React.FC<{
  person: string;
  payKind: DebtKind;
  canPay: boolean;
  giveAccounts: Account[];
  takeAccounts: Account[];
  onCancel: () => void;
  onSave: (newName: string, splits: { accountId: number; amount: number }[]) => void;
  onNewDebt: (kind: DebtKind, newName: string, note: string, splits: SplitPair[]) => void;
}> = ({
  person,
  payKind,
  canPay,
  giveAccounts,
  takeAccounts,
  onCancel,
  onSave,
  onNewDebt,
}) => {
  const { toast } = useHisab();
  const [give, setGive] = useState(payKind !== Kind.LENT);
  const [name, setName] = useState(person);
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<SplitLineState[]>([{ acc: null, amount: '' }]);

  const isRepay = canPay && give === (payKind === Kind.LOAN);
  const newKind: DebtKind = give ? Kind.LENT : Kind.LOAN;

  return (
    <FormDialog
      title={isRepay ? repayLabel(payKind) : debtLabel(newKind)}
      centerTitle
      confirmText="সংরক্ষণ"
      onDismiss={onCancel}
      onConfirm={() => {
        const n = name.trim();
        const splits = extractSplits(lines);
        if (!n) toast('নাম খালি রাখা যাবে না');
        else if (splits.some((s) => s.acc == null)) toast('প্রতিটি টাকার জন্য অ্যাকাউন্ট সিলেক্ট করুন');
        else if (isRepay) {
          onSave(
            n,
            splits.map((s) => ({ accountId: s.acc!.id, amount: s.amount })),
          );
        } else if (splits.length === 0) toast('টাকার পরিমাণ দিন');
        else {
          onNewDebt(
            newKind,
            n,
            note.trim(),
            splits.map((s) => ({ accountId: s.acc?.id ?? null, amount: s.amount })),
          );
        }
      }}
    >
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            if (give) {
              setGive(false);
              setLines([{ acc: null, amount: '' }]);
            }
          }}
          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
            !give
              ? 'btn-3d bg-emerald-600 text-white'
              : 'card-3d text-slate-700 dark:text-slate-200'
          }`}
        >
          নিয়েছি
        </button>
        <button
          type="button"
          onClick={() => {
            if (!give) {
              setGive(true);
              setLines([{ acc: null, amount: '' }]);
            }
          }}
          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
            give
              ? 'btn-3d bg-emerald-600 text-white'
              : 'card-3d text-slate-700 dark:text-slate-200'
          }`}
        >
          দিয়েছি
        </button>
      </div>
      <TextInput value={name} onChange={setName} label="নাম" />
      <SplitLines
        accounts={give ? giveAccounts : takeAccounts}
        lines={lines}
        onChange={setLines}
        accountLabel={give ? 'অ্যাকাউন্ট থেকে কাটবে' : 'অ্যাকাউন্টে জমা হবে'}
      />
      {!isRepay && <TextInput value={note} onChange={setNote} label="নোট (কমেন্টস)" />}
    </FormDialog>
  );
};

const AddDebtDialog: React.FC<{
  kind: DebtKind;
  accounts: Account[];
  personSuggestions: string[];
  onDismiss: () => void;
  onSave: (person: string, note: string, splits: SplitPair[], dateStr: string) => void;
}> = ({ kind, accounts, personSuggestions, onDismiss, onSave }) => {
  const { toast } = useHisab();
  const lent = kind === Kind.LENT;
  const [person, setPerson] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<SplitLineState[]>([{ acc: null, amount: '' }]);
  const [date, setDate] = useState(todayLocalDateStr);

  const q = person.trim();
  const shown = !q
    ? []
    : personSuggestions
        .filter((s) => s.toLowerCase().includes(q.toLowerCase()) && s.toLowerCase() !== q.toLowerCase())
        .sort((a, b) => {
          const aS = a.toLowerCase().startsWith(q.toLowerCase()) ? 1 : 0;
          const bS = b.toLowerCase().startsWith(q.toLowerCase()) ? 1 : 0;
          return bS - aS;
        })
        .slice(0, 5);

  return (
    <FormDialog
      title={debtLabel(kind)}
      centerTitle
      confirmText="সংরক্ষণ"
      onDismiss={onDismiss}
      onConfirm={() => {
        const splits = extractSplits(lines);
        if (!person.trim()) toast('নাম দিন');
        else if (splits.length === 0) toast('টাকার পরিমাণ দিন');
        else if (splits.some((s) => s.acc == null)) toast('প্রতিটি টাকার জন্য অ্যাকাউন্ট সিলেক্ট করুন');
        else {
          onSave(
            person.trim(),
            note.trim(),
            splits.map((s) => ({ accountId: s.acc?.id ?? null, amount: s.amount })),
            date,
          );
        }
      }}
    >
      <TextInput
        value={person}
        onChange={setPerson}
        label={lent ? 'কাকে দিলেন' : 'কার কাছ থেকে নিলেন'}
      />
      {shown.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
          {shown.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPerson(n)}
              className="w-full text-left px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <SplitLines
        accounts={accounts}
        lines={lines}
        onChange={setLines}
        accountLabel={lent ? 'অ্যাকাউন্ট থেকে কাটবে' : 'অ্যাকাউন্টে জমা হবে'}
      />
      <TextInput value={note} onChange={setNote} label="নোট" />
      <DateButtonField date={date} onChange={setDate} />
    </FormDialog>
  );
};

export const DebtsScreen: React.FC = () => {
  const {
    debts,
    accounts,
    personHistory,
    addDebt,
    savePersonEdit,
    addDebtForPerson,
    editHistoryEntry,
    deleteTxn,
    deletePerson,
    toast,
  } = useHisab();

  const [kind, setKind] = useState<DebtKind>(Kind.LENT);
  const [editPerson, setEditPerson] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editingEntry, setEditingEntry] = useState<HistoryItem | null>(null);
  const [addingForPerson, setAddingForPerson] = useState(false);
  const [confirmDeletePerson, setConfirmDeletePerson] = useState(false);

  const lent = kind === Kind.LENT;
  const eps = 0.0001;
  const all = [...(debts[Kind.LENT] ?? []), ...(debts[Kind.LOAN] ?? [])];
  const nets = debtNets(debts);

  const byPerson = new Map<string, typeof all>();
  for (const d of all) {
    const arr = byPerson.get(d.person) ?? [];
    arr.push(d);
    byPerson.set(d.person, arr);
  }

  const rows: PersonRow[] = [];
  for (const [person, ds] of byPerson.entries()) {
    const net = nets.get(person) ?? 0;
    const mine = ds.filter((d) => d.kind === kind);
    const visible = lent ? net > eps : net < -eps;
    const clearedHere = Math.abs(net) <= eps && mine.length > 0;
    if (visible || clearedHere) {
      rows.push({
        person,
        net,
        date: ds.reduce((m, d) => (d.date > m ? d.date : m), ds[0].date),
        lastId: ds.reduce((m, d) => Math.max(m, d.id), 0),
        clearedTotal: mine.reduce((s, d) => s + d.total, 0),
      });
    }
  }
  rows.sort((a, b) => b.lastId - a.lastId);

  const total = rows.reduce(
    (s, r) => s + (lent ? Math.max(0, r.net) : Math.max(0, -r.net)),
    0,
  );

  const personSuggestions = Array.from(
    new Set([...all].sort((a, b) => b.id - a.id).map((d) => d.person)),
  );

  const activeRow = rows.find((r) => r.person === editPerson) ?? null;
  const activePayKind: DebtKind = activeRow && activeRow.net > 0 ? Kind.LENT : Kind.LOAN;
  const activeCanPay =
    activeRow != null &&
    Math.abs(activeRow.net) > eps &&
    all.some((d) => d.person === activeRow.person && d.kind === activePayKind);
  const activeEntries = activeRow ? personHistory(activeRow.person) : [];

  return (
    <div className="relative flex flex-col min-h-full pb-24">
      {/* উপরের ৩ডি দিছি | নিছি বাছাই বক্স */}
      <div className="sticky top-0 z-20 px-3 pt-2 pb-1.5 backdrop-blur-md">
        <div className="relative h-10 w-full rounded-xl bg-slate-200/80 dark:bg-slate-800/90 p-1 groove-3d grid grid-cols-2">
          <div
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-emerald-100 dark:bg-emerald-900/80 shadow-md border border-emerald-300/60 dark:border-emerald-700/60 transition-transform duration-200 ease-out ${
              lent ? 'translate-x-0 left-1' : 'translate-x-full left-1'
            }`}
          />
          <button
            type="button"
            onClick={() => setKind(Kind.LENT)}
            className={`relative z-10 text-sm font-bold transition-colors ${
              lent
                ? 'text-emerald-800 dark:text-emerald-200'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            দিছি
          </button>
          <button
            type="button"
            onClick={() => setKind(Kind.LOAN)}
            className={`relative z-10 text-sm font-bold transition-colors ${
              !lent
                ? 'text-emerald-800 dark:text-emerald-200'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            নিছি
          </button>
        </div>
      </div>

      {/* তালিকা */}
      {rows.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-24 text-slate-500 dark:text-slate-400 text-sm">
          কোনো হিসাব নেই
        </div>
      ) : (
        <div className="px-3 pt-1">
          <div className="card-3d-static rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {rows.map((r, i) => {
              const done = Math.abs(r.net) <= eps;
              const val = done ? r.clearedTotal : lent ? r.net : -r.net;
              return (
                <button
                  key={r.person}
                  type="button"
                  onClick={() => {
                    setEditPerson(r.person);
                    setAddingForPerson(false);
                    setEditingEntry(null);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left transition-colors hover:bg-emerald-50/50 dark:hover:bg-slate-800/70 ${
                    i % 2 === 1 ? 'bg-slate-900/[0.03] dark:bg-white/[0.03]' : ''
                  }`}
                >
                  <div className={`min-w-0 pr-2 ${done ? 'line-through text-slate-400' : ''}`}>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums mr-2">
                      {fmtDate(r.date)}
                    </span>
                    <span
                      className={`text-[15px] font-medium ${
                        done ? 'text-slate-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {r.person}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums shrink-0 ${
                      done
                        ? 'line-through text-slate-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {tk(val)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* নিচের মোট */}
      {rows.length > 0 && (
        <p className="fixed bottom-16 left-4 z-10 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded-lg tabular-nums pointer-events-none">
          {total <= eps
            ? 'সমস্ত দেনা-পাওনা ক্লিয়ার'
            : `${lent ? 'মোট দিয়েছি' : 'মোট নিয়েছি'}: ${tk(total)}`}
        </p>
      )}

      {/* ভাসমান "+" বাটন */}
      <button
        type="button"
        onClick={() => setShowAdd(true)}
        aria-label="নতুন যোগ"
        className="fixed bottom-16 right-4 z-30 w-14 h-14 rounded-2xl fab-3d text-white flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showAdd && (
        <AddDebtDialog
          kind={kind}
          accounts={lent ? withMoney(accounts) : accounts}
          personSuggestions={personSuggestions}
          onDismiss={() => setShowAdd(false)}
          onSave={(person, note, splits, dateStr) => {
            addDebt(kind, person, note, splits, dateStr);
            setShowAdd(false);
          }}
        />
      )}

      {activeRow && (
        <ModalShell onDismiss={() => setEditPerson(null)} maxWidthClass="max-w-sm">
          <div className="max-h-[65vh] overflow-y-auto">
            <DebtTable
              person={activeRow.person}
              entries={activeEntries}
              onEntryClick={(h) => setEditingEntry(h)}
            />
          </div>
          <div className="flex items-center justify-end gap-1 mt-4 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setAddingForPerson(true)}
              className="px-3 py-1.5 rounded-xl text-xl font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              aria-label="যোগ করুন"
            >
              +
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await saveHistoryImage(activeRow.person, activeEntries);
                toast(ok ? 'গ্যালারিতে সেভ হয়েছে' : 'সেভ করা গেল না');
              }}
              className="px-2.5 py-1.5 rounded-xl text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              সেভ গ্যালারি
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await shareHistory(activeRow.person, activeEntries);
                if (res === 'copied') toast('হিসাব ক্লিপবোর্ডে কপি হয়েছে');
                else if (res === 'failed') toast('শেয়ার করা গেল না');
              }}
              className="px-2.5 py-1.5 rounded-xl text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              শেয়ার
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeletePerson(true)}
              className="px-2.5 py-1.5 rounded-xl text-[13px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              মুছুন
            </button>
          </div>
        </ModalShell>
      )}

      {editingEntry && activeRow && (
        <EditEntryDialog
          title={editingEntry.label}
          initialAmount={editingEntry.amount}
          initialDate={editingEntry.date}
          accounts={accounts}
          initialAccountId={editingEntry.accountId}
          accountLabel={
            editingEntry.delta < 0 ? 'কোন অ্যাকাউন্টে জমা হলো' : 'কোন অ্যাকাউন্ট থেকে দেওয়া হলো'
          }
          onDismiss={() => setEditingEntry(null)}
          onDelete={() => {
            deleteTxn(editingEntry.ref);
            setEditingEntry(null);
          }}
          onSave={(amount, dateStr, accountId) => {
            editHistoryEntry(editingEntry.ref, amount, dateStr, accountId);
            setEditingEntry(null);
          }}
        />
      )}

      {addingForPerson && activeRow && (
        <DebtAddScreen
          person={activeRow.person}
          payKind={activePayKind}
          canPay={activeCanPay}
          giveAccounts={withMoney(accounts)}
          takeAccounts={accounts}
          onCancel={() => setAddingForPerson(false)}
          onSave={(newName, splits) => {
            savePersonEdit(activeRow.person, newName, activePayKind, splits);
            setAddingForPerson(false);
            setEditPerson(null);
          }}
          onNewDebt={(newKind, newName, note, splits) => {
            addDebtForPerson(activeRow.person, newName, newKind, note, splits);
            setAddingForPerson(false);
            setEditPerson(null);
          }}
        />
      )}

      {confirmDeletePerson && activeRow && (
        <ConfirmDialog
          title={`"${activeRow.person}" মুছবেন?`}
          text="এই ব্যক্তির সব দেওয়া-নেওয়ার লেনদেন মুছে যাবে এবং অ্যাকাউন্টের ব্যালেন্স আগের অবস্থায় ফিরবে।"
          onConfirm={() => {
            setConfirmDeletePerson(false);
            deletePerson(activeRow.person);
            setEditPerson(null);
          }}
          onDismiss={() => setConfirmDeletePerson(false)}
        />
      )}
    </div>
  );
};
