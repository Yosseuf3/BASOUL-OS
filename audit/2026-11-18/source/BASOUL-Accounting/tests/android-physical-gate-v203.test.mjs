import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("mobile membership exposes a display name and never falls back to the UUID", () => {
  const membership = read("mobile/lib/membership.ts");
  const home = read("mobile/app/index.tsx");

  assert.match(membership, /organizationId: string/);
  assert.match(membership, /organizationName: string/);
  assert.match(membership, /\|\| "المنشأة"/);
  assert.match(home, /membershipLabel\(membership\)/);
  assert.match(home, /membershipLabel\(selectedMembership\)/);
  assert.doesNotMatch(home, /\{selectedOrganizationId\}<\/Text>/);
});

test("web and mobile callers use shared authenticated accounting wrappers", () => {
  const paths = [
    "mobile/lib/accounting-data.ts",
    "components/invoice-draft-editor-v12.tsx",
    "components/invoice-draft-editor.tsx",
    "components/sales-invoice-form.tsx",
    "components/sales-invoice-form-v12.tsx",
    "components/purchase-invoice-form.tsx",
    "components/receipt-form.tsx",
    "components/supplier-payment-form.tsx",
    "components/general-disbursement-form.tsx",
  ];
  const callers = paths.map(read).join("\n");
  for (const unsafe of [
    "post_sales_invoice\"",
    "post_purchase_invoice\"",
    "post_payment\"",
    "create_and_post_sales_receipt\"",
    "create_and_post_general_disbursement\"",
  ]) assert.doesNotMatch(callers, new RegExp(unsafe));
  assert.match(callers, /post_sales_invoice_authenticated/);
  assert.match(callers, /create_supplier_payment_authenticated/);
  assert.match(callers, /create_general_disbursement_authenticated/);
});

test("v203 keeps privileged posting private and denies anon execution", () => {
  const migration = read("supabase/migrations/20260927084006_android_020_physical_gate_reconciliation.sql");
  assert.match(migration, /security definer set search_path=''/i);
  assert.match(migration, /security invoker set search_path=''/i);
  assert.match(migration, /private\.has_accounting_capability/);
  assert.match(migration, /from public,anon,authenticated/);
  assert.match(migration, /from public,anon;/);
  assert.match(migration, /to authenticated;/);
});
