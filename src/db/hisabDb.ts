import {
  Account,
  ASSET_EXCLUDED_TYPES,
  Category,
  Debt,
  DebtKind,
  DEFAULT_EXPENSE_CATS,
  DEFAULT_INCOME_CATS,
  HistoryItem,
  Kind,
  MonthItem,
  Note,
  OTHER_ACCOUNT,
  RawAccount,
  RawDebt,
  RawTxn,
  SplitPair,
  Summary,
  Txn,
} from '../types';
import {
  debtLabel,
  debtNets,
  fmtDate,
  nowLocalIso,
  repayLabel,
  todayLocalDateStr,
  withDateKeepingTime,
} from '../utils/format';

const STORAGE_KEY = 'hisab_db_v1';

interface DbState {
  accounts: RawAccount[];
  txns: RawTxn[];
  debts: RawDebt[];
  categories: Category[];
  notes: Note[];
  seq: {
    accounts: number;
    txns: number;
    debts: number;
    categories: number;
    notes: number;
  };
}

export interface SheetData {
  name: string;
  columns: string[];
  rows: (string | number | null)[][];
}

function createSeedState(): DbState {
  const seedAccounts: [string, string, string][] = [
    ['ক্যাশ', 'cash', 'cash'],
    ['বিকাশ', 'mobile', 'phone'],
    ['নগদ', 'mobile', 'phone2'],
    ['AB Bank', 'bank', 'bank'],
    ['IFIC BANK', 'bank', 'bank2'],
    ['DPS ১', 'dps', 'savings'],
    ['DPS ২', 'dps', 'savings2'],
    ['জমি (ইনভেস্ট)', 'asset', 'land'],
    [OTHER_ACCOUNT, 'asset', ''],
  ];

  const accounts: RawAccount[] = seedAccounts.map(([name, type, icon], idx) => ({
    id: idx + 1,
    name,
    type,
    opening: 0,
    icon,
  }));

  const categories: Category[] = [
    ...DEFAULT_EXPENSE_CATS.map((name, idx) => ({ id: idx + 1, name, kind: 'expense' as const })),
    ...DEFAULT_INCOME_CATS.map((name, idx) => ({
      id: DEFAULT_EXPENSE_CATS.length + idx + 1,
      name,
      kind: 'income' as const,
    })),
  ];

  return {
    accounts,
    txns: [],
    debts: [],
    categories,
    notes: [],
    seq: {
      accounts: accounts.length,
      txns: 0,
      debts: 0,
      categories: categories.length,
      notes: 0,
    },
  };
}

function loadState(): DbState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as DbState;
    if (!parsed.accounts || !parsed.categories) {
      const seed = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    if (!parsed.notes) parsed.notes = [];
    if (!parsed.seq) {
      parsed.seq = {
        accounts: parsed.accounts.reduce((m, r) => Math.max(m, r.id), 0),
        txns: parsed.txns.reduce((m, r) => Math.max(m, r.id), 0),
        debts: parsed.debts.reduce((m, r) => Math.max(m, r.id), 0),
        categories: parsed.categories.reduce((m, r) => Math.max(m, r.id), 0),
        notes: parsed.notes.reduce((m, r) => Math.max(m, r.id), 0),
      };
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function saveState(state: DbState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renameDebtCategories(state: DbState): void {
  for (const t of state.txns) {
    if (t.category === 'ধার প্রদান') t.category = 'ধার দিছি';
    else if (t.category === 'লোন গ্রহণ') t.category = 'ধার নিছি';
  }
}

function otherAccountId(state: DbState): number {
  const existing = state.accounts.find((a) => a.name === OTHER_ACCOUNT);
  if (existing) return existing.id;
  const id = ++state.seq.accounts;
  state.accounts.push({ id, name: OTHER_ACCOUNT, type: 'asset', opening: 0, icon: '' });
  return id;
}

function genRef(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export class HisabDb {
  private state: DbState;

  constructor() {
    this.state = loadState();
  }

  private persist(): void {
    saveState(this.state);
  }

  // ---------- নোট ----------
  notes(): Note[] {
    return [...this.state.notes].sort((a, b) => b.id - a.id);
  }

  addNote(text: string): void {
    const id = ++this.state.seq.notes;
    this.state.notes.push({ id, text, date: nowLocalIso() });
    this.persist();
  }

  updateNote(id: number, text: string): void {
    const n = this.state.notes.find((x) => x.id === id);
    if (n) {
      n.text = text;
      this.persist();
    }
  }

  deleteNote(id: number): void {
    this.state.notes = this.state.notes.filter((x) => x.id !== id);
    this.persist();
  }

  // ---------- খাত ----------
  categories(): Category[] {
    return [...this.state.categories].sort((a, b) => a.id - b.id);
  }

  addCategory(name: string, kind: 'expense' | 'income'): void {
    const exists = this.state.categories.some((c) => c.name === name && c.kind === kind);
    if (!exists) {
      const id = ++this.state.seq.categories;
      this.state.categories.push({ id, name, kind });
      this.persist();
    }
  }

  renameCategory(id: number, newName: string): void {
    const cat = this.state.categories.find((c) => c.id === id);
    if (!cat) return;
    const oldName = cat.name;
    cat.name = newName;
    for (const t of this.state.txns) {
      if (t.category === oldName) t.category = newName;
    }
    for (const d of this.state.debts) {
      if (d.category === oldName) d.category = newName;
    }
    this.persist();
  }

  deleteCategory(id: number): void {
    this.state.categories = this.state.categories.filter((c) => c.id !== id);
    this.persist();
  }

  // ---------- অ্যাকাউন্ট ----------
  accounts(): Account[] {
    const sums = new Map<number, number>();
    for (const t of this.state.txns) {
      const delta = t.type === 'credit' ? t.amount : -t.amount;
      sums.set(t.account_id, (sums.get(t.account_id) ?? 0) + delta);
    }
    return [...this.state.accounts]
      .sort((a, b) => a.id - b.id)
      .map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance: a.opening + (sums.get(a.id) ?? 0),
        icon: a.icon,
      }));
  }

  addAccount(name: string, type: string, opening: number, icon: string): void {
    const id = ++this.state.seq.accounts;
    this.state.accounts.push({ id, name, type, opening, icon });
    this.persist();
  }

  updateAccount(id: number, name: string, icon: string): void {
    const a = this.state.accounts.find((x) => x.id === id);
    if (a) {
      a.name = name;
      a.icon = icon;
      this.persist();
    }
  }

  deleteAccount(id: number): boolean {
    const used = this.state.txns.some((t) => t.account_id === id);
    if (used) return false;
    this.state.accounts = this.state.accounts.filter((a) => a.id !== id);
    this.persist();
    return true;
  }

  // ---------- লেনদেন ----------
  private insertTxn(params: {
    type: 'credit' | 'debit';
    amount: number;
    accountId: number;
    category: string;
    note: string;
    debtId?: number | null;
    isPayment?: boolean;
    ref?: string | null;
    date?: string;
  }): void {
    const id = ++this.state.seq.txns;
    this.state.txns.push({
      id,
      type: params.type,
      amount: params.amount,
      account_id: params.accountId,
      category: params.category,
      note: params.note,
      date: params.date ?? nowLocalIso(),
      debt_id: params.debtId ?? null,
      is_payment: params.isPayment ? 1 : 0,
      ref: params.ref ?? null,
    });
  }

  addTxn(
    type: 'credit' | 'debit',
    amount: number,
    accountId: number,
    category: string,
    note: string,
  ): void {
    this.insertTxn({ type, amount, accountId, category, note });
    this.persist();
  }

  addTxns(
    type: 'credit' | 'debit',
    splits: SplitPair[],
    category: string,
    note: string,
    dateStr: string = todayLocalDateStr(),
  ): void {
    const at = nowLocalIso(dateStr);
    for (const s of splits) {
      this.insertTxn({
        type,
        amount: s.amount,
        accountId: s.accountId ?? otherAccountId(this.state),
        category,
        note,
        date: at,
      });
    }
    this.persist();
  }

  private clearedDebts(): Map<number, boolean> {
    const paidByDebt = new Map<number, number>();
    for (const t of this.state.txns) {
      if (t.debt_id != null && t.is_payment === 1) {
        paidByDebt.set(t.debt_id, (paidByDebt.get(t.debt_id) ?? 0) + t.amount);
      }
    }
    const rows = this.state.debts.map((d) => ({
      id: d.id,
      kind: d.kind,
      person: d.person,
      remaining: d.total - (paidByDebt.get(d.id) ?? 0),
    }));
    const nets = new Map<string, number>();
    for (const r of rows) {
      if (r.kind === Kind.LENT) nets.set(r.person, (nets.get(r.person) ?? 0) + r.remaining);
      else if (r.kind === Kind.LOAN) nets.set(r.person, (nets.get(r.person) ?? 0) - r.remaining);
    }
    const out = new Map<number, boolean>();
    for (const r of rows) {
      out.set(
        r.id,
        r.kind === Kind.SHOP
          ? r.remaining <= 0.0001
          : Math.abs(nets.get(r.person) ?? 0) <= 0.0001,
      );
    }
    return out;
  }

  accountTxns(accountId: number): Txn[] {
    const cleared = this.clearedDebts();
    return this.state.txns
      .filter((t) => t.account_id === accountId)
      .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.id - a.id))
      .map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        account: '',
        category: t.category,
        note: t.note,
        date: t.date,
        baki: false,
        cleared: t.debt_id != null && cleared.get(t.debt_id) === true,
      }));
  }

  txns(category: string | null): Txn[] {
    const accMap = new Map(this.state.accounts.map((a) => [a.id, a.name]));
    const cleared = this.clearedDebts();
    const list: Txn[] = this.state.txns
      .filter((t) => category === null || t.category === category)
      .map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        account: accMap.get(t.account_id) ?? '',
        category: t.category,
        note: t.note,
        date: t.date,
        baki: false,
        cleared: t.debt_id != null && cleared.get(t.debt_id) === true,
      }));

    const paidByDebt = new Map<number, number>();
    for (const t of this.state.txns) {
      if (t.debt_id != null && t.is_payment === 1) {
        paidByDebt.set(t.debt_id, (paidByDebt.get(t.debt_id) ?? 0) + t.amount);
      }
    }

    for (const d of this.state.debts) {
      if (d.is_expense === 1 && (category === null || d.category === category)) {
        const remaining = d.total - (paidByDebt.get(d.id) ?? 0);
        list.push({
          id: -d.id,
          type: 'debit',
          amount: d.total,
          account: '',
          category: d.category,
          note: d.note,
          date: d.date,
          baki: true,
          cleared: remaining <= 0.0001,
        });
      }
    }

    return list.sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.id - a.id));
  }

  usedCategories(): string[] {
    const set = new Set<string>();
    for (const t of this.state.txns) set.add(t.category);
    for (const d of this.state.debts) {
      if (d.is_expense === 1 && d.category) set.add(d.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  personHistory(person: string): HistoryItem[] {
    const out: HistoryItem[] = [];
    for (const d of this.state.debts) {
      if (d.person === person && (d.kind === Kind.LENT || d.kind === Kind.LOAN)) {
        const mainTxns = this.state.txns.filter((t) => t.debt_id === d.id && t.is_payment === 0);
        const accId = mainTxns.length === 1 ? mainTxns[0].account_id : null;
        out.push({
          date: d.date,
          label: debtLabel(d.kind),
          amount: d.total,
          payment: false,
          delta: d.kind === Kind.LENT ? d.total : -d.total,
          accountId: accId,
          comment: (d.note ?? '').trim(),
          ref: -d.id,
        });
      }
    }
    const debtMap = new Map(this.state.debts.map((d) => [d.id, d]));
    for (const t of this.state.txns) {
      if (t.is_payment === 1 && t.debt_id != null) {
        const d = debtMap.get(t.debt_id);
        if (d && d.person === person && (d.kind === Kind.LENT || d.kind === Kind.LOAN)) {
          out.push({
            date: t.date,
            label: repayLabel(d.kind),
            amount: t.amount,
            payment: true,
            delta: d.kind === Kind.LENT ? -t.amount : t.amount,
            accountId: t.account_id,
            comment: '',
            ref: t.id,
          });
        }
      }
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }

  updateTxn(id: number, amount: number, dateStr: string, accountId: number | null = null): void {
    if (id < 0) {
      const debtId = -id;
      const d = this.state.debts.find((x) => x.id === debtId);
      if (d) {
        d.total = amount;
        d.date = withDateKeepingTime(d.date, dateStr);
        this.persist();
      }
      return;
    }
    const row = this.state.txns.find((t) => t.id === id);
    if (!row) return;
    const newDate = withDateKeepingTime(row.date, dateStr);
    if (row.ref != null) {
      for (const t of this.state.txns) {
        if (t.ref === row.ref) {
          t.amount = amount;
          t.date = newDate;
        }
      }
    } else {
      row.amount = amount;
      row.date = newDate;
      if (accountId != null) row.account_id = accountId;
    }
    if (row.debt_id != null && row.is_payment === 0) {
      const total = this.state.txns
        .filter((t) => t.debt_id === row.debt_id && t.is_payment === 0)
        .reduce((s, t) => s + t.amount, 0);
      const d = this.state.debts.find((x) => x.id === row.debt_id);
      if (d) {
        d.total = total;
        d.date = newDate;
      }
    }
    this.persist();
  }

  deleteTxn(id: number): void {
    if (id < 0) {
      this.deleteDebt(-id);
      return;
    }
    const row = this.state.txns.find((t) => t.id === id);
    if (!row) return;
    const { ref, debt_id: debtId, is_payment: isPayment } = row;
    if (ref != null) {
      this.state.txns = this.state.txns.filter((t) => t.ref !== ref);
    } else {
      this.state.txns = this.state.txns.filter((t) => t.id !== id);
    }
    if (debtId != null && isPayment === 0) {
      const remainingMain = this.state.txns.filter(
        (t) => t.debt_id === debtId && t.is_payment === 0,
      );
      if (remainingMain.length === 0) {
        this.state.txns = this.state.txns.filter((t) => t.debt_id !== debtId);
        this.state.debts = this.state.debts.filter((d) => d.id !== debtId);
      } else {
        const d = this.state.debts.find((x) => x.id === debtId);
        if (d) d.total = remainingMain.reduce((s, t) => s + t.amount, 0);
      }
    }
    this.persist();
  }

  updateDebtEntry(
    debtId: number,
    amount: number,
    dateStr: string,
    accountId: number | null = null,
  ): void {
    const d = this.state.debts.find((x) => x.id === debtId);
    if (!d) return;
    const newDate = withDateKeepingTime(d.date, dateStr);
    const parts = this.state.txns.filter((t) => t.debt_id === debtId && t.is_payment === 0);
    const oldSum = parts.reduce((s, t) => s + t.amount, 0);
    for (const t of parts) {
      const share = oldSum > 0 ? (amount * t.amount) / oldSum : amount / parts.length;
      t.amount = share;
      t.date = newDate;
      if (accountId != null && parts.length === 1) t.account_id = accountId;
    }
    d.total = amount;
    d.date = newDate;
    this.persist();
  }

  transfer(fromId: number, toId: number, amount: number): void {
    const ref = genRef();
    const at = nowLocalIso();
    this.insertTxn({
      type: 'debit',
      amount,
      accountId: fromId,
      category: 'ট্রান্সফার',
      note: '',
      ref,
      date: at,
    });
    this.insertTxn({
      type: 'credit',
      amount,
      accountId: toId,
      category: 'ট্রান্সফার',
      note: '',
      ref,
      date: at,
    });
    this.persist();
  }

  monthItems(): MonthItem[] {
    const start = `${todayLocalDateStr().slice(0, 7)}-01T00:00:00`;
    const items: { sortDate: string; item: MonthItem }[] = [];

    for (const t of this.state.txns) {
      if (
        t.type === 'debit' &&
        t.debt_id == null &&
        t.category !== 'ট্রান্সফার' &&
        t.date >= start
      ) {
        items.push({
          sortDate: t.date,
          item: {
            title: `${t.category} • ${fmtDate(t.date)}`,
            amount: t.amount,
            remaining: 0,
            debtId: 0,
          },
        });
      }
    }

    const paidByDebt = new Map<number, number>();
    for (const t of this.state.txns) {
      if (t.debt_id != null && t.is_payment === 1) {
        paidByDebt.set(t.debt_id, (paidByDebt.get(t.debt_id) ?? 0) + t.amount);
      }
    }

    for (const d of this.state.debts) {
      if (d.is_expense === 1 && d.date >= start) {
        const rem = d.total - (paidByDebt.get(d.id) ?? 0);
        items.push({
          sortDate: d.date,
          item: {
            title: `${d.category} • ${fmtDate(d.date)}`,
            amount: d.total,
            remaining: rem,
            debtId: d.id,
          },
        });
      }
    }

    return items.sort((a, b) => b.sortDate.localeCompare(a.sortDate)).map((x) => x.item);
  }

  // ---------- দেনা-পাওনা ----------
  debts(kind: DebtKind): Debt[] {
    const paidByDebt = new Map<number, number>();
    for (const t of this.state.txns) {
      if (t.debt_id != null && t.is_payment === 1) {
        paidByDebt.set(t.debt_id, (paidByDebt.get(t.debt_id) ?? 0) + t.amount);
      }
    }
    return this.state.debts
      .filter((d) => d.kind === kind)
      .sort((a, b) => b.id - a.id)
      .map((d) => ({
        id: d.id,
        kind: d.kind,
        person: d.person,
        total: d.total,
        remaining: d.total - (paidByDebt.get(d.id) ?? 0),
        date: d.date,
      }));
  }

  addDebt(
    kind: DebtKind,
    person: string,
    note: string,
    splits: SplitPair[],
    dateStr: string = todayLocalDateStr(),
  ): void {
    const total = splits.reduce((s, p) => s + p.amount, 0);
    const at = nowLocalIso(dateStr);
    const debtId = ++this.state.seq.debts;
    this.state.debts.push({
      id: debtId,
      kind,
      person,
      total,
      note,
      date: at,
      is_expense: 0,
      category: '',
    });
    if (kind !== Kind.SHOP) {
      for (const s of splits) {
        if (s.accountId != null) {
          this.insertTxn({
            type: kind === Kind.LOAN ? 'credit' : 'debit',
            amount: s.amount,
            accountId: s.accountId,
            category: kind === Kind.LOAN ? 'ধার নিছি' : 'ধার দিছি',
            note: person,
            debtId,
            date: at,
          });
        }
      }
    }
    this.persist();
  }

  renameDebt(id: number, newName: string): void {
    const d = this.state.debts.find((x) => x.id === id);
    if (d) d.person = newName;
    for (const t of this.state.txns) {
      if (t.debt_id === id) t.note = newName;
    }
    this.persist();
  }

  deleteDebt(id: number): void {
    this.state.txns = this.state.txns.filter((t) => t.debt_id !== id);
    this.state.debts = this.state.debts.filter((d) => d.id !== id);
    this.persist();
  }

  addBakiExpense(
    amount: number,
    category: string,
    note: string,
    dateStr: string = todayLocalDateStr(),
  ): void {
    const id = ++this.state.seq.debts;
    this.state.debts.push({
      id,
      kind: Kind.SHOP,
      person: note.trim() ? note : category,
      total: amount,
      note,
      date: nowLocalIso(dateStr),
      is_expense: 1,
      category,
    });
    this.persist();
  }

  renameDebtPerson(kind: DebtKind, oldName: string, newName: string): void {
    if (oldName === newName) return;
    const ids = new Set<number>();
    for (const d of this.state.debts) {
      if (d.kind === kind && d.person === oldName) {
        d.person = newName;
        ids.add(d.id);
      }
    }
    for (const t of this.state.txns) {
      if (t.debt_id != null && ids.has(t.debt_id)) t.note = newName;
    }
    this.persist();
  }

  setDebtRemaining(id: number, newRemaining: number): void {
    const paid = this.state.txns
      .filter((t) => t.debt_id === id && t.is_payment === 1)
      .reduce((s, t) => s + t.amount, 0);
    const newTotal = paid + newRemaining;
    const d = this.state.debts.find((x) => x.id === id);
    if (d) d.total = newTotal;
    for (const t of this.state.txns) {
      if (t.debt_id === id && t.is_payment === 0) t.amount = newTotal;
    }
    this.persist();
  }

  pay(debt: Debt, amount: number, accountId: number): void {
    this.insertTxn({
      type: debt.kind === Kind.LENT ? 'credit' : 'debit',
      amount,
      accountId,
      category:
        debt.kind === Kind.LENT
          ? 'ধার ফেরত'
          : debt.kind === Kind.LOAN
            ? 'লোন পরিশোধ'
            : 'দোকান বাকি পরিশোধ',
      note: debt.person,
      debtId: debt.id,
      isPayment: true,
    });
    this.persist();
  }

  computeSummary(): {
    accounts: Account[];
    debts: Record<DebtKind, Debt[]>;
    monthExpenses: MonthItem[];
    summary: Summary;
  } {
    const accs = this.accounts();
    const debtMap: Record<DebtKind, Debt[]> = {
      [Kind.LOAN]: this.debts(Kind.LOAN),
      [Kind.LENT]: this.debts(Kind.LENT),
      [Kind.SHOP]: this.debts(Kind.SHOP),
    };
    const month = this.monthItems();
    const sumTypes = (...types: string[]) =>
      accs.filter((a) => types.includes(a.type)).reduce((s, a) => s + a.balance, 0);
    const nets = Array.from(debtNets(debtMap).values());
    const shopOwed = debtMap[Kind.SHOP].reduce((s, d) => s + d.remaining, 0);

    return {
      accounts: accs,
      debts: debtMap,
      monthExpenses: month,
      summary: {
        cash: sumTypes('cash', 'mobile', 'bank'),
        loan: nets.filter((n) => n < 0).reduce((s, n) => s + -n, 0),
        lent: nets.filter((n) => n > 0).reduce((s, n) => s + n, 0),
        shop: shopOwed,
        dps: sumTypes('dps'),
        asset: accs
          .filter(
            (a) =>
              !ASSET_EXCLUDED_TYPES.has(a.type) &&
              a.name !== OTHER_ACCOUNT &&
              a.type !== 'other',
          )
          .reduce((s, a) => s + a.balance, 0),
        other: accs
          .filter((a) => a.name === OTHER_ACCOUNT || a.type === 'other')
          .reduce((s, a) => s + a.balance, 0),
        monthExpense: month.reduce((s, m) => s + m.amount, 0),
        monthBaki: month.reduce((s, m) => s + m.remaining, 0),
      },
    };
  }

  // ---------- xlsx এক্সপোর্ট / ইম্পোর্ট ----------
  exportSheets(): SheetData[] {
    const accountsRows = [...this.state.accounts]
      .sort((a, b) => a.id - b.id)
      .map((a) => [a.id, a.name, a.type, a.opening, a.icon]);
    const txnsRows = [...this.state.txns]
      .sort((a, b) => a.id - b.id)
      .map((t) => [
        t.id,
        t.type,
        t.amount,
        t.account_id,
        t.category,
        t.note,
        t.date,
        t.debt_id,
        t.is_payment,
        t.ref,
      ]);
    const debtsRows = [...this.state.debts]
      .sort((a, b) => a.id - b.id)
      .map((d) => [d.id, d.kind, d.person, d.total, d.note, d.date, d.is_expense, d.category]);
    const catsRows = [...this.state.categories]
      .sort((a, b) => a.id - b.id)
      .map((c) => [c.id, c.name, c.kind]);
    const notesRows = [...this.state.notes]
      .sort((a, b) => a.id - b.id)
      .map((n) => [n.id, n.text, n.date]);

    return [
      {
        name: 'Accounts',
        columns: ['id', 'name', 'type', 'opening', 'icon'],
        rows: accountsRows,
      },
      {
        name: 'Transactions',
        columns: [
          'id',
          'type',
          'amount',
          'account_id',
          'category',
          'note',
          'date',
          'debt_id',
          'is_payment',
          'ref',
        ],
        rows: txnsRows,
      },
      {
        name: 'Debts',
        columns: ['id', 'kind', 'person', 'total', 'note', 'date', 'is_expense', 'category'],
        rows: debtsRows,
      },
      {
        name: 'Categories',
        columns: ['id', 'name', 'kind'],
        rows: catsRows,
      },
      {
        name: 'Notes',
        columns: ['id', 'text', 'date'],
        rows: notesRows,
      },
    ];
  }

  replaceAll(data: Record<string, Record<string, string>[]>): void {
    if (!data.Accounts || !data.Transactions || !data.Debts) {
      throw new Error('সঠিক ফাইল নয়');
    }

    const next: DbState = {
      accounts: data.Accounts ? [] : this.state.accounts,
      txns: data.Transactions ? [] : this.state.txns,
      debts: data.Debts ? [] : this.state.debts,
      categories: data.Categories ? [] : this.state.categories,
      notes: data.Notes ? [] : this.state.notes,
      seq: { ...this.state.seq },
    };

    const num = (v: string | undefined, fallback = 0) => {
      if (!v || !v.trim()) return fallback;
      const n = Number(v.trim());
      return Number.isFinite(n) ? n : fallback;
    };
    const str = (v: string | undefined) => (v ?? '').trim();

    let accSeq = 0;
    for (const r of data.Accounts ?? []) {
      const id = r.id && r.id.trim() ? Math.trunc(num(r.id)) : ++accSeq;
      accSeq = Math.max(accSeq, id);
      next.accounts.push({
        id,
        name: str(r.name),
        type: str(r.type),
        opening: num(r.opening, 0),
        icon: str(r.icon),
      });
    }

    let txnSeq = 0;
    for (const r of data.Transactions ?? []) {
      const id = r.id && r.id.trim() ? Math.trunc(num(r.id)) : ++txnSeq;
      txnSeq = Math.max(txnSeq, id);
      next.txns.push({
        id,
        type: str(r.type) === 'credit' ? 'credit' : 'debit',
        amount: num(r.amount, 0),
        account_id: Math.trunc(num(r.account_id, 0)),
        category: str(r.category),
        note: str(r.note),
        date: str(r.date),
        debt_id: r.debt_id && r.debt_id.trim() ? Math.trunc(num(r.debt_id)) : null,
        is_payment: Math.trunc(num(r.is_payment, 0)),
        ref: r.ref && r.ref.trim() ? str(r.ref) : null,
      });
    }

    let debtSeq = 0;
    for (const r of data.Debts ?? []) {
      const id = r.id && r.id.trim() ? Math.trunc(num(r.id)) : ++debtSeq;
      debtSeq = Math.max(debtSeq, id);
      const rawKind = str(r.kind);
      const kind: DebtKind =
        rawKind === Kind.LENT ? Kind.LENT : rawKind === Kind.LOAN ? Kind.LOAN : Kind.SHOP;
      next.debts.push({
        id,
        kind,
        person: str(r.person),
        total: num(r.total, 0),
        note: str(r.note),
        date: str(r.date),
        is_expense: Math.trunc(num(r.is_expense, 0)),
        category: str(r.category),
      });
    }

    if (data.Categories) {
      let catSeq = 0;
      for (const r of data.Categories) {
        const id = r.id && r.id.trim() ? Math.trunc(num(r.id)) : ++catSeq;
        catSeq = Math.max(catSeq, id);
        next.categories.push({
          id,
          name: str(r.name),
          kind: str(r.kind) === 'income' ? 'income' : 'expense',
        });
      }
    }

    if (data.Notes) {
      let noteSeq = 0;
      for (const r of data.Notes) {
        const id = r.id && r.id.trim() ? Math.trunc(num(r.id)) : ++noteSeq;
        noteSeq = Math.max(noteSeq, id);
        next.notes.push({
          id,
          text: str(r.text),
          date: str(r.date),
        });
      }
    }

    renameDebtCategories(next);
    next.seq = {
      accounts: next.accounts.reduce((m, r) => Math.max(m, r.id), 0),
      txns: next.txns.reduce((m, r) => Math.max(m, r.id), 0),
      debts: next.debts.reduce((m, r) => Math.max(m, r.id), 0),
      categories: next.categories.reduce((m, r) => Math.max(m, r.id), 0),
      notes: next.notes.reduce((m, r) => Math.max(m, r.id), 0),
    };

    this.state = next;
    this.persist();
  }
}
