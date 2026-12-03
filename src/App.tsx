import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  FileText,
  LayoutDashboard,
  Receipt,
  Wallet,
} from 'lucide-react';
import { AccountsScreen } from './components/AccountsScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { DebtsScreen } from './components/DebtsScreen';
import { LockScreen } from './components/LockScreen';
import { NotesScreen } from './components/NotesScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { HisabProvider, useHisab } from './context/HisabContext';

type TabId = 'dashboard' | 'debts' | 'logbook' | 'notes' | 'accounts';

const TABS: {
  id: TabId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', Icon: LayoutDashboard },
  { id: 'debts', label: 'ধার', Icon: ArrowUpDown },
  { id: 'logbook', label: 'লগবুক', Icon: Receipt },
  { id: 'notes', label: 'নোট', Icon: FileText },
  { id: 'accounts', label: 'অ্যাকাউন্ট', Icon: Wallet },
];

const LOCK_DELAY_MS = 30_000;

const HisabShell: React.FC = () => {
  const { hasPin, biometric } = useHisab();
  const [locked, setLocked] = useState(() => hasPin);
  const [tab, setTab] = useState<TabId>('dashboard');
  const hiddenAtRef = useRef<number>(0);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
      } else if (
        document.visibilityState === 'visible' &&
        hiddenAtRef.current > 0 &&
        hasPin &&
        Date.now() - hiddenAtRef.current > LOCK_DELAY_MS
      ) {
        setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [hasPin]);

  if (locked && hasPin) {
    return <LockScreen biometricEnabled={biometric} onUnlock={() => setLocked(false)} />;
  }

  return (
    <div className="min-h-screen ui-3d-canvas flex flex-col">
      <main className="flex-1 w-full max-w-3xl mx-auto">
        {tab === 'dashboard' && <DashboardScreen isCurrent />}
        {tab === 'debts' && <DebtsScreen />}
        {tab === 'logbook' && <TransactionsScreen />}
        {tab === 'notes' && <NotesScreen />}
        {tab === 'accounts' && <AccountsScreen />}
      </main>

      {/* নিচের ৫টি ট্যাবের ৩ডি নেভিগেশন ডক */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 dock-3d border-t border-slate-200/80 dark:border-slate-700/80">
        <div className="max-w-3xl mx-auto grid grid-cols-5 h-[56px]">
          {TABS.map(({ id, label, Icon }) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95"
              >
                <div
                  className={`w-10 h-7 rounded-xl flex items-center justify-center transition-all ${
                    selected
                      ? 'bg-emerald-100 dark:bg-emerald-900/70 icon-well-3d text-emerald-700 dark:text-emerald-300 -translate-y-0.5'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" />
                </div>
                <span
                  className={`text-[10px] leading-none whitespace-nowrap ${
                    selected
                      ? 'font-bold text-emerald-700 dark:text-emerald-300'
                      : 'font-medium text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export const App: React.FC = () => (
  <HisabProvider>
    <HisabShell />
  </HisabProvider>
);

export default App;
