import { supabase } from "@/lib/supabase";

export type TrialBalanceRow = {
  id: string;
  code: string;
  name: string;
  opening: number;
  periodDebit: number;
  periodCredit: number;
  closing: number;
};

export type AgingBucket = "current" | "1_30" | "31_60" | "61_90" | "90_plus";

export type AgingSummary = Record<AgingBucket, number> & { total: number };

export type IncomeStatementSummary = {
  revenue: number;
  expenses: number;
  netResult: number;
  margin: number | null;
};

export type CashFlowSummary = {
  openingCash: number;
  operating: number;
  investing: number;
  financing: number;
  unclassified: number;
  netMovement: number;
  closingCash: number;
};

export type InventorySummary = {
  itemCount: number;
  netQuantity: number;
  totalValue: number;
};

export type FinancialReportsSnapshot = {
  currency: string;
  from: string;
  to: string;
  trialBalance: {
    rows: TrialBalanceRow[];
    openingDebit: number;
    openingCredit: number;
    periodDebit: number;
    periodCredit: number;
    closingDebit: number;
    closingCredit: number;
    difference: number;
    balanced: boolean;
  };
  incomeStatement: IncomeStatementSummary;
  receivablesAging: AgingSummary;
  payablesAging: AgingSummary;
  cashFlow: CashFlowSummary;
  inventory: InventorySummary;
};

type AccountRow = {
  id: string;
  code: string;
  name_en: string;
  name_ar: string | null;
  type: string;
  account_class: string | null;
};

type EntryRow = {
  id: string;
  entry_date: string;
};

type LineRow = {
  journal_entry_id: string;
  account_id: string;
  debit_base: number | string | null;
  credit_base: number | string | null;
};

function amount(value: number | string | null | undefined) {
  return Number(value || 0);
}

function defaultPeriod() {
  const now = new Date();
  return { from: `${now.getUTCFullYear()}-01-01`, to: now.toISOString().slice(0, 10) };
}

function emptyAging(): AgingSummary {
  return { current: 0, "1_30": 0, "31_60": 0, "61_90": 0, "90_plus": 0, total: 0 };
}

function agingBucket(dueDate: string | null | undefined): AgingBucket {
  if (!dueDate) return "current";
  const days = Math.floor((Date.now() - new Date(`${dueDate}T00:00:00`).getTime()) / 86_400_000);
  if (days <= 0) return "current";
  if (days <= 30) return "1_30";
  if (days <= 60) return "31_60";
  if (days <= 90) return "61_90";
  return "90_plus";
}

export async function loadFinancialReports(organizationId: string): Promise<FinancialReportsSnapshot> {
  const { from, to } = defaultPeriod();
  const [orgResult, accountsResult, entriesResult, arResult, apResult, salesResult, purchasesResult, inventoryResult] = await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id", organizationId).single(),
    supabase.from("accounts").select("id,code,name_en,name_ar,type,account_class").eq("organization_id", organizationId).order("code"),
    supabase.from("journal_entries").select("id,entry_date").eq("organization_id", organizationId).in("status", ["posted", "reversed"]).lte("entry_date", to).order("entry_date"),
    supabase.from("sales_invoice_balance_v").select("invoice_id,outstanding_amount").eq("organization_id", organizationId).gt("outstanding_amount", 0),
    supabase.from("purchase_invoice_balance_v").select("invoice_id,outstanding_amount").eq("organization_id", organizationId).gt("outstanding_amount", 0),
    supabase.from("sales_invoices").select("id,due_date").eq("organization_id", organizationId),
    supabase.from("purchase_invoices").select("id,due_date").eq("organization_id", organizationId),
    supabase.from("inventory_movements").select("item_id,quantity,unit_cost").eq("organization_id", organizationId),
  ]);

  const firstError = [orgResult.error, accountsResult.error, entriesResult.error, arResult.error, apResult.error, salesResult.error, purchasesResult.error, inventoryResult.error].find(Boolean);
  if (firstError) throw firstError;

  const accounts = (accountsResult.data ?? []) as AccountRow[];
  const entries = (entriesResult.data ?? []) as EntryRow[];
  const entryMap = new Map(entries.map((entry) => [entry.id, entry]));
  const entryIds = entries.map((entry) => entry.id);
  const lines: LineRow[] = [];

  for (let index = 0; index < entryIds.length; index += 200) {
    const chunk = entryIds.slice(index, index + 200);
    const { data, error } = await supabase
      .from("journal_lines")
      .select("journal_entry_id,account_id,debit_base,credit_base")
      .in("journal_entry_id", chunk);
    if (error) throw error;
    lines.push(...((data ?? []) as LineRow[]));
  }

  const accum = new Map<string, { opening: number; periodDebit: number; periodCredit: number }>();
  const periodTotals = new Map<string, { debit: number; credit: number }>();

  for (const line of lines) {
    const entry = entryMap.get(line.journal_entry_id);
    if (!entry) continue;
    const debit = amount(line.debit_base);
    const credit = amount(line.credit_base);
    const current = accum.get(line.account_id) ?? { opening: 0, periodDebit: 0, periodCredit: 0 };
    if (entry.entry_date < from) current.opening += debit - credit;
    else if (entry.entry_date <= to) {
      current.periodDebit += debit;
      current.periodCredit += credit;
      const period = periodTotals.get(line.account_id) ?? { debit: 0, credit: 0 };
      period.debit += debit;
      period.credit += credit;
      periodTotals.set(line.account_id, period);
    }
    accum.set(line.account_id, current);
  }

  const trialRows = accounts
    .map((account) => {
      const values = accum.get(account.id) ?? { opening: 0, periodDebit: 0, periodCredit: 0 };
      const closing = values.opening + values.periodDebit - values.periodCredit;
      return {
        id: account.id,
        code: account.code,
        name: account.name_ar || account.name_en || account.code,
        opening: values.opening,
        periodDebit: values.periodDebit,
        periodCredit: values.periodCredit,
        closing,
      } satisfies TrialBalanceRow;
    })
    .filter((row) => Math.abs(row.opening) > 0.0005 || Math.abs(row.periodDebit) > 0.0005 || Math.abs(row.periodCredit) > 0.0005);

  const openingDebit = trialRows.reduce((sum, row) => sum + Math.max(row.opening, 0), 0);
  const openingCredit = trialRows.reduce((sum, row) => sum + Math.max(-row.opening, 0), 0);
  const periodDebit = trialRows.reduce((sum, row) => sum + row.periodDebit, 0);
  const periodCredit = trialRows.reduce((sum, row) => sum + row.periodCredit, 0);
  const closingDebit = trialRows.reduce((sum, row) => sum + Math.max(row.closing, 0), 0);
  const closingCredit = trialRows.reduce((sum, row) => sum + Math.max(-row.closing, 0), 0);
  const difference = closingDebit - closingCredit;

  let revenue = 0;
  let expenses = 0;
  for (const account of accounts) {
    const values = periodTotals.get(account.id) ?? { debit: 0, credit: 0 };
    if (account.type === "revenue") revenue += values.credit - values.debit;
    if (account.type === "expense") expenses += values.debit - values.credit;
  }
  const netResult = revenue - expenses;

  const salesDue = new Map((salesResult.data ?? []).map((row: any) => [String(row.id), row.due_date ? String(row.due_date) : null]));
  const purchaseDue = new Map((purchasesResult.data ?? []).map((row: any) => [String(row.id), row.due_date ? String(row.due_date) : null]));
  const receivablesAging = emptyAging();
  const payablesAging = emptyAging();

  for (const row of arResult.data ?? []) {
    const value = amount((row as any).outstanding_amount);
    const bucket = agingBucket(salesDue.get(String((row as any).invoice_id)));
    receivablesAging[bucket] += value;
    receivablesAging.total += value;
  }
  for (const row of apResult.data ?? []) {
    const value = amount((row as any).outstanding_amount);
    const bucket = agingBucket(purchaseDue.get(String((row as any).invoice_id)));
    payablesAging[bucket] += value;
    payablesAging.total += value;
  }

  const inventoryByItem = new Map<string, { qty: number; value: number }>();
  for (const row of inventoryResult.data ?? []) {
    const itemId = String((row as any).item_id);
    const current = inventoryByItem.get(itemId) ?? { qty: 0, value: 0 };
    const qty = amount((row as any).quantity);
    current.qty += qty;
    current.value += qty * amount((row as any).unit_cost);
    inventoryByItem.set(itemId, current);
  }
  const inventoryRows = [...inventoryByItem.values()].filter((row) => Math.abs(row.qty) > 0.000001);

  const cashAccountIds = new Set(accounts.filter((account) => ["cash", "banks"].includes(String(account.account_class || ""))).map((account) => account.id));
  const financingClasses = new Set(["capital", "partner_current", "reserves", "other_equity", "borrowings", "loans", "financing", "long_term_liabilities"]);
  let openingCash = 0;
  const linesByEntry = new Map<string, LineRow[]>();

  for (const line of lines) {
    const entry = entryMap.get(line.journal_entry_id);
    if (!entry) continue;
    if (entry.entry_date < from && cashAccountIds.has(line.account_id)) openingCash += amount(line.debit_base) - amount(line.credit_base);
    if (entry.entry_date >= from && entry.entry_date <= to) linesByEntry.set(line.journal_entry_id, [...(linesByEntry.get(line.journal_entry_id) ?? []), line]);
  }

  const cashTotals = { operating: 0, investing: 0, financing: 0, unclassified: 0 };
  const accountMap = new Map(accounts.map((account) => [account.id, account]));
  for (const entryLines of linesByEntry.values()) {
    const cashLines = entryLines.filter((line) => cashAccountIds.has(line.account_id));
    if (!cashLines.length) continue;
    const cashDelta = cashLines.reduce((sum, line) => sum + amount(line.debit_base) - amount(line.credit_base), 0);
    if (Math.abs(cashDelta) < 0.0005) continue;
    const counterpart = entryLines.filter((line) => !cashAccountIds.has(line.account_id));
    const categories = new Set(counterpart.map((line) => {
      const account = accountMap.get(line.account_id);
      if (!account) return "unclassified";
      if (account.account_class === "fixed_assets") return "investing";
      if (account.type === "equity" || financingClasses.has(String(account.account_class || ""))) return "financing";
      return "operating";
    }));
    const category = categories.size === 1 ? [...categories][0] : "unclassified";
    cashTotals[category as keyof typeof cashTotals] += cashDelta;
  }
  const netMovement = cashTotals.operating + cashTotals.investing + cashTotals.financing + cashTotals.unclassified;

  return {
    currency: String(orgResult.data?.base_currency ?? "SAR"),
    from,
    to,
    trialBalance: {
      rows: trialRows,
      openingDebit,
      openingCredit,
      periodDebit,
      periodCredit,
      closingDebit,
      closingCredit,
      difference,
      balanced: Math.abs(difference) < 0.005,
    },
    incomeStatement: {
      revenue,
      expenses,
      netResult,
      margin: revenue === 0 ? null : (netResult / revenue) * 100,
    },
    receivablesAging,
    payablesAging,
    cashFlow: {
      openingCash,
      ...cashTotals,
      netMovement,
      closingCash: openingCash + netMovement,
    },
    inventory: {
      itemCount: inventoryRows.length,
      netQuantity: inventoryRows.reduce((sum, row) => sum + row.qty, 0),
      totalValue: inventoryRows.reduce((sum, row) => sum + row.value, 0),
    },
  };
}
