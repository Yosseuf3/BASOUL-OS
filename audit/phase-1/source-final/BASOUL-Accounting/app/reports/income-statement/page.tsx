import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/i18n";
import {
  amount,
  loadLedgerActivity,
  localizedAccountName,
  resolveReportingPeriod,
  type ReportAccount,
} from "@/lib/financial-reporting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { from?: string; to?: string };
type StatementRow = { account: ReportAccount; amount: number };

function classLabel(value: string | null, ar: boolean) {
  const labels: Record<string, [string, string]> = {
    revenue: ["الإيرادات التشغيلية", "Operating revenue"],
    revenues: ["الإيرادات التشغيلية", "Operating revenue"],
    other_income: ["إيرادات أخرى", "Other income"],
    cost_of_sales: ["تكلفة المبيعات", "Cost of sales"],
    operating_expenses: ["مصروفات التشغيل", "Operating expenses"],
    payroll: ["الرواتب والأجور", "Payroll"],
    marketing: ["التسويق", "Marketing"],
    depreciation: ["الإهلاك", "Depreciation"],
    finance_costs: ["تكاليف التمويل", "Finance costs"],
    expenses: ["مصروفات أخرى", "Other expenses"],
  };
  const fallback = ar ? "غير مصنف" : "Unclassified";
  if (!value) return fallback;
  return labels[value]?.[ar ? 0 : 1] || value.replaceAll("_", " ");
}

export default async function IncomeStatementPage({ searchParams }: { searchParams: Promise<Params> }) {
  const locale = await getLocale();
  const ar = locale === "ar";
  const params = await searchParams;
  const { from, to } = resolveReportingPeriod(params.from, params.to);
  const { supabase, user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership) redirect("/onboarding");

  const organizationId = membership.organization_id;
  const [{ data: org }, activity] = await Promise.all([
    supabase.from("organizations").select("display_name,base_currency").eq("id", organizationId).single(),
    loadLedgerActivity(supabase, organizationId, to),
  ]);
  const currency = org?.base_currency || "SAR";
  const money = (value: number) => formatMoney(value, currency, locale);
  const totals = new Map<string, { debit: number; credit: number }>();

  for (const line of activity.lines) {
    const entry = activity.entryMap.get(line.journal_entry_id);
    if (!entry || entry.entry_date < from || entry.entry_date > to) continue;
    const current = totals.get(line.account_id) || { debit: 0, credit: 0 };
    current.debit += amount(line.debit_base);
    current.credit += amount(line.credit_base);
    totals.set(line.account_id, current);
  }

  const revenueRows: StatementRow[] = activity.accounts
    .filter((account) => account.type === "revenue")
    .map((account) => {
      const values = totals.get(account.id) || { debit: 0, credit: 0 };
      return { account, amount: values.credit - values.debit };
    })
    .filter((row) => Math.abs(row.amount) > 0.0005);

  const expenseRows: StatementRow[] = activity.accounts
    .filter((account) => account.type === "expense")
    .map((account) => {
      const values = totals.get(account.id) || { debit: 0, credit: 0 };
      return { account, amount: values.debit - values.credit };
    })
    .filter((row) => Math.abs(row.amount) > 0.0005);

  const totalRevenue = revenueRows.reduce((sum, row) => sum + row.amount, 0);
  const totalExpenses = expenseRows.reduce((sum, row) => sum + row.amount, 0);
  const netResult = totalRevenue - totalExpenses;
  const margin = totalRevenue === 0 ? null : (netResult / totalRevenue) * 100;

  const grouped = (rows: StatementRow[]) => {
    const map = new Map<string, StatementRow[]>();
    for (const row of rows) {
      const key = row.account.account_class || "unclassified";
      map.set(key, [...(map.get(key) || []), row]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  };

  const renderSection = (title: string, rows: StatementRow[], total: number) => <section className="panel tableWrap" style={{ marginTop: 18 }}>
    <div className="topline compact"><h2 style={{ margin: 0 }}>{title}</h2><strong>{money(total)}</strong></div>
    <table className="table">
      <thead><tr><th>{ar ? "الكود" : "Code"}</th><th>{ar ? "الحساب" : "Account"}</th><th>{ar ? "الفئة" : "Class"}</th><th>{ar ? "القيمة" : "Amount"}</th></tr></thead>
      <tbody>{grouped(rows).flatMap(([accountClass, classRows]) => {
        const subtotal = classRows.reduce((sum, row) => sum + row.amount, 0);
        return [
          <tr key={`group-${accountClass}`}><td colSpan={3}><strong>{classLabel(accountClass === "unclassified" ? null : accountClass, ar)}</strong></td><td><strong>{money(subtotal)}</strong></td></tr>,
          ...classRows.sort((a, b) => a.account.code.localeCompare(b.account.code)).map((row) => {
            const href = `/reports/ledger?account=${encodeURIComponent(row.account.id)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
            return <tr key={row.account.id}><td><code>{row.account.code}</code></td><td><Link href={href}>{localizedAccountName(row.account, ar)}</Link></td><td>{classLabel(row.account.account_class, ar)}</td><td>{money(row.amount)}</td></tr>;
          }),
        ];
      })}</tbody>
      <tfoot><tr><td colSpan={3}><strong>{ar ? "الإجمالي" : "Total"}</strong></td><td><strong>{money(total)}</strong></td></tr></tfoot>
    </table>
    {!rows.length && <div className="muted" style={{ padding: 18 }}>{ar ? "لا توجد حركة خلال الفترة." : "No activity in this period."}</div>}
  </section>;

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · INCOME STATEMENT</span>
        <h1 style={{ margin: 0 }}>{ar ? "قائمة الدخل" : "Income statement"}</h1>
        <div className="muted">{ar ? "الإيرادات والمصروفات وصافي نتيجة الفترة من القيود المرحلة فقط." : "Revenue, expenses and net period result from posted journal activity only."}</div>
      </div>
      <span className="badge">{from} → {to}</span>
    </div>

    <section className="panel" style={{ marginTop: 18 }}>
      <form method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label>{ar ? "من" : "From"}<input type="date" name="from" defaultValue={from} /></label>
        <label>{ar ? "إلى" : "To"}<input type="date" name="to" defaultValue={to} /></label>
        <button className="tableAction" type="submit">{ar ? "تطبيق الفترة" : "Apply period"}</button>
        <Link className="tableAction" href="/reports">{ar ? "كل التقارير" : "All reports"}</Link>
      </form>
    </section>

    <section className="grid" style={{ marginTop: 18 }}>
      <div className="metric"><span className="muted">{ar ? "الإيرادات" : "Revenue"}</span><strong>{money(totalRevenue)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "المصروفات" : "Expenses"}</span><strong>{money(totalExpenses)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "صافي الربح / الخسارة" : "Net profit / loss"}</span><strong>{money(netResult)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "هامش صافي النتيجة" : "Net margin"}</span><strong>{margin === null ? "—" : `${margin.toFixed(1)}%`}</strong></div>
    </section>

    {renderSection(ar ? "الإيرادات" : "Revenue", revenueRows, totalRevenue)}
    {renderSection(ar ? "المصروفات" : "Expenses", expenseRows, totalExpenses)}

    <section className="panel" style={{ marginTop: 18 }}>
      <div className="topline compact"><div><h2 style={{ margin: 0 }}>{ar ? "صافي نتيجة الفترة" : "Net period result"}</h2><div className="muted">{ar ? "تنتقل هذه النتيجة إلى حقوق الملكية في قائمة المركز المالي قبل الإقفال السنوي." : "This result flows into equity on the Statement of Financial Position before year-end closing."}</div></div><strong style={{ fontSize: 22 }}>{money(netResult)}</strong></div>
    </section>
  </AppShell>;
}
