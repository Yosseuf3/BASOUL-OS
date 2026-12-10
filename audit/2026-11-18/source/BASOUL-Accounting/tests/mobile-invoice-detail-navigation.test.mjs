import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const home = read("mobile/app/index.tsx");
const detail = read("mobile/app/invoice-detail.tsx");
const data = read("mobile/lib/accounting-data.ts");

test("every sales and purchase invoice card opens the shared detail route", () => {
  assert.match(home, /invoices\.map\(\(invoice\) => <Pressable/);
  assert.match(home, /onPress=\{\(\)=>onOpen\(invoice\.id\)\}/);
  assert.match(home, /kind: section/);
  assert.match(detail, /kind==="purchases"\?"تفاصيل فاتورة المشتريات":"تفاصيل فاتورة المبيعات"/);
});

test("detail exposes required invoice and settlement fields", () => {
  for (const label of ["رقم الفاتورة", "التاريخ", "الحالة", "قبل الضريبة", "ضريبة القيمة المضافة", "الإجمالي", "المدفوع", "المتبقي"]) {
    assert.ok(detail.includes(label), `missing detail label: ${label}`);
  }
  assert.match(data, /subtotal,tax_total,grand_total/);
  assert.match(data, /paid_amount,credited_amount,outstanding_amount/);
});

test("purchase reversal is explicit, refreshed, and unavailable after canonical reversal", () => {
  assert.match(detail, /eligibility\.eligible/);
  assert.match(detail, /تأكيد العكس/);
  assert.match(detail, /await reversePurchaseInvoice\(invoice\.id\)/);
  assert.match(detail, /await refresh\(\)/);
  assert.match(data, /invoice\.reversed \|\| invoice\.status === "reversed"/);
  assert.match(data, /invoice\.status === "draft"/);
  assert.match(data, /invoice\.status !== "posted"/);
});

test("returning from detail refreshes the invoice list and balances", () => {
  assert.match(home, /useFocusEffect\(useCallback/);
  assert.match(home, /setRefreshNonce\(\(value\) => value \+ 1\)/);
});
