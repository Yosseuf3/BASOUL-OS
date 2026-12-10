import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import {
  amount,
  loadLedgerActivity,
  localizedAccountName,
  resolveReportingPeriod,
  type ReportAccount,
} from "@/lib/financial-reporting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { account?: string; from?: string; to?: string };
type AccountSummary = { account: ReportAccount; opening: number; debit: number; credit: number; closing: number };

const CASH_CLASSES = new Set(["cash", "banks"]);

export default async function CashLedgerPage({ searchParams }: { searchParams: Promise<Params> }) {
  const locale = await getLocale();
  const ar = locale === "ar";
  const params = await searchParams;
  const { from, to } = resolveReportingPeriod(params.from, params.to);
  const { supabase, user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership) redirect("/onboarding");

  const organizationId = membership.organization_id;
  const [{ data: org }, activity] = await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id", organizationId).single(),
    loadLedgerActivity(supabase, organizationId, to),
  ]);
  const currency = org?.base_currency || "SAR";
  const money = (value: number) => formatMoney(value, currency, locale);
  const cashAccounts = activity.accounts.filter((account) => CASH_CLASSES.has(String(account.account_class || "")));
  const selectedAccountId = params.account && cashAccounts.some((account) => account.id === params.account) ? params.account : cashAccounts[0]?.id || null;

  const summaries: AccountSummary[] = cashAccounts.map((account) => {
    let opening = 0;
    let debit = 0;
    let credit = 0;
    for (const line of activity.lines) {
      if (line.account_id !== account.id) continue;
      const entry = activity.entryMap.get(line.journal_entry_id);
      if (!entry) continue;
      if (entry.entry_date < from) opening += amount(line.debit_base) - amount(line.credit_base);
      else if (entry.entry_date <= to) {
        debit += amount(line.debit_base);
        credit += amount(line.credit_base);
      }
    }
    return { account, opening, debit, credit, closing: opening + debit - credit };
  });

  const selectedSummary = summaries.find((summary) => summary.account.id === selectedAccountId) || null;
  let running = selectedSummary?.opening || 0;
  const movements = activity.lines
    .filter((line) => line.account_id === selectedAccountId)
    .map((line) => ({ line, entry: activity.entryMap.get(line.journal_entry_id) }))
    .filter((row) => row.entry && row.entry.entry_date >= from && row.entry.entry_date <= to)
    .sort((a, b) => {
      const aEntry = a.entry!;
      const bEntry = b.entry!;
      return aEntry.entry_date.localeCompare(bEntry.entry_date) || Number(aEntry.entry_no || 0) - Number(bEntry.entry_no || 0) || a.line.line_no - b.line.line_no;
    })
    .map((row) => {
      const debit = amount(row.line.debit_base);
      const credit = amount(row.line.credit_base);
      running += debit - credit;
      return { ...row, debit, credit, running };
    });

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · CASH & BANK LEDGERS</span>
        <h1 style={{ margin: 0 }}>{ar ? "دفاتر البنوك والصناديق" : "Bank & cash ledgers"}</h1>
        <div className="muted">{ar ? "رصيد افتتاحي وحركة ورصيد ختامي لكل حساب نقدي، مع الانتقال إلى القيد الأصلي." : "Opening balance, movement and closing balance for every cash account, with journal drill-down."}</div>
      </div>
      <Link className="tableAction" href={`/reports/cash-flow?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`}>{ar ? "قائمة التدفقات النقدية" : "Cash flow statement"}</Link>
    </div>

    <section className="panel" style={{ marginTop: 18 }}>
      <form method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label>{ar ? "الحساب" : "Account"}<select name="account" defaultValue={selectedAccountId || ""}><option value="">{ar ? "اختر حسابًا" : "Select account"}</option>{cashAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {localizedAccountName(account, ar)}</option>)}</select></label>
        <label>{ar ? "من" : "From"}<input type="date" name="from" defaultValue={from} /></label>
        <label>{ar ? "إلى" : "To"}<input type="date" name="to" defaultValue={to} /></label>
        <button className="tableAction" type="submit">{ar ? "تطبيق" : "Apply"}</button>
      </form>
    </section>

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <div className="topline compact"><div><h2 style={{ margin: 0 }}>{ar ? "ملخص الحسابات النقدية" : "Cash account summary"}</h2><div className="muted">{cashAccounts.length} {ar ? "حساب" : "accounts"}</div></div></div>
      <table className="table"><thead><tr><th>{ar ? "الحساب" : "Account"}</th><th>{ar ? "الافتتاحي" : "Opening"}</th><th>{ar ? "المقبوضات" : "Debits"}</th><th>{ar ? "المدفوعات" : "Credits"}</th><th>{ar ? "الختامي" : "Closing"}</th></tr></thead><tbody>
        {summaries.map((summary) => {
          const href = `/reports/cash-ledger?account=${encodeURIComponent(summary.account.id)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
          return <tr key={summary.account.id}><td><Link href={href}><strong>{summary.account.code} · {localizedAccountName(summary.account, ar)}</strong></Link></td><td>{money(summary.opening)}</td><td>{money(summary.debit)}</td><td>{money(summary.credit)}</td><td><strong>{money(summary.closing)}</strong></td></tr>;
        })}
      </tbody></table>
      {!summaries.length && <div className="muted" style={{ padding: 18 }}>{ar ? "لا توجد حسابات مصنفة كبنوك أو صناديق." : "No accounts are classified as bank or cash accounts."}</div>}
    </section>

    {selectedSummary && <>
      <section className="grid" style={{ marginTop: 18 }}>
        <div className="metric"><span className="muted">{ar ? "الحساب" : "Account"}</span><strong>{selectedSummary.account.code}</strong><span>{localizedAccountName(selectedSummary.account, ar)}</span></div>
        <div className="metric"><span className="muted">{ar ? "الرصيد الافتتاحي" : "Opening balance"}</span><strong>{money(selectedSummary.opening)}</strong></div>
        <div className="metric"><span className="muted">{ar ? "صافي الحركة" : "Net movement"}</span><strong>{money(selectedSummary.debit - selectedSummary.credit)}</strong></div>
        <div className="metric"><span className="muted">{ar ? "الرصيد الختامي" : "Closing balance"}</span><strong>{money(selectedSummary.closing)}</strong></div>
      </section>

      <section className="panel tableWrap" style={{ marginTop: 18 }}>
        <div className="topline compact"><h2 style={{ margin: 0 }}>{ar ? "حركات الحساب" : "Account movements"}</h2><span className="badge">{from} → {to}</span></div>
        <table className="table"><thead><tr><th>{ar ? "التاريخ" : "Date"}</th><th>{ar ? "القيد" : "Entry"}</th><th>{ar ? "المرجع" : "Reference"}</th><th>{ar ? "الوصف" : "Description"}</th><th>{ar ? "مدين" : "Debit"}</th><th>{ar ? "دائن" : "Credit"}</th><th>{ar ? "الرصيد" : "Balance"}</th></tr></thead><tbody>
          {movements.map((row) => <tr key={row.line.id}><td>{formatDate(row.entry!.entry_date, locale)}</td><td><Link href={`/reports/ledger/${encodeURIComponent(row.entry!.id)}`}><strong>{row.entry!.entry_no || "—"}</strong></Link></td><td>{row.entry!.reference || row.entry!.source_type || "—"}</td><td>{row.line.description || row.entry!.description || "—"}</td><td>{money(row.debit)}</td><td>{money(row.credit)}</td><td><strong>{money(row.running)}</strong></td></tr>)}
        </tbody></table>
        {!movements.length && <div className="muted" style={{ padding: 18 }}>{ar ? "لا توجد حركات على الحساب خلال الفترة." : "No movements on this account in the selected period."}</div>}
      </section>
    </>}
  </AppShell>;
}
