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
} from "@/lib/financial-reporting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { account?: string; from?: string; to?: string };

export default async function GeneralLedgerPage({ searchParams }: { searchParams: Promise<Params> }) {
  const locale = await getLocale();
  const ar = locale === "ar";
  const params = await searchParams;
  const { from, to } = resolveReportingPeriod(params.from, params.to);
  const { supabase, user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership) redirect("/onboarding");

  const orgId = membership.organization_id;
  const [{ data: org }, activity] = await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id", orgId).single(),
    loadLedgerActivity(supabase, orgId, to),
  ]);
  const accountId = params.account && activity.accounts.some((account) => account.id === params.account) ? params.account : null;
  const currency = org?.base_currency || "SAR";
  const money = (value: number) => formatMoney(value, currency, locale);

  let opening = 0;
  if (accountId) {
    for (const line of activity.lines) {
      if (line.account_id !== accountId) continue;
      const entry = activity.entryMap.get(line.journal_entry_id);
      if (entry && entry.entry_date < from) opening += amount(line.debit_base) - amount(line.credit_base);
    }
  }

  let running = opening;
  const rows = activity.lines
    .map((line) => ({ line, entry: activity.entryMap.get(line.journal_entry_id), account: activity.accountMap.get(line.account_id) }))
    .filter((row) => row.entry && row.entry.entry_date >= from && row.entry.entry_date <= to && (!accountId || row.line.account_id === accountId))
    .sort((a, b) => {
      const ae = a.entry!;
      const be = b.entry!;
      return ae.entry_date.localeCompare(be.entry_date) || Number(ae.entry_no || 0) - Number(be.entry_no || 0) || a.line.line_no - b.line.line_no;
    })
    .map((row) => {
      const debit = amount(row.line.debit_base);
      const credit = amount(row.line.credit_base);
      if (accountId) running += debit - credit;
      return { ...row, debit, credit, running: accountId ? running : null };
    });

  const totalDebit = rows.reduce((sum, row) => sum + row.debit, 0);
  const totalCredit = rows.reduce((sum, row) => sum + row.credit, 0);
  const selected = accountId ? activity.accountMap.get(accountId) : null;
  const closing = accountId ? opening + totalDebit - totalCredit : null;

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · GENERAL LEDGER</span>
        <h1 style={{ margin: 0 }}>{ar ? "دفتر الأستاذ العام" : "General ledger"}</h1>
        <div className="muted">{ar ? "الحركات المرحلة مع الرصيد الافتتاحي والمتراكم والانتقال إلى تفاصيل القيد." : "Posted movements with opening/running balances and journal-entry drill-down."}</div>
      </div>
      <span className="badge">{money(totalDebit)} / {money(totalCredit)}</span>
    </div>

    <section className="panel" style={{ marginTop: 18 }}>
      <form method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label>{ar ? "الحساب" : "Account"}<select name="account" defaultValue={accountId || ""}><option value="">{ar ? "كل الحسابات" : "All accounts"}</option>{activity.accounts.filter((account) => account.is_active).map((account) => <option key={account.id} value={account.id}>{account.code} · {localizedAccountName(account, ar)}</option>)}</select></label>
        <label>{ar ? "من" : "From"}<input type="date" name="from" defaultValue={from} /></label>
        <label>{ar ? "إلى" : "To"}<input type="date" name="to" defaultValue={to} /></label>
        <button className="tableAction" type="submit">{ar ? "تطبيق" : "Apply"}</button>
        <Link className="tableAction" href="/reports/trial-balance">{ar ? "ميزان المراجعة" : "Trial balance"}</Link>
      </form>
    </section>

    {selected && <section className="grid" style={{ marginTop: 18 }}>
      <div className="metric"><span className="muted">{ar ? "الحساب" : "Account"}</span><strong>{selected.code}</strong><span>{localizedAccountName(selected, ar)}</span></div>
      <div className="metric"><span className="muted">{ar ? "الرصيد الافتتاحي" : "Opening balance"}</span><strong>{money(opening)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "صافي الحركة" : "Net movement"}</span><strong>{money(totalDebit - totalCredit)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "الرصيد الختامي" : "Closing balance"}</span><strong>{money(closing || 0)}</strong></div>
    </section>}

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <table className="table">
        <thead><tr><th>{ar ? "التاريخ" : "Date"}</th><th>{ar ? "القيد" : "Entry"}</th><th>{ar ? "الحساب" : "Account"}</th><th>{ar ? "المرجع" : "Reference"}</th><th>{ar ? "الوصف" : "Description"}</th><th>{ar ? "مدين" : "Debit"}</th><th>{ar ? "دائن" : "Credit"}</th><th>{ar ? "الرصيد" : "Running balance"}</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.line.id}>
          <td>{formatDate(row.entry!.entry_date, locale)}</td>
          <td><Link href={`/reports/ledger/${encodeURIComponent(row.entry!.id)}`}><strong>{row.entry!.entry_no || "—"}</strong></Link></td>
          <td><strong>{row.account?.code || "—"}</strong><div className="muted" style={{ fontSize: 11 }}>{row.account ? localizedAccountName(row.account, ar) : "—"}</div></td>
          <td>{row.entry!.reference || row.entry!.source_type || "—"}</td>
          <td>{row.line.description || row.entry!.description || "—"}</td>
          <td>{money(row.debit)}</td>
          <td>{money(row.credit)}</td>
          <td>{row.running === null ? "—" : <strong>{money(row.running)}</strong>}</td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <div className="muted" style={{ padding: 18 }}>{ar ? "لا توجد حركات مطابقة." : "No matching ledger movements."}</div>}
    </section>
  </AppShell>;
}
