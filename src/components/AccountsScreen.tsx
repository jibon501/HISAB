import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { Account, OTHER_ACCOUNT, TYPE_LABELS } from '../types';
import { fmtDate, tk, typeLabel, withMoney } from '../utils/format';
import { ExcelBar } from './ExcelBar';
import {
  AccountAvatar,
  BankNameField,
  ConfirmDialog,
  defaultIconKey,
  FormDialog,
  ModalShell,
  MoneyField,
  Picker,
  TextInput,
} from './UiPrimitives';

const NEW_TYPE = '__new_type__';

const AddAccountDialog: React.FC<{
  customTypes: string[];
  onDismiss: () => void;
  onSave: (name: string, type: string, opening: number, icon: string) => void;
}> = ({ customTypes, onDismiss, onSave }) => {
  const { toast } = useHisab();
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [opening, setOpening] = useState('');
  const [newType, setNewType] = useState('');

  const options = [
    ...Object.keys(TYPE_LABELS).filter((k) => k !== 'other'),
    ...customTypes,
    NEW_TYPE,
  ];

  return (
    <FormDialog
      title="নতুন অ্যাকাউন্ট"
      confirmText="যোগ করুন"
      onDismiss={onDismiss}
      onConfirm={() => {
        const typed = newType.trim();
        if (type === NEW_TYPE && !typed) toast('নতুন ধরনের নাম দিন');
        else if (!name.trim()) toast('অ্যাকাউন্টের নাম দিন');
        else {
          const matchedEntry = Object.entries(TYPE_LABELS).find(([, v]) => v === typed);
          const finalType =
            type !== NEW_TYPE ? type : matchedEntry ? matchedEntry[0] : typed;
          onSave(
            name.trim(),
            finalType,
            Number.parseFloat(opening) || 0,
            defaultIconKey(finalType),
          );
        }
      }}
    >
      <Picker
        label="ধরন"
        options={options}
        selected={type}
        text={(it) => (it === NEW_TYPE ? '+ নতুন ধরন যোগ করুন' : typeLabel(it))}
        onSelect={setType}
      />
      {type === NEW_TYPE && (
        <TextInput value={newType} onChange={setNewType} label="নতুন ধরনের নাম" />
      )}
      <BankNameField type={type} name={name} onChange={setName} />
      <MoneyField value={opening} onChange={setOpening} label="শুরুর ব্যালেন্স" />
    </FormDialog>
  );
};

const EditAccountDialog: React.FC<{
  account: Account;
  onDismiss: () => void;
  onSave: (name: string) => void;
  onDelete: () => void;
}> = ({ account, onDismiss, onSave, onDelete }) => {
  const { toast } = useHisab();
  const [name, setName] = useState(account.name);

  return (
    <ModalShell onDismiss={onDismiss} maxWidthClass="max-w-sm">
      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-3">
        অ্যাকাউন্ট এডিট
      </h3>
      <BankNameField type={account.type} name={name} onChange={setName} />
      <div className="flex items-center justify-end gap-2 mt-5">
        <button
          type="button"
          onClick={onDelete}
          className="px-3.5 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          মুছুন
        </button>
        <button
          type="button"
          onClick={() => {
            if (!name.trim()) toast('নাম খালি রাখা যাবে না');
            else onSave(name.trim());
          }}
          className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
        >
          সংরক্ষণ
        </button>
      </div>
    </ModalShell>
  );
};

const TransferDialog: React.FC<{
  onDismiss: () => void;
  onSave: (from: number, to: number, amount: number) => void;
}> = ({ onDismiss, onSave }) => {
  const { accounts, toast } = useHisab();
  const [from, setFrom] = useState<Account | null>(null);
  const [to, setTo] = useState<Account | null>(null);
  const [amount, setAmount] = useState('');

  const label = (a: Account) => `${a.name} (${tk(a.balance)})`;

  return (
    <FormDialog
      title="ট্রান্সফার (যেমন: ব্যাংক থেকে DPS)"
      confirmText="ট্রান্সফার"
      onDismiss={onDismiss}
      onConfirm={() => {
        const a = Number.parseFloat(amount);
        if (!Number.isFinite(a) || a <= 0 || !from || !to || from.id === to.id) {
          toast('সঠিক তথ্য দিন (দুটি আলাদা অ্যাকাউন্ট লাগবে)');
        } else {
          onSave(from.id, to.id, a);
        }
      }}
    >
      <Picker
        label="যে অ্যাকাউন্ট থেকে"
        options={withMoney(accounts)}
        selected={from}
        text={label}
        onSelect={setFrom}
      />
      <Picker label="যে অ্যাকাউন্টে" options={accounts} selected={to} text={label} onSelect={setTo} />
      <MoneyField value={amount} onChange={setAmount} />
    </FormDialog>
  );
};

export const AccountsScreen: React.FC = () => {
  const {
    accounts,
    accountTxns,
    addAccount,
    updateAccount,
    deleteAccount,
    transfer,
    toast,
  } = useHisab();

  const [showAdd, setShowAdd] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [viewing, setViewing] = useState<Account | null>(null);
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);

  const customTypes = Array.from(new Set(accounts.map((a) => a.type))).filter(
    (t) => !(t in TYPE_LABELS),
  );
  const typeOrder = [
    ...Object.keys(TYPE_LABELS).filter((k) => k !== 'other'),
    ...customTypes,
    'other',
  ];

  const viewingBalance = viewing
    ? accounts.find((a) => a.id === viewing.id)?.balance ?? viewing.balance
    : 0;
  const viewingTxns = viewing ? accountTxns(viewing.id) : [];

  return (
    <div className="relative min-h-full pb-24">
      <ExcelBar onTransfer={() => setShowTransfer(true)} />

      <div className="px-4 pt-1 space-y-3">
        {typeOrder.map((type) => {
          const group = accounts.filter((a) => a.type === type);
          if (group.length === 0) return null;
          return (
            <div key={type} className="space-y-1.5">
              <p className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                {typeLabel(type)}
              </p>
              <div className="space-y-2">
                {group.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setViewing(a)}
                    className="w-full card-3d rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left"
                  >
                    <AccountAvatar account={a} sizePx={32} />
                    <span className="flex-1 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {a.name}
                    </span>
                    <span
                      className={`text-base font-extrabold tabular-nums shrink-0 ${
                        a.balance < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {tk(a.balance)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => setShowAdd(true)}
        aria-label="নতুন অ্যাকাউন্ট"
        className="fixed bottom-16 right-4 z-30 w-14 h-14 rounded-2xl fab-3d text-white flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showAdd && (
        <AddAccountDialog
          customTypes={customTypes}
          onDismiss={() => setShowAdd(false)}
          onSave={(name, type, opening, icon) => {
            addAccount(name, type, opening, icon);
            setShowAdd(false);
          }}
        />
      )}

      {showTransfer && (
        <TransferDialog
          onDismiss={() => setShowTransfer(false)}
          onSave={(from, to, amount) => {
            transfer(from, to, amount);
            setShowTransfer(false);
          }}
        />
      )}

      {viewing && (
        <ModalShell onDismiss={() => setViewing(null)} maxWidthClass="max-w-sm">
          <div className="mb-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{viewing.name}</h3>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              ব্যালেন্স: {tk(viewingBalance)}
            </p>
          </div>
          <hr className="border-slate-200 dark:border-slate-700 mb-2" />
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {viewingTxns.length === 0 ? (
              <p className="py-4 text-sm text-slate-500 dark:text-slate-400">কোনো লেনদেন নেই</p>
            ) : (
              viewingTxns.map((t) => {
                const credit = t.type === 'credit';
                const amtColor = t.cleared
                  ? 'text-slate-400 line-through'
                  : credit
                    ? 'text-[#2E7D32] dark:text-emerald-400'
                    : 'text-[#C62828] dark:text-red-400';
                return (
                  <div key={t.id} className="flex items-center justify-between py-2 gap-2">
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm truncate ${
                          t.cleared
                            ? 'line-through text-slate-400'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {t.category}
                        {t.note.trim() ? ` • ${t.note}` : ''}
                      </p>
                      <p
                        className={`text-[11px] tabular-nums ${
                          t.cleared ? 'line-through text-slate-400' : 'text-slate-400'
                        }`}
                      >
                        {fmtDate(t.date)}
                      </p>
                    </div>
                    <span className={`text-sm font-bold tabular-nums shrink-0 ${amtColor}`}>
                      {credit ? '+' : '-'}
                      {tk(t.amount)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          <div className="flex justify-end gap-2 mt-4 pt-2 border-t border-slate-200 dark:border-slate-700">
            {viewing.name !== OTHER_ACCOUNT && (
              <button
                type="button"
                onClick={() => {
                  const a = viewing;
                  setViewing(null);
                  setEditing(a);
                }}
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                সম্পাদনা
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewing(null)}
              className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
            >
              বন্ধ
            </button>
          </div>
        </ModalShell>
      )}

      {editing && (
        <EditAccountDialog
          account={editing}
          onDismiss={() => setEditing(null)}
          onSave={(name) => {
            updateAccount(editing.id, name, editing.icon);
            setEditing(null);
          }}
          onDelete={() => {
            const a = editing;
            setEditing(null);
            setDeleting(a);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`"${deleting.name}" মুছবেন?`}
          text="যে অ্যাকাউন্টে কোনো লেনদেন নেই শুধু সেটাই মোছা যায়।"
          onConfirm={() => {
            const ok = deleteAccount(deleting.id);
            if (!ok) toast('এই অ্যাকাউন্টে লেনদেন আছে, তাই মোছা গেল না');
            setDeleting(null);
          }}
          onDismiss={() => setDeleting(null)}
        />
      )}
    </div>
  );
};
