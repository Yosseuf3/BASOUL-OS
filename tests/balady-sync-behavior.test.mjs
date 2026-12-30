import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  BALADY_PORTAL_URL,
  applyConfirmedBaladyChanges,
  baladySyncEventPayload,
  buildBaladySyncReview,
  mapBaladyStatusText,
  parseBaladySessionPaste,
} from "../features/government-transactions/balady-sync-core.mjs";

// Synthetic data only — no real request numbers, owners or credentials.
const tx = (overrides = {}) => ({
  id: "tx-1",
  organization_id: "org-a",
  user_id: "user-1",
  project_id: null,
  assignee_id: null,
  type: "building_license",
  authority: "balady",
  status: "in_office",
  request_number: "900000101",
  owner_name: "مالك تجريبي",
  received_date: null,
  status_changed_at: "2026-12-28T09:00:00+03:00",
  deadline_at: null,
  external_url: null,
  notes: null,
  created_at: "2026-12-20T09:00:00+03:00",
  updated_at: "2026-12-28T09:00:00+03:00",
  ...overrides,
});

test("common Balady wordings map to the six pipeline statuses", () => {
  const cases = [
    ["مرسلة للمكتب", "sent_to_office"],
    ["بانتظار قبول المكتب", "sent_to_office"],
    ["داخل المكتب", "in_office"],
    ["قيد الدراسة لدى المكتب الهندسي", "in_office"],
    ["عند الأمانة", "at_municipality"],
    ["قيد الدراسة لدى الأمانة", "at_municipality"],
    ["معتمدة بانتظار السداد", "approved_awaiting_payment"],
    ["بانتظار سداد الفاتورة", "approved_awaiting_payment"],
    ["منجزة", "completed"],
    ["منتهي", "completed"], // Balady Business badge, owner-confirmed 2026-12-30
    ["منتهية", "completed"],
    ["تم إنجاز الطلب", "completed"],
    ["تم إرسال الطلب إلى المكتب الهندسي", "sent_to_office"], // observed badge wording
    ["تم إصدار الرخصة", "completed"],
    ["معادة للمكتب", "returned"],
    ["أعيدت للمكتب", "returned"],
  ];
  for (const [text, status] of cases) {
    assert.equal(mapBaladyStatusText(text)?.status, status, text);
  }
});

test("all 48 real Balady Business wordings map, none unknown", () => {
  // Owner export 2026-12-30: 48 distinct statuses over 2,465 requests,
  // owner decision «اضف كل الحالات الظاهرة بالملفات». Statuses only —
  // no request numbers or names from the export live in this repo.
  const expected = {
    completed: ["منتهى", "مكتمل", "الطلب مكتمل", "تم انجاز الطلب", "تم الإستلام"],
    cancelled: ["ملغى", "ملغي من الدفاع المدني", "تم الحل-مسحوب"],
    rejected: [
      "تم رفض الطلب من المكتب الهندسي", "تم رفض الطلب", "مرفوض",
      "الطلب مرفوض", "تم الرفض", "تعذر انجاز الطلب",
    ],
    returned: [
      "معاد للمكتب الهندسي من الامانة", "معاد للمكتب الهندسي من شركة الفحص",
      "معاد للتعديل-المكتب الهندسي",
      "رفض أولي - يرجى الإطلاع على التفاصيل في بوابة سلامة",
      "مهلة تصحيحية", "المستفيد",
    ],
    sent_to_office: [
      "تم إرسال الطلب إلى المكتب الهندسي", "اعادة اختيار المكتب الهندسي",
      "في إنتظار الإستلام", // owner-confirmed: awaiting office receipt
    ],
    in_office: [
      "مستلم من المكتب الهندسي", "بانتظار مراجعة المكتب الهندسي",
      "فى انتظار مراجعة المكتب الهندسى", "المكتب الهندسي مرحلة التعاقدات",
      "مشرف إضافة وتعديل مكونات", "مشرف إدخال بيانات رخصة قديمة", "تحت الاجراء",
    ],
    at_municipality: [
      "الطلب لدى مهندس الرخص الإنشائية", "الطلب لدى مهندس شهادات الاشغال",
      "الطلب لدى استقبال شهادات الاشغال", "بانتظار اعتماد البلدية",
      "بانتظار موافقة البلدية/الامانة", "في انتظار الاعتماد",
      "بانتظار نتائج التفتيش",
      "في إنتظار الكشف - يرجى الإطلاع على التفاصيل في بوابة سلامة",
    ],
    approved_awaiting_payment: [
      "بانتظار الدفع", "بإنتظار الدفع", "بانتظار اتمام عملية الدفع",
      "تمت الموافقة", "معتمد", "الموافقة المبدئية سارية",
      "بانتظار اصدار الصكوك", "بانتظار اصدار الهوية العقارية",
      "بانتظار اصدار وثيقة التأمين",
    ],
    draft: ["مسودة"],
  };
  let total = 0;
  for (const [status, wordings] of Object.entries(expected)) {
    for (const text of wordings) {
      total += 1;
      assert.equal(mapBaladyStatusText(text)?.status, status, text);
    }
  }
  assert.equal(total, 48);
  // A NEW wording outside the dictionary is still never guessed.
  assert.equal(mapBaladyStatusText("في مرحلة التدقيق الميداني"), null);
});

test("prefixed request numbers (LMS/LSS merge-split) parse and match", () => {
  const parsed = parseBaladySessionPaste("LMS-0000001\tمنتهى\nLSS-0000002\tملغى");
  assert.deepEqual(
    parsed.entries.map((e) => [e.requestNumber, e.mappedStatus]),
    [["LMS-0000001", "completed"], ["LSS-0000002", "cancelled"]],
  );
  const review = buildBaladySyncReview(parsed, [
    tx({ id: "tx-lms", request_number: "LMS-0000001", status: "in_office" }),
    tx({ id: "tx-lss", request_number: "lss-0000002", status: "in_office" }),
  ], "org-a");
  assert.deepEqual(review.map((i) => i.kind), ["changed", "changed"]);
});

test("ambiguous or unknown statuses are never guessed", () => {
  for (const text of ["قيد الدراسة", "قيد المراجعة", "جاري العمل", "جديد", "في مرحلة التدقيق الميداني", "حالة غريبة", ""]) {
    assert.equal(mapBaladyStatusText(text), null, text);
  }
});

test("parser reads pasted text rows, Arabic-Indic digits and labelled statuses", () => {
  const paste = [
    "طلباتي",
    "900000101\tمعادة للمكتب",
    "٩٠٠٠٠٠١٠٢  الحالة: عند الأمانة",
    "رقم الطلب 900000103 — حالة الطلب: معتمدة بانتظار السداد",
    "صفحة 1 من 3 · 2026",
  ].join("\n");
  const { entries, conflicts } = parseBaladySessionPaste(paste);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(
    entries.map((e) => [e.requestNumber, e.mappedStatus]),
    [
      ["900000101", "returned"],
      ["900000102", "at_municipality"],
      ["900000103", "approved_awaiting_payment"],
    ],
  );
});

test("parser reads pasted HTML tables and exported CSV by header", () => {
  const html = `<table><tr><th>رقم الطلب</th><th>حالة الطلب</th></tr>
    <tr><td>900000101</td><td>داخل المكتب</td></tr>
    <tr><td>900000104</td><td>حالة غير مألوفة</td></tr></table>
    <script>alert(1)</script>`;
  const fromHtml = parseBaladySessionPaste(html);
  assert.deepEqual(
    fromHtml.entries.map((e) => [e.requestNumber, e.mappedStatus]),
    [["900000101", "in_office"], ["900000104", null]],
  );
  assert.equal(fromHtml.entries[1].rawStatus, "حالة غير مألوفة");

  const csv = "رقم الطلب,حالة الطلب,الأمانة\n900000105,منجزة,جدة\n900000106,قيد الدراسة,جدة";
  const fromCsv = parseBaladySessionPaste(csv);
  assert.deepEqual(
    fromCsv.entries.map((e) => [e.requestNumber, e.mappedStatus]),
    [["900000105", "completed"], ["900000106", null]],
  );
});

test("two statuses for one number merge into one dual entry, both kept", () => {
  const { entries, conflicts } = parseBaladySessionPaste(
    "900000101\tداخل المكتب\n900000101\tمعادة للمكتب",
  );
  assert.equal(entries.length, 1);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].requestNumber, "900000101");
});

test("review matches own-organization Balady transactions by number only", () => {
  const transactions = [
    tx(), // 900000101 in_office -> changed to returned
    tx({ id: "tx-2", request_number: "900000102", status: "at_municipality", last_movement_text: "عند الأمانة" }), // unchanged
    tx({ id: "tx-3", request_number: "900000103", status: "in_office" }), // unknown status
    tx({ id: "tx-4", organization_id: "org-b", request_number: "900000104" }), // other org
    tx({ id: "tx-5", authority: "chamber", request_number: "900000105" }), // not Balady
  ];
  const parsed = parseBaladySessionPaste([
    "900000101\tمعادة للمكتب",
    "900000102\tعند الأمانة",
    "900000103\tقيد الدراسة",
    "900000104\tمنجزة",
    "900000105\tمنجزة",
    "900000199\tمنجزة",
  ].join("\n"));
  const review = buildBaladySyncReview(parsed, transactions, "org-a");
  const kindByNumber = Object.fromEntries(review.map((i) => [i.requestNumber, i.kind]));
  assert.deepEqual(kindByNumber, {
    "900000101": "changed",
    "900000102": "unchanged",
    "900000103": "unknown_status",
    "900000104": "new_transaction", // other org: never matched
    "900000105": "new_transaction",
    "900000199": "new_transaction",
  });
  const changed = review.find((i) => i.kind === "changed");
  assert.equal(changed.currentStatus, "in_office");
  assert.equal(changed.mappedStatus, "returned");
  assert.equal(changed.transactionId, "tx-1");
  // No organization -> nothing matched, nothing shown.
  assert.ok(buildBaladySyncReview(parsed, transactions, null)
    .every((i) => i.transactionId === null));
});

test("nothing saves before explicit per-item confirmation", async () => {
  const transactions = [
    tx(),
    tx({ id: "tx-2", request_number: "900000102", status: "in_office" }),
  ];
  const parsed = parseBaladySessionPaste("900000101\tمعادة للمكتب\n900000102\tعند الأمانة");
  const review = buildBaladySyncReview(parsed, transactions, "org-a");
  assert.equal(review.filter((i) => i.kind === "changed").length, 2);

  const saved = [];
  const saver = async (item) => { saved.push(item.id); };

  // Parsing/matching alone, no decisions, and reject-all: zero saves.
  await applyConfirmedBaladyChanges(review, {}, saver);
  await applyConfirmedBaladyChanges(review, { "900000101": "reject", "900000102": "reject" }, saver);
  assert.deepEqual(saved, []);

  // Confirming one item saves exactly that one.
  const result = await applyConfirmedBaladyChanges(review, { "900000102": "confirm" }, saver);
  assert.deepEqual(saved, ["900000102"]);
  assert.deepEqual(result.saved, ["900000102"]);
  assert.ok(result.skipped.includes("900000101"));
});

test("confirmed-save failures are reported per item, others still save", async () => {
  const review = [
    { id: "1", requestNumber: "900000101", kind: "changed" },
    { id: "2", requestNumber: "900000102", kind: "changed" },
    { id: "3", requestNumber: "900000103", kind: "unknown_status" },
  ];
  const result = await applyConfirmedBaladyChanges(
    review,
    { 1: "confirm", 2: "confirm", 3: "confirm" },
    async (item) => { if (item.id === "1") throw new Error("رفض RLS"); },
  );
  assert.deepEqual(result.saved, ["2"]);
  assert.equal(result.failures.length, 1);
  assert.match(result.failures[0].message, /RLS/);
  assert.ok(result.skipped.includes("3"), "unknown status never saves even if confirmed");
});

test("sync surface asks for no credentials and fetches nothing", async () => {
  assert.equal(BALADY_PORTAL_URL, "https://business.balady.gov.sa/");
  const core = await readFile(
    new URL("../features/government-transactions/balady-sync-core.mjs", import.meta.url),
    "utf8",
  );
  const executable = core.replace(/\/\/[^^\n]*/g, "");
  assert.doesNotMatch(executable, /fetch\(|XMLHttpRequest|password|setInterval|cron/i);
  const view = await readFile(
    new URL("../features/government-transactions/government-transactions-view.tsx", import.meta.url),
    "utf8",
  );
  assert.match(view, /تحديث من بلدي/);
  // Owner decision: the old bookmarklet/paste explanation block is gone
  // from the web UI; the Chrome extension is the only displayed path.
  assert.doesNotMatch(view, /Same-Origin|مساعد بلدي التلقائي|جسر اللصق|انسخ كود المساعد/);
  assert.match(view, /لا يُحفظ أي شيء قبل تأكيدك/);
  assert.match(view, /حفظ المؤكد فقط/);
  assert.doesNotMatch(view, /type="password"/);
});

test("«لا يوجد إجراءات» is never a status; known + actions row merges to one saveable item", () => {
  const parsed = parseBaladySessionPaste([
    "900000301\tلا يوجد إجراءات",
    "900000301\tمنتهي\tإصدار ترخيص سكن جماعي\tشركة تجريبية للمقاولات\tجازان\t2026-12-29",
    "900000302\tلا توجد إجراءات",
    "900000303\tلا يوجد إجراء",
  ].join("\n"));
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.entries[0].mappedStatus, "completed");
  const review = buildBaladySyncReview(parsed, [], "org-a");
  assert.equal(review[0].kind, "new_transaction");
  assert.equal(review[0].serviceName, "إصدار ترخيص سكن جماعي");
  assert.equal(review[0].beneficiaryName, "شركة تجريبية للمقاولات");
  assert.equal(review[0].city, "جازان");
  assert.equal(review[0].requestDate, "2026-12-29");
  assert.equal(review[0].derivedType, "building_license");
  assert.ok(review[0].fieldChanges.every((c) => c.isNew));
});

test("dual statuses show both, save on confirm, and record both in the event payload", async () => {
  const parsed = parseBaladySessionPaste(
    "900000304\tداخل المكتب\n900000304\tمعادة للمكتب",
  );
  const review = buildBaladySyncReview(parsed, [
    tx({ id: "tx-dual", request_number: "900000304", status: "in_office" }),
  ], "org-a");
  assert.equal(review[0].kind, "dual_status");
  assert.deepEqual(review[0].statuses.map((st) => st.rawStatus),
    ["داخل المكتب", "معادة للمكتب"]);
  assert.equal(review[0].mappedStatus, "returned"); // last is current
  const saved = [];
  await applyConfirmedBaladyChanges(review, { "900000304": "confirm" },
    async (item) => { saved.push(item.id); });
  assert.deepEqual(saved, ["900000304"]);
  const payload = baladySyncEventPayload(review[0]);
  assert.match(payload.summary, /داخل المكتب/);
  assert.match(payload.summary, /معادة للمكتب/);
  assert.equal(payload.metadata.balady_statuses.length, 2);
});

test("duplicate number in OUR data is its own kind, distinct from dual Balady statuses", () => {
  const parsed = parseBaladySessionPaste("900000305\tمنتهي");
  const review = buildBaladySyncReview(parsed, [
    tx({ id: "tx-a", request_number: "900000305" }),
    tx({ id: "tx-b", request_number: "900000305" }),
  ], "org-a");
  assert.equal(review[0].kind, "duplicate_ours");
  assert.equal(review[0].duplicateCount, 2);
});

test("Balady export CSV columns parse into fields with export date format", () => {
  const csv = "رقم الطلب,الخدمةالمرتبط بها الطلب,المدينة, اسم المستفيد,حالة الطلب,تاريخ الطلب\n"
    + "900000306,إصدار ترخيص سكن جماعى للإفراد,جازان,شركة تجريبية للمقاولات,منتهى,29/12/2026 2:37:18 م";
  const { entries } = parseBaladySessionPaste(csv);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].mappedStatus, "completed");
  assert.equal(entries[0].city, "جازان");
  assert.equal(entries[0].beneficiaryName, "شركة تجريبية للمقاولات");
  assert.equal(entries[0].requestDate, "2026-12-29");
});

test("Balady export XLSX flattens to the same review fields", async () => {
  const { baladyXlsxToCsv } = await import(
    "../features/government-transactions/balady-xlsx-core.mjs"
  );
  const { buildStoreZip } = await import(
    "../features/government-transactions/balady-extension-core.mjs"
  );
  const shared = `<?xml version="1.0"?><sst>`
    + ["رقم الطلب", "الخدمةالمرتبط بها الطلب", "المدينة", "اسم المستفيد",
      "حالة الطلب", "تاريخ الطلب", "900000307", "إصدار ترخيص تجريبي",
      "جازان", "شركة تجريبية للمقاولات", "منتهى", "29/12/2026 2:37:18 م"]
      .map((t) => `<si><t>${t}</t></si>`).join("") + "</sst>";
  const sheet = `<?xml version="1.0"?><worksheet><sheetData>`
    + `<row>${[0, 1, 2, 3, 4, 5].map((i) =>
      `<c r="${"ABCDEF"[i]}1" t="s"><v>${i}</v></c>`).join("")}</row>`
    + `<row>${[6, 7, 8, 9, 10, 11].map((i) =>
      `<c r="${"ABCDEF"[i - 6]}2" t="s"><v>${i}</v></c>`).join("")}</row>`
    + "</sheetData></worksheet>";
  const zip = buildStoreZip([
    { name: "xl/sharedStrings.xml", data: shared },
    { name: "xl/worksheets/sheet1.xml", data: sheet },
  ]);
  const csv = await baladyXlsxToCsv(zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength));
  const { entries } = parseBaladySessionPaste(csv);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].requestNumber, "900000307");
  assert.equal(entries[0].mappedStatus, "completed");
  assert.equal(entries[0].beneficiaryName, "شركة تجريبية للمقاولات");
  assert.equal(entries[0].requestDate, "2026-12-29");
});

test("same mapped value collapses; service wording is not a second status", () => {
  const parsed = parseBaladySessionPaste([
    "900000401\tمنتهى\tإصدار شهادة تجريبية لمبنى طلب خدمة مؤسسة تجريبية بلدية حي تجريبي 2027-01-05\tمؤسسة تجريبية\tحي تجريبي\t2027-01-05\tإصدار شهادة تجريبية لمبنى",
    "900000401\tتم الإنجاز",
    "900000401\tإصدار شهادة تجريبية لمبنى",
  ].join("\n"));
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.conflicts.length, 0);
  const review = buildBaladySyncReview(parsed, [], "org-a");
  assert.equal(review[0].kind, "new_transaction");
  assert.equal(review[0].serviceName, "إصدار شهادة تجريبية لمبنى");
  assert.equal(review[0].lastMovementText, "تم الإنجاز");
  assert.equal(review[0].lastMovementDate, null);
});

test("auto-sync saves the clean batch, exceptions wait, summary counts", async () => {
  const { applyBaladyAutoSync, planBaladySyncUndo } = await import(
    "../features/government-transactions/balady-sync-core.mjs"
  );
  const parsed = parseBaladySessionPaste([
    "900000411\tمنتهى\tإصدار ترخيص تجريبي\tشركة تجريبية للمقاولات\tجازان\t2027-01-01", // new -> auto create
    "900000412\tمعادة للمكتب", // existing changed -> auto update
    "900000413\tداخل المكتب", // unchanged
    "900000414\tحالة مخترعة جديدة", // unknown -> exception
    "900000415\tداخل المكتب",
    "900000415\tمعادة للمكتب", // true dual -> exception
    "900000416\tمنتهى", // duplicate ours -> exception
    "900000417\tمنتهى", // new, no beneficiary/service -> exception
  ].join("\n"));
  const review = buildBaladySyncReview(parsed, [
    tx({ id: "tx-412", request_number: "900000412", status: "in_office" }),
    tx({ id: "tx-413", request_number: "900000413", status: "in_office", last_movement_text: "داخل المكتب" }),
    tx({ id: "tx-415", request_number: "900000415", status: "in_office" }),
    tx({ id: "tx-416a", request_number: "900000416", status: "in_office" }),
    tx({ id: "tx-416b", request_number: "900000416", status: "in_office" }),
  ], "org-a");
  const savedItems = [];
  const result = await applyBaladyAutoSync(review, async (item) => {
    savedItems.push(item.requestNumber);
    return {
      transactionId: item.transactionId ?? `new-${item.requestNumber}`,
      created: item.kind === "new_transaction",
      before: item.kind === "changed" ? { status: item.currentStatus } : null,
    };
  });
  assert.deepEqual(savedItems.sort(), ["900000411", "900000412"]);
  assert.deepEqual(result.summary, { created: 1, updated: 1, unchanged: 1, exceptions: 4 });
  assert.deepEqual(
    result.exceptions.map((i) => i.requestNumber).sort(),
    ["900000414", "900000415", "900000416", "900000417"],
  );
  assert.ok(result.exceptions.every((i) => i.exceptionReason));
  const undo = planBaladySyncUndo(result.saved);
  assert.deepEqual(undo.actions.map((a) => a.type), ["restore", "delete_created"]);
  assert.equal(undo.unrecoverable.length, 0);
});
