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
} from "@/lib/financial-reporting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { from?: string; to?: string };

type BalanceRow = {
  id: string;
  code: string;
  name: string;
  opening: number;
  periodDebit: number;
  periodCredit: number;
  closing: number;
};

export default async function TrialBalancePage({ searchParams }: { searchParams: Promise<Params> }) {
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
  const accum = new Map<string, { opening: number; periodDebit: number; periodCredit: number }>();

  for (const line of activity.lines) {
    const entry = activity.entryMap.get(line.journal_entry_id);
    if (!entry) continue;
    const current = accum.get(line.account_id) || { opening: 0, periodDebit: 0, periodCredit: 0 };
    const debit = amount(line.debit_base);
    const credit = amount(line.credit_base);
    if (entry.entry_date < from) current.opening += debit - credit;
    else if (entry.entry_date <= to) {
      current.periodDebit += debit;
      current.periodCredit += credit;
    }
    accum.set(line.account_id, current);
  }

  const rows: BalanceRow[] = activity.accounts
    .map((account) => {
      const values = accum.get(account.id) || { opening: 0, periodDebit: 0, periodCredit: 0 };
      const closing = values.opening + values.periodDebit - values.periodCredit;
      return {
        id: account.id,
        code: account.code,
        name: localizedAccountName(account, ar),
        opening: values.opening,
        periodDebit: values.periodDebit,
        periodCredit: values.periodCredit,
        closing,
      };
    })
    .filter((row) => Math.abs(row.opening) > 0.0005 || Math.abs(row.periodDebit) > 0.0005 || Math.abs(row.periodCredit) > 0.0005)
    .sort((a, b) => a.code.localeCompare(b.code));

  const openingDebit = rows.reduce((sum, row) => sum + Math.max(row.opening, 0), 0);
  const openingCredit = rows.reduce((sum, row) => sum + Math.max(-row.opening, 0), 0);
  const periodDebit = rows.reduce((sum, row) => sum + row.periodDebit, 0);
  const periodCredit = rows.reduce((sum, row) => sum + row.periodCredit, 0);
  const closingDebit = rows.reduce((sum, row) => sum + Math.max(row.closing, 0), 0);
  const closingCredit = rows.reduce((sum, row) => sum + Math.max(-row.closing, 0), 0);
  const difference = closingDebit - closingCredit;
  const balanced = Math.abs(difference) < 0.005;

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · TRIAL BALANCE</span>
        <h1 style={{ margin: 0 }}>{ar ? "ميزان المراجعة" : "Trial balance"}</h1>
        <div className="muted">{ar ? "أرصدة افتتاحية، حركة الفترة، وأرصدة ختامية من القيود المرحلة." : "Opening balances, period activity and closing balances from posted journals."}</div>
      </div>
      <span className="badge">{balanced ? (ar ? "متوازن" : "Balanced") : (ar ? "يحتاج مراجعة" : "Review")}</span>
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
      <div className="metric"><span className="muted">{ar ? "الافتتاحي مدين / دائن" : "Opening debit / credit"}</span><strong>{money(openingDebit)} / {money(openingCredit)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "حركة الفترة مدين / دائن" : "Period debit / credit"}</span><strong>{money(periodDebit)} / {money(periodCredit)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "الختامي مدين / دائن" : "Closing debit / credit"}</span><strong>{money(closingDebit)} / {money(closingCredit)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "فرق الميزان" : "Balance difference"}</span><strong>{money(difference)}</strong></div>
    </section>

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <table className="table">
        <thead><tr>
          <th>{ar ? "الكود" : "Code"}</th>
          <th>{ar ? "الحساب" : "Account"}</th>
          <th>{ar ? "افتتاحي مدين" : "Opening debit"}</th>
          <th>{ar ? "افتتاحي دائن" : "Opening credit"}</th>
          <th>{ar ? "حركة مدين" : "Period debit"}</th>
          <th>{ar ? "حركة دائن" : "Period credit"}</th>
          <th>{ar ? "ختامي مدين" : "Closing debit"}</th>
          <th>{ar ? "ختامي دائن" : "Closing credit"}</th>
        </tr></thead>
        <tbody>{rows.map((row) => {
          const ledgerHref = `/reports/ledger?account=${encodeURIComponent(row.id)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
          return <tr key={row.id}>
            <td><code>{row.code}</code></td>
            <td><Link href={ledgerHref}><strong>{row.name}</strong></Link></td>
            <td>{money(Math.max(row.opening, 0))}</td>
            <td>{money(Math.max(-row.opening, 0))}</td>
            <td>{money(row.periodDebit)}</td>
            <td>{money(row.periodCredit)}</td>
            <td><strong>{money(Math.max(row.closing, 0))}</strong></td>
            <td><strong>{money(Math.max(-row.closing, 0))}</strong></td>
          </tr>;
        })}</tbody>
        <tfoot><tr>
          <td colSpan={2}><strong>{ar ? "الإجمالي" : "Total"}</strong></td>
          <td><strong>{money(openingDebit)}</strong></td>
          <td><strong>{money(openingCredit)}</strong></td>
          <td><strong>{money(periodDebit)}</strong></td>
          <td><strong>{money(periodCredit)}</strong></td>
          <td><strong>{money(closingDebit)}</strong></td>
          <td><strong>{money(closingCredit)}</strong></td>
        </tr></tfoot>
      </table>
      {!rows.length && <div className="muted" style={{ padding: 18 }}>{ar ? "لا توجد أرصدة أو حركات خلال الفترة." : "No balances or activity for this period."}</div>}
    </section>
  </AppShell>;
}
