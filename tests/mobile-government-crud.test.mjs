import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseTransactionCsv,
  transactionsToCsv,
} from "../features/government-transactions/government-transactions-core.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");
// Synthetic rows only — no real tenant data.
const rows = [
  {
    type: "building_license", authority: "balady", status: "returned",
    request_number: "10000000001", owner_name: "عميل, تجريبي",
    deadline_at: "2027-01-05T23:59:00+03:00", received_date: "2026-12-20",
    external_url: "https://example.com", notes: 'ملاحظة "مقتبسة"',
  },
  {
    type: "qualification", authority: "engineers_authority", status: "in_office",
    request_number: "10000000002", owner_name: null,
    deadline_at: null, received_date: null, external_url: null, notes: null,
  },
];

test("csv export round-trips through the shared importer", () => {
  const csv = transactionsToCsv(rows);
  assert.ok(csv.startsWith("\uFEFFالنوع,رقم الطلب,الجهة,اسم المالك,الحالة"));
  const back = parseTransactionCsv(csv);
  assert.deepEqual(back.errors, []);
  assert.equal(back.rows.length, 2);
  assert.equal(back.rows[0].request_number, "10000000001");
  assert.equal(back.rows[0].owner_name, "عميل, تجريبي");
  assert.equal(back.rows[0].notes, 'ملاحظة "مقتبسة"');
  assert.equal(back.rows[0].status, "returned");
  assert.equal(back.rows[1].authority, "engineers_authority");
  // Re-importing an export over existing rows reports duplicates, never dupes.
  const dupes = parseTransactionCsv(csv, {
    existingKeys: new Set(["balady:10000000001"]),
  });
  assert.equal(dupes.rows.length, 1);
  assert.ok(dupes.errors.some((e) => e.message.includes("موجودة أصلاً")));
});

test("mobile service mirrors web manual CRUD, attachments and CSV import", () => {
  const src = read("mobile/src/services/governmentTransactions.ts");
  for (const marker of [
    "createMobileGovernmentTransaction",
    "updateMobileGovernmentTransaction",
    "deleteMobileGovernmentTransaction",
    "importMobileGovernmentTransactions",
    "listMobileTransactionAttachments",
    "saveMobileTransactionAttachment",
    "deleteMobileTransactionAttachment",
    "uploadMobileProjectFile",
    "createMobileProjectFileUrl",
    "deleteMobileProjectFile",
    "DEFAULT_ATTACHMENT_CHECKLIST",
    "validateTransactionInput",
    // Existing storage only: same bucket + path scheme as web.
    '"project-files"',
    "${context.userId}/${projectId}/",
    // Live membership re-validation + org scoping on writes.
    'validateOrganizationContext(context, "create")',
    'validateOrganizationContext(context, "update")',
    'validateOrganizationContext(context, "delete")',
    "onlyOwnOrganization",
  ]) {
    assert.ok(src.includes(marker), marker);
  }
  // No new bucket, no production migration in this slice.
  assert.ok(!src.includes("createBucket"));
});

test("mobile editor exposes the full web field set and attachment actions", () => {
  const src = read("mobile/src/features/government-transactions/GovernmentTransactionEditor.tsx");
  for (const marker of [
    "رقم الطلب/الرخصة", "المالك", "نوع/خدمة المعاملة", "المدينة",
    "المهندس المسؤول", "المشروع المرتبط", "تاريخ الاستلام", "المهلة",
    "آخر حركة", "رابط بلدي", "ملاحظات داخلية",
    "المرفقات المطلوبة", "رفع ملف", "فتح الملف", "حذف من القائمة",
    "حذف الملف", "ملفات المشروع", "حذف المعاملة",
    "GovernmentCsvImportPanel", "parseTransactionCsv", "صفوف صالحة",
    "DocumentPicker.getDocumentAsync",
  ]) {
    assert.ok(src.includes(marker), marker);
  }
});

test("mobile screen wires create, edit, csv import and csv export", () => {
  const src = read("mobile/src/features/government-transactions/GovernmentTransactionsScreen.tsx");
  for (const marker of [
    "معاملة جديدة", "تعديل المعاملة والمرفقات",
    "استيراد CSV", "تصدير CSV", "transactionsToCsv", "Share.share",
    "GovernmentTransactionEditor", "GovernmentCsvImportPanel",
  ]) {
    assert.ok(src.includes(marker), marker);
  }
});
