import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import {
  amount,
  loadLedgerActivity,
  resolveReportingPeriod,
  type ReportAccount,
  type ReportEntry,
  type ReportLine,
} from "@/lib/financial-reporting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { from?: string; to?: string };
type CashCategory = "operating" | "investing" | "financing" | "unclassified";
type FlowRow = { entry: ReportEntry; amount: number; category: CashCategory; counterpart: string };

const CASH_CLASSES = new Set(["cash", "banks"]);
const FINANCING_CLASSES = new Set(["capital", "partner_current", "reserves", "other_equity", "borrowings", "loans", "financing", "long_term_liabilities"]);

function categoryForAccount(account: ReportAccount | undefined): CashCategory {
  if (!account) return "unclassified";
  if (account.account_class === "fixed_assets") return "investing";
  if (account.type === "equity" || FINANCING_CLASSES.has(String(account.account_class || ""))) return "financing";
  return "operating";
}

function categoryLabel(category: CashCategory, ar: boolean) {
  const labels: Record<CashCategory, [string, string]> = {
    operating: ["الأنشطة التشغيلية", "Operating activities"],
    investing: ["الأنشطة الاستثمارية", "Investing activities"],
    financing: ["الأنشطة التمويلية", "Financing activities"],
    unclassified: ["حركات تحتاج تصنيفًا", "Movements requiring classification"],
  };
  return labels[category][ar ? 0 : 1];
}

export default async function CashFlowPage({ searchParams }: { searchParams: Promise<Params> }) {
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
  const cashAccountIds = new Set(activity.accounts.filter((account) => CASH_CLASSES.has(String(account.account_class || ""))).map((account) => account.id));

  let openingCash = 0;
  const linesByEntry = new Map<string, ReportLine[]>();
  for (const line of activity.lines) {
    const entry = activity.entryMap.get(line.journal_entry_id);
    if (!entry) continue;
    if (entry.entry_date < from && cashAccountIds.has(line.account_id)) openingCash += amount(line.debit_base) - amount(line.credit_base);
    if (entry.entry_date >= from && entry.entry_date <= to) linesByEntry.set(line.journal_entry_id, [...(linesByEntry.get(line.journal_entry_id) || []), line]);
  }

  const flowRows: FlowRow[] = [];
  for (const [entryId, lines] of linesByEntry.entries()) {
    const entry = activity.entryMap.get(entryId);
    if (!entry) continue;
    const cashLines = lines.filter((line) => cashAccountIds.has(line.account_id));
    if (!cashLines.length) continue;
    const cashDelta = cashLines.reduce((sum, line) => sum + amount(line.debit_base) - amount(line.credit_base), 0);
    // Pure transfers between bank/cash accounts have zero external cash-flow effect.
    if (Math.abs(cashDelta) < 0.0005) continue;

    const counterpartLines = lines.filter((line) => !cashAccountIds.has(line.account_id) && Math.abs(amount(line.debit_base) - amount(line.credit_base)) > 0.0005);
    const categories = new Set(counterpartLines.map((line) => categoryForAccount(activity.accountMap.get(line.account_id))));
    const category: CashCategory = categories.size === 1 ? [...categories][0] : "unclassified";
    const counterpartNames = counterpartLines
      .map((line) => activity.accountMap.get(line.account_id))
      .filter((account): account is ReportAccount => Boolean(account))
      .map((account) => ar ? account.name_ar || account.name_en : account.name_en || account.name_ar || account.code);
    const counterpart = [...new Set(counterpartNames)].join("، ") || (ar ? "غير محدد" : "Not specified");
    flowRows.push({ entry, amount: cashDelta, category, counterpart });
  }

  const totals = new Map<CashCategory, number>([["operating", 0], ["investing", 0], ["financing", 0], ["unclassified", 0]]);
  for (const row of flowRows) totals.set(row.category, (totals.get(row.category) || 0) + row.amount);
  const netMovement = flowRows.reduce((sum, row) => sum + row.amount, 0);
  const closingCash = openingCash + netMovement;
  const categories: CashCategory[] = ["operating", "investing", "financing", "unclassified"];

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · CASH FLOW</span>
        <h1 style={{ margin: 0 }}>{ar ? "قائمة التدفقات النقدية" : "Cash flow statement"}</h1>
        <div className="muted">{ar ? "تحليل حركة البنوك والصناديق من القيود المرحلة، مع استبعاد التحويلات الداخلية بين حسابات النقدية." : "Posted bank and cash movements, excluding internal transfers between cash accounts."}</div>
      </div>
      <span className="badge">{from} → {to}</span>
    </div>

    <section className="panel" style={{ marginTop: 18 }}>
      <form method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label>{ar ? "من" : "From"}<input type="date" name="from" defaultValue={from} /></label>
        <label>{ar ? "إلى" : "To"}<input type="date" name="to" defaultValue={to} /></label>
        <button className="tableAction" type="submit">{ar ? "تطبيق الفترة" : "Apply period"}</button>
        <Link className="tableAction" href="/reports/cash-ledger">{ar ? "دفاتر البنوك والصناديق" : "Bank & cash ledgers"}</Link>
      </form>
    </section>

    <section className="grid" style={{ marginTop: 18 }}>
      <div className="metric"><span className="muted">{ar ? "رصيد النقدية أول الفترة" : "Opening cash"}</span><strong>{money(openingCash)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "صافي التغير في النقدية" : "Net cash movement"}</span><strong>{money(netMovement)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "رصيد النقدية آخر الفترة" : "Closing cash"}</span><strong>{money(closingCash)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "حركات تحتاج تصنيفًا" : "Needs classification"}</span><strong>{money(totals.get("unclassified") || 0)}</strong></div>
    </section>

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <table className="table"><thead><tr><th>{ar ? "النشاط" : "Activity"}</th><th>{ar ? "صافي التدفق" : "Net cash flow"}</th></tr></thead><tbody>
        {categories.map((category) => <tr key={category}><td><strong>{categoryLabel(category, ar)}</strong></td><td><strong>{money(totals.get(category) || 0)}</strong></td></tr>)}
        <tr><td><strong>{ar ? "صافي التغير في النقدية" : "Net change in cash"}</strong></td><td><strong>{money(netMovement)}</strong></td></tr>
        <tr><td>{ar ? "النقدية أول الفترة" : "Cash at beginning of period"}</td><td>{money(openingCash)}</td></tr>
        <tr><td><strong>{ar ? "النقدية آخر الفترة" : "Cash at end of period"}</strong></td><td><strong>{money(closingCash)}</strong></td></tr>
      </tbody></table>
    </section>

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <div className="topline compact"><div><h2 style={{ margin: 0 }}>{ar ? "تفاصيل التدفقات" : "Cash-flow detail"}</h2><div className="muted">{ar ? "التصنيف يعتمد على نوع الحساب المقابل؛ القيود ذات أكثر من نشاط تظهر منفصلة للمراجعة بدل فرض تصنيف غير دقيق." : "Classification follows counterpart account classes; mixed-activity entries are surfaced for review instead of being forced into an inaccurate class."}</div></div></div>
      <table className="table"><thead><tr><th>{ar ? "التاريخ" : "Date"}</th><th>{ar ? "القيد" : "Entry"}</th><th>{ar ? "النشاط" : "Activity"}</th><th>{ar ? "الحساب المقابل" : "Counterpart"}</th><th>{ar ? "المرجع" : "Reference"}</th><th>{ar ? "التدفق" : "Cash flow"}</th></tr></thead><tbody>
        {flowRows.sort((a, b) => a.entry.entry_date.localeCompare(b.entry.entry_date) || Number(a.entry.entry_no || 0) - Number(b.entry.entry_no || 0)).map((row) => <tr key={row.entry.id}>
          <td>{formatDate(row.entry.entry_date, locale)}</td>
          <td><Link href={`/reports/ledger/${encodeURIComponent(row.entry.id)}`}><strong>{row.entry.entry_no || "—"}</strong></Link></td>
          <td><span className="badge">{categoryLabel(row.category, ar)}</span></td>
          <td>{row.counterpart}</td>
          <td>{row.entry.reference || row.entry.source_type || "—"}</td>
          <td><strong>{money(row.amount)}</strong></td>
        </tr>)}
      </tbody></table>
      {!flowRows.length && <div className="muted" style={{ padding: 18 }}>{ar ? "لا توجد تدفقات نقدية خارجية خلال الفترة." : "No external cash movements in this period."}</div>}
    </section>
  </AppShell>;
}
