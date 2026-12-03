import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Filter,
  FolderKanban,
  Plus,
  Trash2,
} from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { DEBT_CATS, SplitPair, Txn } from '../types';
import { fmtDate, monthLabel, tk, todayLocalDateStr, withMoney } from '../utils/format';
import { exportTransactionsPdf } from '../utils/txnPdf';
import { CategoriesDialog } from './CategoriesDialog';
import {
  CategoryField,
  ConfirmDialog,
  DateButtonField,
  extractSplits,
  FormDialog,
  ModalShell,
  MoneyField,
  Picker,
  SplitLines,
  SplitLineState,
  TextInput,
} from './UiPrimitives';

const AddTxnDialog: React.FC<{
  onDismiss: () => void;
}> = ({ onDismiss }) => {
  const { accounts, categories, addCategory, addBakiExpense, addTxns, toast } = useHisab();
  const [type, setType] = useState<'debit' | 'credit'>('debit');
  const [lines, setLines] = useState<SplitLineState[]>([{ acc: null, amount: '' }]);
  const [cat, setCat] = useState('');
  const [note, setNote] = useState('');
  const [baki, setBaki] = useState(false);
  const [date, setDate] = useState(todayLocalDateStr);

  const expenseCats = categories.filter((c) => c.kind === 'expense').map((c) => c.name);
  const incomeCats = categories.filter((c) => c.kind === 'income').map((c) => c.name);

  const pickType = (t: 'debit' | 'credit') => {
    setType(t);
    setCat('');
    if (t !== 'debit') setBaki(false);
    setLines((prev) => prev.map((l) => ({ ...l, acc: null })));
  };

  return (
    <FormDialog
      title="নতুন লেনদেন"
      centerTitle
      confirmText="সংরক্ষণ"
      onDismiss={onDismiss}
      onConfirm={() => {
        const splits = extractSplits(lines);
        const c = cat.trim();
        const isBaki = type === 'debit' && baki;
        if (splits.length === 0) toast('টাকার পরিমাণ দিন');
        else if (!c) toast('খাত দিন');
        else {
          addCategory(c, type === 'debit' ? 'expense' : 'income');
          const pairs: SplitPair[] = splits.map((s) => ({
            accountId: s.acc?.id ?? null,
            amount: s.amount,
          }));
          if (isBaki) {
            addBakiExpense(
              pairs.reduce((sum, s) => sum + s.amount, 0),
              c,
              note.trim(),
              date,
            );
          } else {
            addTxns(type, pairs, c, note.trim(), date);
          }
          onDismiss();
        }
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => pickType('debit')}
          className={`h-11 rounded-xl text-xs font-bold transition-all ${
            type === 'debit'
              ? 'btn-3d bg-[#191970] text-white border border-[#191970]'
              : 'card-3d text-slate-700 dark:text-slate-200'
          }`}
        >
          খরচ
        </button>
        <button
          type="button"
          onClick={() => pickType('credit')}
          className={`h-11 rounded-xl text-xs font-bold transition-all ${
            type === 'credit'
              ? 'btn-3d bg-[#191970] text-white border border-[#191970]'
              : 'card-3d text-slate-700 dark:text-slate-200'
          }`}
        >
          আয়
        </button>
      </div>

      {type === 'debit' && baki ? (
        <MoneyField
          value={lines[0]?.amount ?? ''}
          onChange={(v) => setLines([{ acc: null, amount: v }])}
        />
      ) : (
        <SplitLines
          accounts={type === 'debit' ? withMoney(accounts) : accounts}
          lines={lines}
          onChange={setLines}
          accountLabel={type === 'debit' ? 'অ্যাকাউন্ট থেকে কাটবে' : 'অ্যাকাউন্টে জমা হবে'}
        />
      )}

      <CategoryField
        options={type === 'debit' ? expenseCats : incomeCats}
        value={cat}
        onChange={setCat}
      />

      {type === 'debit' && (
        <div className="flex items-center justify-between py-1">
          <span className="text-sm text-slate-800 dark:text-slate-200">
            বাকি (এখনো টাকা দিইনি)
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={baki}
            onClick={() => setBaki((b) => !b)}
            className={`w-12 h-7 rounded-full p-1 transition-colors groove-3d flex items-center ${
              baki ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-md" />
          </button>
        </div>
      )}

      <TextInput value={note} onChange={setNote} label="নোট" />
      <DateButtonField date={date} onChange={setDate} />
    </FormDialog>
  );
};

const PdfDialog: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  const { filter, usedCategories, txnsFor, toast } = useHisab();
  const allCat = 'সব খাত';
  const allMonth = 'সব মাস';
  const months = Array.from(new Set(txnsFor(null).map((t) => t.date.slice(0, 7)))).sort((a, b) =>
    b.localeCompare(a),
  );
  const [cat, setCat] = useState(filter ?? allCat);
  const [month, setMonth] = useState(allMonth);

  return (
    <ModalShell onDismiss={onDismiss} maxWidthClass="max-w-sm">
      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-3">PDF এক্সপোর্ট</h3>
      <div className="space-y-3">
        <Picker
          label="খাত"
          options={[allCat, ...usedCategories]}
          selected={cat}
          text={(s) => s}
          onSelect={setCat}
        />
        <Picker
          label="মাস"
          options={[allMonth, ...months.map((m) => monthLabel(m))]}
          selected={month}
          text={(s) => s}
          onSelect={setMonth}
        />
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button
          type="button"
          onClick={onDismiss}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
        >
          বাতিল
        </button>
        <button
          type="button"
          onClick={() => {
            const catKey = cat === allCat ? null : cat;
            const monthKey = months.find((m) => monthLabel(m) === month) ?? null;
            const list = txnsFor(catKey).filter((t) => !monthKey || t.date.startsWith(monthKey));
            const sub = `খাত: ${catKey ?? 'সব'} • মাস: ${monthKey ? monthLabel(monthKey) : 'সব'}`;
            try {
              exportTransactionsPdf('লগবুক', sub, list, `logbook-${todayLocalDateStr()}.pdf`);
              toast('PDF এক্সপোর্ট হয়েছে');
            } catch {
              toast('PDF করা গেল না');
            }
            onDismiss();
          }}
          className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
        >
          এক্সপোর্ট
        </button>
      </div>
    </ModalShell>
  );
};

export const TransactionsScreen: React.FC = () => {
  const { txns, filter, usedCategories, applyFilter, deleteTxn } = useHisab();
  const [showAdd, setShowAdd] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [showCats, setShowCats] = useState(false);
  const [showPdf, setShowPdf] = useState(false);
  const [toDelete, setToDelete] = useState<Txn | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setFilterOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [filterOpen]);

  const net = txns.reduce((s, t) => s + (t.type === 'credit' ? t.amount : -t.amount), 0);

  return (
    <div className="relative flex flex-col min-h-full pb-24">
      {/* উপরের বার */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-4 h-12 backdrop-blur-md">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
          {filter ?? ''}
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPdf(true)}
            aria-label="PDF এক্সপোর্ট"
            className="w-9 h-9 rounded-xl card-3d flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowCats(true)}
            aria-label="খাত"
            className="w-9 h-9 rounded-xl card-3d flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            <FolderKanban className="w-4 h-4" />
          </button>
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              aria-label="খাত ফিল্টার"
              className={`w-9 h-9 rounded-xl card-3d flex items-center justify-center ${
                filter
                  ? 'text-amber-500'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              <Filter className="w-4 h-4" />
            </button>
            {filterOpen && (
              <div className="absolute right-0 mt-1.5 w-48 max-h-72 overflow-y-auto rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl py-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    applyFilter(null);
                    setFilterOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                >
                  সব খাত
                </button>
                {usedCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      applyFilter(c);
                      setFilterOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* লেনদেন তালিকা */}
      {txns.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-24 text-sm text-slate-500 dark:text-slate-400">
          কোনো লেনদেন নেই
        </div>
      ) : (
        <div className="px-3 pt-1">
          <div className="card-3d-static rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {txns.map((t, i) => {
              const credit = t.type === 'credit';
              const strike = t.cleared ? 'line-through text-slate-400 dark:text-slate-500' : '';
              const amtColor = t.cleared
                ? 'text-slate-400 dark:text-slate-500 line-through'
                : credit
                  ? 'text-[#2E7D32] dark:text-emerald-400'
                  : 'text-[#C62828] dark:text-red-400';
              const notePart =
                t.note.trim() && !t.baki && !DEBT_CATS.has(t.category) ? ` • ${t.note}` : '';
              const bakiNote = t.baki && t.note.trim() ? ` • ${t.note}` : '';

              return (
                <div
                  key={t.id}
                  className={`flex items-center px-3 py-2 gap-2.5 ${
                    i % 2 === 1 ? 'bg-slate-900/[0.03] dark:bg-white/[0.03]' : ''
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg icon-well-3d flex items-center justify-center shrink-0 ${
                      t.cleared
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        : credit
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#2E7D32] dark:text-emerald-400'
                          : 'bg-red-50 dark:bg-red-950/60 text-[#C62828] dark:text-red-400'
                    }`}
                  >
                    {credit ? (
                      <ArrowDown className="w-4 h-4" />
                    ) : (
                      <ArrowUp className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-sm font-semibold leading-tight ${
                          strike || 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {t.category}
                      </span>
                      {t.baki && (
                        <span
                          className={`text-[11px] font-bold ${
                            t.cleared ? 'line-through text-slate-400' : 'text-amber-500'
                          }`}
                        >
                          বাকি
                        </span>
                      )}
                      {!t.baki && DEBT_CATS.has(t.category) && t.note.trim() && (
                        <span
                          className={`text-[11px] ${
                            t.cleared ? 'line-through text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {t.note}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] leading-tight mt-0.5 truncate tabular-nums ${
                        t.cleared
                          ? 'line-through text-slate-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {fmtDate(t.date)}
                      {notePart}
                      {bakiNote}
                    </p>
                  </div>

                  <span className={`text-sm font-bold tabular-nums shrink-0 ${amtColor}`}>
                    {credit ? '+' : '-'}
                    {tk(t.amount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setToDelete(t)}
                    aria-label="মুছুন"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* নিচের নিট মোট */}
      <p className="fixed bottom-16 left-4 z-10 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded-lg tabular-nums pointer-events-none">
        মোট: {tk(net)}
      </p>

      {/* ভাসমান "+" বাটন */}
      <button
        type="button"
        onClick={() => setShowAdd(true)}
        aria-label="নতুন লেনদেন"
        className="fixed bottom-16 right-4 z-30 w-14 h-14 rounded-2xl fab-3d text-white flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showAdd && <AddTxnDialog onDismiss={() => setShowAdd(false)} />}
      {showCats && <CategoriesDialog onDismiss={() => setShowCats(false)} />}
      {showPdf && <PdfDialog onDismiss={() => setShowPdf(false)} />}
      {toDelete && (
        <ConfirmDialog
          title="লেনদেন মুছবেন?"
          text={`${toDelete.category} • ${tk(toDelete.amount)}\nঅ্যাকাউন্টের ব্যালেন্স সেই অনুযায়ী ঠিক হয়ে যাবে।`}
          onConfirm={() => {
            deleteTxn(toDelete.id);
            setToDelete(null);
          }}
          onDismiss={() => setToDelete(null)}
        />
      )}
    </div>
  );
};
