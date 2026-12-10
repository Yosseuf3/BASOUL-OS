export type ReportAccount = {
  id: string;
  code: string;
  name_en: string;
  name_ar: string | null;
  type: "asset" | "liability" | "equity" | "revenue" | "expense" | string;
  account_class: string | null;
  is_active: boolean;
};

export type ReportEntry = {
  id: string;
  entry_no: number | null;
  entry_date: string;
  reference: string | null;
  description: string | null;
  source_type: string | null;
  source_id: string | null;
  status: string;
  currency: string;
};

export type ReportLine = {
  id: string;
  journal_entry_id: string;
  line_no: number;
  account_id: string;
  description: string | null;
  debit_base: number | string | null;
  credit_base: number | string | null;
};

export type LedgerActivity = {
  accounts: ReportAccount[];
  entries: ReportEntry[];
  lines: ReportLine[];
  accountMap: Map<string, ReportAccount>;
  entryMap: Map<string, ReportEntry>;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function resolveReportingPeriod(from?: string, to?: string) {
  const now = new Date();
  const defaultTo = isoDate(now);
  const defaultFrom = `${now.getUTCFullYear()}-01-01`;
  const safeFrom = from && DATE_RE.test(from) ? from : defaultFrom;
  const safeTo = to && DATE_RE.test(to) ? to : defaultTo;
  if (safeFrom <= safeTo) return { from: safeFrom, to: safeTo };
  return { from: safeTo, to: safeFrom };
}

export function amount(value: number | string | null | undefined) {
  return Number(value || 0);
}

export function localizedAccountName(account: ReportAccount, ar: boolean) {
  return ar ? account.name_ar || account.name_en || account.code : account.name_en || account.name_ar || account.code;
}

export async function loadLedgerActivity(
  supabase: any,
  organizationId: string,
  through: string,
): Promise<LedgerActivity> {
  const [{ data: accounts, error: accountsError }, { data: entries, error: entriesError }] = await Promise.all([
    supabase
      .from("accounts")
      .select("id,code,name_en,name_ar,type,account_class,is_active")
      .eq("organization_id", organizationId)
      .order("code"),
    supabase
      .from("journal_entries")
      .select("id,entry_no,entry_date,reference,description,source_type,source_id,status,currency")
      .eq("organization_id", organizationId)
      .in("status", ["posted", "reversed"])
      .lte("entry_date", through)
      .order("entry_date")
      .order("entry_no"),
  ]);

  if (accountsError) throw accountsError;
  if (entriesError) throw entriesError;

  const accountRows = (accounts || []) as ReportAccount[];
  const entryRows = (entries || []) as ReportEntry[];
  const entryIds = entryRows.map((entry) => entry.id);
  const lineRows: ReportLine[] = [];

  // Keep each `in(...)` predicate comfortably below URL/query limits for larger ledgers.
  for (let index = 0; index < entryIds.length; index += 200) {
    const chunk = entryIds.slice(index, index + 200);
    const { data, error } = await supabase
      .from("journal_lines")
      .select("id,journal_entry_id,line_no,account_id,description,debit_base,credit_base")
      .in("journal_entry_id", chunk)
      .order("journal_entry_id")
      .order("line_no");
    if (error) throw error;
    lineRows.push(...((data || []) as ReportLine[]));
  }

  return {
    accounts: accountRows,
    entries: entryRows,
    lines: lineRows,
    accountMap: new Map(accountRows.map((account) => [account.id, account])),
    entryMap: new Map(entryRows.map((entry) => [entry.id, entry])),
  };
}
