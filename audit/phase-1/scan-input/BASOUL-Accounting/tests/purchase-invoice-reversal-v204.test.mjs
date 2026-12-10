import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const migration = read("supabase/migrations/20260928134730_canonical_purchase_invoice_reversal.sql");

test("reversal boundary authenticates and authorizes purchase writers", () => {
  assert.match(migration, /auth\.uid\(\) is null/);
  assert.match(migration, /has_accounting_capability\(v_invoice\.organization_id,'purchases\.write'\)/);
  assert.match(migration, /security definer set search_path='' set row_security=off/i);
  assert.match(migration, /from public,anon/);
  assert.match(migration, /to authenticated/);
});

test("only posted invoices with no settlement activity can be reversed", () => {
  assert.match(migration, /v_invoice\.status<>'posted'/);
  assert.match(migration, /payment_allocations where purchase_invoice_id=p_invoice_id/);
  assert.match(migration, /v_paid<>0 or v_credited<>0 or v_outstanding<>v_invoice\.grand_total/);
  assert.match(migration, /reversal_credit_note_id is not null/);
});

test("reversal preserves and links the original journal", () => {
  assert.match(migration, /public\.post_credit_note_core/);
  assert.match(migration, /source_purchase_invoice_id/);
  assert.match(migration, /reversal_journal_entry_id=v_reversal/);
  assert.match(migration, /purchase_invoices_reversal_credit_note_uq/);
  assert.match(migration, /v_debit<=0 or v_debit<>v_credit/);
  assert.doesNotMatch(migration, /delete\s+from\s+public\.(purchase_invoices|journal_entries|journal_lines)/i);
});

test("authenticated reversal wrapper denies public and anon", () => {
  assert.match(migration, /grant execute on function public\.reverse_purchase_invoice_authenticated\(uuid,date,text\) to authenticated/);
  assert.match(migration, /revoke execute on function public\.post_credit_note_core\(uuid,uuid\) from public,anon,authenticated/);
  assert.match(migration, /private\.post_credit_note_authenticated_impl/);
});

test("reversal validates organization ownership for every accounting reference", () => {
  assert.match(migration, /expense\.organization_id is distinct from v_invoice\.organization_id/);
  assert.match(migration, /tc\.organization_id is distinct from v_invoice\.organization_id/);
  assert.match(migration, /tax_account\.organization_id is distinct from v_invoice\.organization_id/);
});

test("mobile exposes a confirmed Arabic reversal action only for posted purchases", () => {
  const home=read("mobile/app/index.tsx");
  const detail=read("mobile/app/invoice-detail.tsx");
  const data=read("mobile/lib/accounting-data.ts");
  assert.match(home, /pathname: "\/invoice-detail"/);
  assert.match(home, /فتح التفاصيل/);
  assert.match(detail, /purchaseReversalEligibility/);
  assert.match(detail, /عكس الفاتورة/);
  assert.match(detail, /لن تُحذف الفاتورة/);
  assert.match(detail, /إشعار دائن وقيد عكسي محاسبي/);
  assert.match(detail, /await refresh\(\)/);
  assert.match(data, /reverse_purchase_invoice_authenticated/);
  assert.match(data, /invoice\.status !== "posted"/);
  assert.match(data, /invoice\.paid_amount/);
  assert.match(data, /invoice\.outstanding_amount - invoice\.grand_total/);
});
