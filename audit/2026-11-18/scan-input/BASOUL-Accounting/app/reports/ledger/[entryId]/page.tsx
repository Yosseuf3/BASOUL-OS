import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Entry = {
  id: string;
  entry_no: number | null;
  entry_date: string;
  reference: string | null;
  description: string | null;
  source_type: string | null;
  source_id: string | null;
  currency: string;
  status: string;
};
type Line = { id: string; line_no: number; account_id: string; description: string | null; debit_base: number | string | null; credit_base: number | string | null };
type Account = { id: string; code: string; name_en: string; name_ar: string | null };

function sourceHref(sourceType: string | null, sourceId: string | null) {
  if (!sourceId || !sourceType) return null;
  const type = sourceType.toLowerCase();
  if (type.includes("credit_note") || type.includes("debit_note")) return `/credit-notes/${encodeURIComponent(sourceId)}/print`;
  if (type.includes("return")) return "/sales-returns";
  if (type.includes("payment") || type.includes("disbursement")) return "/payments";
  if (type.includes("purchase") || type.includes("supplier")) return "/purchases";
  if (type.includes("sale") || type === "invoice" || type.includes("sales_invoice")) return `/sales/${encodeURIComponent(sourceId)}/print`;
  if (type.includes("receipt")) return "/receipts";
  if (type.includes("expense")) return "/expenses";
  return null;
}

export default async function JournalEntryDetailPage({ params }: { params: Promise<{ entryId: string }> }) {
  const locale = await getLocale();
  const ar = locale === "ar";
  const { entryId } = await params;
  const { supabase, user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership) redirect("/onboarding");

  const orgId = membership.organization_id;
  const [{ data: org }, { data: entry, error: entryError }] = await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id", orgId).single(),
    supabase.from("journal_entries").select("id,entry_no,entry_date,reference,description,source_type,source_id,currency,status").eq("organization_id", orgId).eq("id", entryId).maybeSingle(),
  ]);
  if (entryError) throw entryError;
  if (!entry) notFound();

  const [{ data: lines, error: linesError }, { data: accounts, error: accountsError }] = await Promise.all([
    supabase.from("journal_lines").select("id,line_no,account_id,description,debit_base,credit_base").eq("journal_entry_id", entryId).order("line_no"),
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id", orgId),
  ]);
  if (linesError) throw linesError;
  if (accountsError) throw accountsError;

  const entryRow = entry as Entry;
  const lineRows = (lines || []) as Line[];
  const accountMap = new Map(((accounts || []) as Account[]).map((account) => [account.id, account]));
  const currency = org?.base_currency || entryRow.currency || "SAR";
  const money = (value: number) => formatMoney(value, currency, locale);
  const debit = lineRows.reduce((sum, line) => sum + Number(line.debit_base || 0), 0);
  const credit = lineRows.reduce((sum, line) => sum + Number(line.credit_base || 0), 0);
  const difference = debit - credit;
  const balanced = Math.abs(difference) < 0.005;
  const documentHref = sourceHref(entryRow.source_type, entryRow.source_id);

  return <AppShell>
    <div className="topline">
      <div>
        <span className="eyebrow">BASOUL · JOURNAL DRILL-DOWN</span>
        <h1 style={{ margin: 0 }}>{ar ? `القيد رقم ${entryRow.entry_no || "—"}` : `Journal entry ${entryRow.entry_no || "—"}`}</h1>
        <div className="muted">{formatDate(entryRow.entry_date, locale)} · {entryRow.reference || entryRow.source_type || (ar ? "قيد عام" : "General journal")}</div>
      </div>
      <div className="actions">
        {documentHref && <Link className="tableAction" href={documentHref}>{ar ? "فتح المستند المصدر" : "Open source document"}</Link>}
        <Link className="tableAction" href="/reports/ledger">{ar ? "دفتر الأستاذ" : "General ledger"}</Link>
      </div>
    </div>

    <section className="grid" style={{ marginTop: 18 }}>
      <div className="metric"><span className="muted">{ar ? "الحالة" : "Status"}</span><strong>{entryRow.status}</strong></div>
      <div className="metric"><span className="muted">{ar ? "إجمالي المدين" : "Total debit"}</span><strong>{money(debit)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "إجمالي الدائن" : "Total credit"}</span><strong>{money(credit)}</strong></div>
      <div className="metric"><span className="muted">{ar ? "فرق القيد" : "Entry difference"}</span><strong>{money(difference)}</strong></div>
    </section>

    <section className="panel" style={{ marginTop: 18 }}>
      <div className="formGrid">
        <div><div className="muted">{ar ? "المرجع" : "Reference"}</div><strong>{entryRow.reference || "—"}</strong></div>
        <div><div className="muted">{ar ? "نوع المصدر" : "Source type"}</div><strong>{entryRow.source_type || "—"}</strong></div>
        <div><div className="muted">{ar ? "معرف المصدر" : "Source ID"}</div><strong style={{ overflowWrap: "anywhere" }}>{entryRow.source_id || "—"}</strong></div>
        <div><div className="muted">{ar ? "توازن القيد" : "Entry balance"}</div><strong>{balanced ? (ar ? "متوازن" : "Balanced") : (ar ? "غير متوازن" : "Out of balance")}</strong></div>
      </div>
      {entryRow.description && <div className="message" style={{ marginTop: 14 }}>{entryRow.description}</div>}
    </section>

    <section className="panel tableWrap" style={{ marginTop: 18 }}>
      <table className="table">
        <thead><tr><th>#</th><th>{ar ? "الكود" : "Code"}</th><th>{ar ? "الحساب" : "Account"}</th><th>{ar ? "الوصف" : "Description"}</th><th>{ar ? "مدين" : "Debit"}</th><th>{ar ? "دائن" : "Credit"}</th></tr></thead>
        <tbody>{lineRows.map((line) => {
          const account = accountMap.get(line.account_id);
          const ledgerHref = `/reports/ledger?account=${encodeURIComponent(line.account_id)}&from=${encodeURIComponent(entryRow.entry_date)}&to=${encodeURIComponent(entryRow.entry_date)}`;
          return <tr key={line.id}>
            <td>{line.line_no}</td>
            <td><code>{account?.code || "—"}</code></td>
            <td><Link href={ledgerHref}><strong>{account ? (ar ? account.name_ar || account.name_en : account.name_en || account.name_ar || account.code) : "—"}</strong></Link></td>
            <td>{line.description || entryRow.description || "—"}</td>
            <td>{money(Number(line.debit_base || 0))}</td>
            <td>{money(Number(line.credit_base || 0))}</td>
          </tr>;
        })}</tbody>
        <tfoot><tr><td colSpan={4}><strong>{ar ? "الإجمالي" : "Total"}</strong></td><td><strong>{money(debit)}</strong></td><td><strong>{money(credit)}</strong></td></tr></tfoot>
      </table>
    </section>
  </AppShell>;
}
