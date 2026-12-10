import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type TrialRow = { account_code: string; type: string; total_debit: number | string | null; total_credit: number | string | null; net_balance: number | string | null };

export default async function ReportsPage() {
  const locale = await getLocale();
  const ar = locale === "ar";
  const { supabase, user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership) redirect("/onboarding");

  const [{ data: org }, { data: trial }] = await Promise.all([
    supabase.from("organizations").select("display_name,base_currency").eq("id", membership.organization_id).single(),
    supabase.from("trial_balance_v").select("account_code,type,total_debit,total_credit,net_balance").eq("organization_id", membership.organization_id).order("account_code"),
  ]);

  const rows = (trial || []) as TrialRow[];
  const currency = org?.base_currency || "SAR";
  const money = (value: number) => formatMoney(value, currency, locale);
  const debit = (row: TrialRow) => Number(row.total_debit || 0);
  const credit = (row: TrialRow) => Number(row.total_credit || 0);
  const balance = (row: TrialRow) => Number(row.net_balance || 0);
  const assets = rows.filter((row) => row.type === "asset");
  const liabilities = rows.filter((row) => row.type === "liability");
  const equity = rows.filter((row) => row.type === "equity");
  const revenue = rows.filter((row) => row.type === "revenue");
  const expenses = rows.filter((row) => row.type === "expense");
  const totalAssets = assets.reduce((sum, row) => sum + balance(row), 0);
  const totalLiabilities = liabilities.reduce((sum, row) => sum + credit(row) - debit(row), 0);
  const postedEquity = equity.reduce((sum, row) => sum + credit(row) - debit(row), 0);
  const totalRevenue = revenue.reduce((sum, row) => sum + credit(row) - debit(row), 0);
  const totalExpenses = expenses.reduce((sum, row) => sum + debit(row) - credit(row), 0);
  const netProfit = totalRevenue - totalExpenses;
  const totalEquity = postedEquity + netProfit;
  const totalDebit = rows.reduce((sum, row) => sum + debit(row), 0);
  const totalCredit = rows.reduce((sum, row) => sum + credit(row), 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.005;
  const equationDifference = totalAssets - (totalLiabilities + totalEquity);

  const reports = [
    { href: "/reports/income-statement", ar: "قائمة الدخل", en: "Income statement", descAr: "الإيرادات والمصروفات وصافي الربح حسب الفترة مع Drill-down للحساب.", descEn: "Period revenue, expenses and net result with account drill-down." },
    { href: "/financial-position", ar: "قائمة المركز المالي", en: "Statement of financial position", descAr: "الأصول والالتزامات وحقوق الملكية من دفتر الأستاذ الفعلي.", descEn: "Assets, liabilities and equity from the live ledger." },
    { href: "/reports/trial-balance", ar: "ميزان المراجعة", en: "Trial balance", descAr: "افتتاحي وحركة وختامي مدين ودائن لكل حساب.", descEn: "Opening, period and closing debit/credit balances by account." },
    { href: "/reports/cash-flow", ar: "قائمة التدفقات النقدية", en: "Cash flow statement", descAr: "تشغيلية واستثمارية وتمويلية من حركة البنوك والصناديق.", descEn: "Operating, investing and financing cash movements." },
    { href: "/reports/cash-ledger", ar: "دفاتر البنوك والصناديق", en: "Bank & cash ledgers", descAr: "رصيد متحرك لكل حساب نقدي مع الانتقال للقيد المصدر.", descEn: "Running balance per cash account with source journal drill-down." },
    { href: "/reports/ledger", ar: "دفتر الأستاذ العام", en: "General ledger", descAr: "كل الحركات المرحلة مع التصفية بالحساب والفترة.", descEn: "All posted movements filtered by account and period." },
  ];

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · FINANCIAL REPORTING</span>
        <h1 style={{ margin: 0 }}>{ar ? "التقارير المالية" : "Financial reports"}</h1>
        <div className="muted">{ar ? "طبقة تقارير مترابطة من دفتر الأستاذ إلى القيد والمستند المصدر." : "A connected reporting layer from financial statement to ledger entry and source document."}</div>
      </div>
      <span className="badge">{balanced ? (ar ? "دفتر الأستاذ متوازن" : "Ledger balanced") : (ar ? "يحتاج مراجعة" : "Review required")}</span>
    </div>

    <section className="grid" style={{ marginTop: 18 }}>
      <div className="metric"><span className="muted">{ar ? "إجمالي الأصول" : "Total assets"}</span><strong>{money(totalAssets)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "الالتزامات" : "Liabilities"}</span><strong>{money(totalLiabilities)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "حقوق الملكية بعد نتيجة الفترة" : "Equity incl. current result"}</span><strong>{money(totalEquity)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "صافي الربح / الخسارة" : "Net profit / loss"}</span><strong>{money(netProfit)}</strong></div>
    </section>

    <section className="panel" style={{ marginTop: 18 }}>
      <div className="topline compact"><div><h2 style={{ margin: 0 }}>{ar ? "القوائم والدفاتر" : "Statements & ledgers"}</h2><div className="muted">{ar ? "اختر التقرير ثم انتقل من الإجمالي إلى الحساب ثم إلى القيد." : "Choose a report, then drill from total to account to journal entry."}</div></div></div>
      <div className="grid" style={{ marginTop: 14 }}>
        {reports.map((report) => <Link key={report.href} href={report.href} className="metric" style={{ textDecoration: "none" }}><strong>{ar ? report.ar : report.en}</strong><span className="muted">{ar ? report.descAr : report.descEn}</span></Link>)}
      </div>
    </section>

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <div className="topline compact"><div><h2 style={{ margin: 0 }}>{ar ? "رقابة دفتر الأستاذ" : "Ledger control"}</h2><div className="muted">{ar ? "الإجماليات الحالية لجميع القيود المرحلة." : "Current totals across all posted journal activity."}</div></div><span className="badge">{money(totalDebit)} / {money(totalCredit)}</span></div>
      <table className="table"><tbody>
        <tr><td>{ar ? "إجمالي المدين" : "Total debit"}</td><td><strong>{money(totalDebit)}</strong></td></tr>
        <tr><td>{ar ? "إجمالي الدائن" : "Total credit"}</td><td><strong>{money(totalCredit)}</strong></td></tr>
        <tr><td>{ar ? "فرق ميزان المراجعة" : "Trial balance difference"}</td><td><strong>{money(totalDebit - totalCredit)}</strong></td></tr>
        <tr><td>{ar ? "فرق المعادلة المحاسبية" : "Accounting equation difference"}</td><td><strong>{money(equationDifference)}</strong></td></tr>
      </tbody></table>
    </section>

    <section className="panel" style={{ marginTop: 18 }}>
      <div className="topline compact"><div><h2 style={{ margin: 0 }}>{ar ? "تقارير الرقابة والتشغيل" : "Control & operational reports"}</h2><div className="muted">{ar ? "الذمم والمخزون والضريبة تبقى مرتبطة بمصادرها التشغيلية." : "Aging, inventory and tax stay linked to their operational sources."}</div></div><div className="actions"><Link className="tableAction" href="/reports/aging">{ar ? "أعمار الذمم" : "AR/AP aging"}</Link><Link className="tableAction" href="/reports/inventory">{ar ? "تقييم المخزون" : "Inventory valuation"}</Link><Link className="tableAction" href="/vat-report">{ar ? "تقرير VAT" : "VAT report"}</Link></div></div>
    </section>
  </AppShell>;
}
