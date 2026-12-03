import React, { useEffect, useRef, useState } from 'react';
import {
  Banknote,
  Landmark,
  MoreHorizontal,
  PiggyBank,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { Account, ASSET_EXCLUDED_TYPES, DebtKind, Kind, OTHER_ACCOUNT } from '../types';
import { debtNets, tk } from '../utils/format';
import { ConfirmDialog, DebtTable, ModalShell, MoneyField, Picker } from './UiPrimitives';

type DetailKind = 'CASH' | 'LENT' | 'LOAN' | 'EXPENSE' | 'DPS' | 'ASSET' | 'OTHER';

interface DRow {
  name: string;
  value: number;
  sub?: string;
  kind?: DebtKind;
  payDebtId?: number;
}

const HeroCashCard: React.FC<{ value: number; isCurrent: boolean }> = ({ value, isCurrent }) => {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isCurrent) setFlipped(false);
  }, [isCurrent]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') setFlipped(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 12;
    const rx = (0.5 - py) * 10;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <div
      ref={cardRef}
      onClick={() => setFlipped((f) => !f)}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      className="perspective-1400 w-full cursor-pointer select-none"
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 180ms ease-out',
        }}
        className="w-full"
      >
        <div
          className={`relative w-full min-h-[150px] sm:min-h-[172px] preserve-3d transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* সামনের পিঠ: আরবি আয়াত ও বাংলা অর্থ */}
          <div
            className="backface-hidden absolute inset-0 rounded-[22px] px-4 py-4 flex flex-col items-center justify-center text-center overflow-hidden border border-emerald-400/30 shadow-[0_6px_0_#044e3b,0_18px_36px_-8px_rgba(6,95,70,0.5)]"
            style={{
              background: 'linear-gradient(135deg, #065f46 0%, #0f766e 60%, #115e59 100%)',
            }}
          >
            {/* 3D specular glare */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.42), transparent 55%)`,
              }}
            />
            <div className="relative z-10 space-y-2 max-w-xl">
              <p
                dir="rtl"
                className="font-arabic text-[15px] sm:text-lg leading-[1.9] font-bold text-white drop-shadow-sm"
              >
                ٱلْمَالُ وَٱلْبَنُونَ زِينَةُ ٱلْحَيَوٰةِ ٱلدُّنْيَا ۖ
                <br />
                وَٱلْبَـٰقِيَـٰتُ ٱلصَّـٰلِحَـٰتُ خَيْرٌ عِندَ رَبِّكَ ثَوَابًا وَخَيْرٌ أَمَلًا
              </p>
              <p className="text-[11px] sm:text-xs leading-relaxed text-emerald-100">
                সম্পদ ও সন্তান-সন্ততি দুনিয়ার জীবনের শোভা। আর স্থায়ী সৎকাজ তোমার রবের নিকট প্রতিদানে উত্তম এবং প্রত্যাশাতেও উত্তম। (আল-কাহফ ১৮:৪৬)
              </p>
            </div>
          </div>

          {/* পেছনের পিঠ: ক্যাশ ব্যালেন্স */}
          <div
            className="backface-hidden rotate-y-180 absolute inset-0 rounded-[22px] px-5 py-4 flex items-center justify-between overflow-hidden border border-emerald-400/30 shadow-[0_6px_0_#044e3b,0_18px_36px_-8px_rgba(6,95,70,0.5)]"
            style={{
              background: 'linear-gradient(135deg, #065f46 0%, #0f766e 60%, #115e59 100%)',
            }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background: `radial-gradient(circle at ${100 - tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.4), transparent 55%)`,
              }}
            />
            <div className="relative z-10">
              <p className="text-xs sm:text-sm font-semibold text-emerald-100">ক্যাশ ব্যালেন্স</p>
              <p className="text-3xl sm:text-4xl font-extrabold text-white tabular-nums mt-0.5 drop-shadow">
                {tk(value)}
              </p>
            </div>
            <div className="relative z-10 w-14 h-14 rounded-2xl bg-white/20 border border-white/25 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <Banknote className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{
  title: string;
  value: number;
  accentClass: string;
  iconBgClass: string;
  Icon: React.FC<{ className?: string }>;
  onClick: () => void;
  className?: string;
}> = ({ title, value, accentClass, iconBgClass, Icon, onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`card-3d rounded-2xl p-3.5 text-left flex flex-col justify-center gap-2.5 w-full ${className}`}
  >
    <div className={`w-9 h-9 rounded-xl icon-well-3d flex items-center justify-center ${iconBgClass}`}>
      <Icon className={`w-5 h-5 ${accentClass}`} />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{title}</p>
      <p className={`text-xl font-extrabold tabular-nums truncate ${accentClass}`}>{tk(value)}</p>
    </div>
  </button>
);

const PayBakiDialog: React.FC<{ debtId: number; onDone: () => void }> = ({ debtId, onDone }) => {
  const { debts, accounts, pay, deleteDebt, toast } = useHisab();
  const debt = (debts[Kind.SHOP] ?? []).find((d) => d.id === debtId);
  const [amount, setAmount] = useState(() => {
    if (!debt) return '';
    return debt.remaining % 1 === 0 ? String(Math.round(debt.remaining)) : String(debt.remaining);
  });
  const [acc, setAcc] = useState<Account | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!debt) onDone();
  }, [debt, onDone]);

  if (!debt) return null;

  const usableAccounts = accounts.filter((a) => a.balance > 0 || a.name === OTHER_ACCOUNT);

  return (
    <>
      <ModalShell onDismiss={onDone} maxWidthClass="max-w-sm">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">বাকি পরিশোধ</h3>
        <div className="space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-200">
            {debt.person} • বাকি {tk(debt.remaining)}
          </p>
          <MoneyField value={amount} onChange={setAmount} label="কত টাকা দিচ্ছেন" />
          <Picker
            label="অ্যাকাউন্ট থেকে কাটবে"
            options={usableAccounts}
            selected={acc}
            text={(a) => `${a.name} (${tk(a.balance)})`}
            onSelect={setAcc}
          />
        </div>
        <div className="flex items-center justify-end gap-1.5 mt-5">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-3 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            মুছুন
          </button>
          <button
            type="button"
            onClick={onDone}
            className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={() => {
              const a = Number.parseFloat(amount);
              if (!Number.isFinite(a) || a <= 0) toast('সঠিক পরিমাণ দিন');
              else if (a > debt.remaining) toast('বাকির চেয়ে বেশি দেওয়া যাবে না');
              else if (!acc) toast('অ্যাকাউন্ট সিলেক্ট করুন');
              else {
                pay(debt, a, acc.id);
                onDone();
              }
            }}
            className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
          >
            পরিশোধ
          </button>
        </div>
      </ModalShell>

      {confirmDelete && (
        <ConfirmDialog
          title={`"${debt.person}" মুছবেন?`}
          text="এই বাকি খরচ মাসের খরচ থেকে বাদ যাবে এবং এর আগের পরিশোধের লেনদেনও মুছে অ্যাকাউন্টের ব্যালেন্স আগের অবস্থায় ফিরবে।"
          onConfirm={() => {
            setConfirmDelete(false);
            deleteDebt(debt.id);
            onDone();
          }}
          onDismiss={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
};

export const DashboardScreen: React.FC<{ isCurrent: boolean }> = ({ isCurrent }) => {
  const { summary, accounts, debts, monthExpenses, personHistory } = useHisab();
  const [detail, setDetail] = useState<DetailKind | null>(null);
  const [historyPerson, setHistoryPerson] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<number | null>(null);

  const rowsFor = (d: DetailKind): DRow[] => {
    const accsOf = (...types: string[]) =>
      accounts
        .filter((a) => types.includes(a.type) && a.balance !== 0)
        .map((a) => ({ name: a.name, value: a.balance }));

    const nets = debtNets(debts);
    const owed = (kind: DebtKind): DRow[] =>
      Array.from(nets.entries())
        .filter(([, n]) => (kind === Kind.LENT ? n > 0.0001 : n < -0.0001))
        .map(([person, n]) => ({
          name: person,
          value: kind === Kind.LENT ? n : -n,
          kind,
        }))
        .sort((a, b) => b.value - a.value);

    switch (d) {
      case 'CASH':
        return accsOf('cash', 'mobile', 'bank');
      case 'LOAN':
        return owed(Kind.LOAN);
      case 'LENT':
        return owed(Kind.LENT);
      case 'DPS':
        return accsOf('dps');
      case 'ASSET':
        return accounts
          .filter(
            (a) =>
              !ASSET_EXCLUDED_TYPES.has(a.type) &&
              a.name !== OTHER_ACCOUNT &&
              a.type !== 'other' &&
              a.balance !== 0,
          )
          .map((a) => ({ name: a.name, value: a.balance }));
      case 'OTHER':
        return accounts
          .filter((a) => (a.name === OTHER_ACCOUNT || a.type === 'other') && a.balance !== 0)
          .map((a) => ({ name: a.name, value: a.balance }));
      case 'EXPENSE':
        return monthExpenses.map((m) => ({
          name: m.title,
          value: m.amount,
          sub: m.remaining > 0 ? `বাকি ${tk(m.remaining)} • চাপলে পরিশোধ` : undefined,
          payDebtId: m.remaining > 0 && m.debtId > 0 ? m.debtId : undefined,
        }));
    }
  };

  const detailRows = detail ? rowsFor(detail) : [];
  const detailBaki = detail === 'EXPENSE' ? summary.monthBaki : null;

  return (
    <div className="px-4 py-3 space-y-3 pb-6">
      <HeroCashCard value={summary.cash} isCurrent={isCurrent} />

      <div className="grid grid-cols-2 gap-3">
        <SummaryCard
          title="ধার দেওয়া"
          value={summary.lent}
          accentClass="text-emerald-600 dark:text-emerald-400"
          iconBgClass="bg-emerald-50 dark:bg-emerald-950/60"
          Icon={TrendingUp}
          onClick={() => setDetail('LENT')}
        />
        <SummaryCard
          title="ধার নেওয়া"
          value={summary.loan}
          accentClass="text-red-600 dark:text-red-400"
          iconBgClass="bg-red-50 dark:bg-red-950/60"
          Icon={TrendingDown}
          onClick={() => setDetail('LOAN')}
        />
      </div>

      <SummaryCard
        title="এই মাসের খরচ"
        value={summary.monthExpense}
        accentClass="text-purple-600 dark:text-purple-400"
        iconBgClass="bg-purple-50 dark:bg-purple-950/60"
        Icon={ShoppingCart}
        onClick={() => setDetail('EXPENSE')}
      />

      <div className="grid grid-cols-2 gap-3">
        <SummaryCard
          title="ডিপিএস মোট"
          value={summary.dps}
          accentClass="text-indigo-600 dark:text-indigo-400"
          iconBgClass="bg-indigo-50 dark:bg-indigo-950/60"
          Icon={PiggyBank}
          onClick={() => setDetail('DPS')}
        />
        <SummaryCard
          title="সম্পদ"
          value={summary.asset}
          accentClass="text-amber-700 dark:text-amber-400"
          iconBgClass="bg-amber-50 dark:bg-amber-950/60"
          Icon={Landmark}
          onClick={() => setDetail('ASSET')}
        />
      </div>

      {summary.other !== 0 && (
        <SummaryCard
          title="অন্যান্য"
          value={summary.other}
          accentClass="text-slate-600 dark:text-slate-300"
          iconBgClass="bg-slate-100 dark:bg-slate-800"
          Icon={MoreHorizontal}
          onClick={() => setDetail('OTHER')}
        />
      )}

      {detail && (
        <ModalShell onDismiss={() => setDetail(null)} maxWidthClass="max-w-sm">
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              মোট: {tk(detailRows.reduce((s, r) => s + r.value, 0))}
            </p>
            {detailBaki != null && (
              <p className="text-sm font-bold text-red-600 dark:text-red-400 tabular-nums mt-0.5">
                বাকি: {tk(detailBaki)}
              </p>
            )}
          </div>
          <hr className="my-2.5 border-slate-200 dark:border-slate-700" />
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {detailRows.map((row, idx) => {
              const clickable = Boolean(row.kind || row.payDebtId);
              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (row.kind) setHistoryPerson(row.name);
                    else if (row.payDebtId) setPayingId(row.payDebtId);
                  }}
                  className={`flex items-center justify-between py-2 gap-3 ${
                    clickable
                      ? 'cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800/60 px-1.5 -mx-1.5 rounded-lg'
                      : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm truncate ${
                        row.kind
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {row.name}
                    </p>
                    {row.sub && (
                      <p className="text-xs text-red-600 dark:text-red-400">{row.sub}</p>
                    )}
                  </div>
                  <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {tk(row.value)}
                  </span>
                </div>
              );
            })}
          </div>
        </ModalShell>
      )}

      {historyPerson && (
        <ModalShell onDismiss={() => setHistoryPerson(null)} maxWidthClass="max-w-sm">
          <div className="max-h-[70vh] overflow-y-auto">
            <DebtTable person={historyPerson} entries={personHistory(historyPerson)} />
          </div>
        </ModalShell>
      )}

      {payingId != null && <PayBakiDialog debtId={payingId} onDone={() => setPayingId(null)} />}
    </div>
  );
};
