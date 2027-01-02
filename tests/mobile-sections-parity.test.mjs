import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  activityRelativeTime,
  clientSummary,
  contentSummary,
  filterActivity,
  filterClients,
  filterContent,
  filterFinance,
  filterKnowledge,
  financeSummary,
  groupActivityByDay,
  knowledgeSummary,
  normalizeClientInput,
  normalizeContentInput,
  normalizeFinanceInput,
  normalizeKnowledgeInput,
  notificationRule,
  sectionActivity,
  sectionDeleteActivity,
} from "../features/sections/sections-core.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");

// Synthetic rows only — no real tenant data.
const client = (over) => ({
  id: "c1", user_id: "u1", name: "عميل تجريبي", company: "شركة تجريبية", status: "Active",
  email: "demo@example.com", phone: "0500000000", source: "إحالة", next_follow_up: null,
  notes: null, created_at: "2027-01-01T00:00:00Z", updated_at: "2027-01-01T00:00:00Z", ...over,
});
const content = (over) => ({
  id: "k1", user_id: "u1", project_id: null, client_id: null, title: "محتوى تجريبي",
  hook: "بداية", script: "نص", cta: null, hashtags: "#تجريبي", platform: "TikTok",
  status: "Idea", publish_date: null, notes: null,
  created_at: "2027-01-01T00:00:00Z", updated_at: "2027-01-01T00:00:00Z", ...over,
});
const knowledge = (over) => ({
  id: "n1", user_id: "u1", title: "ملاحظة تجريبية", content: "محتوى", type: "Note",
  tags: "وسم", is_favorite: false,
  created_at: "2027-01-01T00:00:00Z", updated_at: "2027-01-01T00:00:00Z", ...over,
});
const finance = (over) => ({
  id: "f1", user_id: "u1", project_id: null, client_id: null, type: "Income",
  category: "تصميم", description: "دفعة تجريبية", amount: 1000, currency: "SAR",
  status: "Paid", transaction_date: "2027-01-01", notes: null,
  created_at: "2027-01-01T00:00:00Z", updated_at: "2027-01-01T00:00:00Z", ...over,
});
const event = (over) => ({
  id: "a1", user_id: "u1", module: "clients", action: "created", entity_id: "c1",
  title: "تمت إضافة عميل جديد: عميل تجريبي", description: null, metadata: {},
  created_at: "2027-01-02T10:00:00Z", ...over,
});

test("clients: web filter fields, status filter and summary counters", () => {
  const rows = [client(), client({ id: "c2", name: "آخر", company: null, status: "Lead", email: null, phone: null, source: null })];
  assert.equal(filterClients(rows, { query: "example.com" }).length, 1);
  assert.equal(filterClients(rows, { query: "إحالة" })[0].id, "c1");
  assert.equal(filterClients(rows, { status: "Lead" })[0].id, "c2");
  assert.deepEqual(clientSummary(rows), { total: 2, leads: 1, active: 1, completed: 0, inactive: 0 });
});

test("content: search across hook/script/hashtags, status + platform filters, summary", () => {
  const rows = [
    content(),
    content({ id: "k2", title: "منشور", status: "Published", platform: "Instagram", hook: null, script: null, hashtags: null }),
    content({ id: "k3", title: "مجدول", status: "Scheduled", hook: null, script: "سيناريو خاص", hashtags: null }),
  ];
  assert.equal(filterContent(rows, { query: "سيناريو" })[0].id, "k3");
  assert.equal(filterContent(rows, { platform: "Instagram" })[0].id, "k2");
  assert.equal(filterContent(rows, { status: "Idea" }).length, 1);
  assert.deepEqual(contentSummary(rows), { total: 3, ideas: 1, inProduction: 0, scheduled: 1, published: 1 });
});

test("knowledge: type + favorite filters and summary", () => {
  const rows = [knowledge(), knowledge({ id: "n2", type: "Reference", is_favorite: true, title: "مرجع" })];
  assert.equal(filterKnowledge(rows, { favoriteOnly: true })[0].id, "n2");
  assert.equal(filterKnowledge(rows, { type: "Note" }).length, 1);
  assert.equal(filterKnowledge(rows, { query: "وسم" }).length, 2);
  assert.deepEqual(knowledgeSummary(rows), { total: 2, notes: 1, ideas: 0, references: 1, favorites: 1 });
});

test("finance: primary currency, paid-only metrics, monthly, categories, recent", () => {
  const rows = [
    finance(),
    finance({ id: "f2", type: "Expense", category: "برامج", description: "اشتراك", amount: 300, transaction_date: "2027-01-02" }),
    finance({ id: "f3", type: "Expense", category: "برامج", description: "معلّق", amount: 999, status: "Pending", transaction_date: "2027-01-03" }),
    finance({ id: "f4", description: "عملة أخرى", amount: 500, currency: "USD", transaction_date: "2026-12-15" }),
    finance({ id: "f5", type: "Expense", category: "تسويق", description: "إعلان", amount: 100, transaction_date: "2026-12-20" }),
  ];
  const summary = financeSummary(rows, new Date(2027, 0, 15));
  assert.equal(summary.primaryCurrency, "SAR");
  assert.deepEqual(summary.otherCurrencies, ["USD"]);
  assert.equal(summary.income, 1000);
  assert.equal(summary.expense, 400);
  assert.equal(summary.net, 600);
  assert.equal(summary.count, 5);
  assert.equal(summary.monthly.length, 6);
  assert.deepEqual(summary.monthly.at(-1), { year: 2027, month: 0, income: 1000, expense: 300 });
  assert.deepEqual(summary.topCategories, [
    { category: "برامج", amount: 300 },
    { category: "تسويق", amount: 100 },
  ]);
  assert.equal(summary.recent[0].id, "f3");
  assert.equal(filterFinance(rows, { type: "Expense", query: "اشتراك" })[0].id, "f2");
});

test("finance: no SAR falls back to most frequent currency like web", () => {
  const rows = [finance({ currency: "USD" }), finance({ id: "f2", currency: "USD" }), finance({ id: "f3", currency: "EUR" })];
  assert.equal(financeSummary(rows).primaryCurrency, "USD");
  assert.equal(financeSummary([]).primaryCurrency, "SAR");
});

test("activity: module/search filter, day grouping, relative time", () => {
  const rows = [
    event(),
    event({ id: "a2", module: "finance", action: "paid", title: "تم تسجيل دفعة: تجريبية", created_at: "2027-01-01T09:00:00Z" }),
    event({ id: "a3", module: "system", title: "حدث نظام", created_at: "2026-12-30T09:00:00Z" }),
  ];
  assert.equal(filterActivity(rows, { module: "finance" })[0].id, "a2");
  assert.equal(filterActivity(rows, { query: "المالية" })[0].id, "a2");
  const grouped = groupActivityByDay(rows, new Date("2027-01-02T12:00:00Z"));
  assert.deepEqual(grouped.map((g) => g.label), ["اليوم", "أمس", grouped[2].label]);
  assert.equal(grouped[0].items[0].id, "a1");
  assert.equal(activityRelativeTime("2027-01-02T11:59:30Z", Date.parse("2027-01-02T12:00:00Z")), "الآن");
  assert.equal(activityRelativeTime("2027-01-02T11:30:00Z", Date.parse("2027-01-02T12:00:00Z")), "منذ 30 د");
  assert.equal(activityRelativeTime("2027-01-02T09:00:00Z", Date.parse("2027-01-02T12:00:00Z")), "منذ 3 س");
});

test("input normalization mirrors web forms and rejects invalid rows", () => {
  assert.deepEqual(normalizeClientInput({ name: "  عميل  ", company: " ", status: "Lead" }), {
    name: "عميل", company: null, email: null, phone: null, status: "Lead",
    source: null, next_follow_up: null, notes: null,
  });
  assert.throws(() => normalizeClientInput({ name: " " }), /اسم العميل مطلوب/);
  assert.throws(() => normalizeClientInput({ name: "عميل", email: "bad" }), /البريد/);
  assert.throws(() => normalizeClientInput({ name: "عميل", next_follow_up: "2027-02-30" }), /YYYY-MM-DD/);
  assert.equal(normalizeContentInput({ title: "عنوان" }).platform, "TikTok");
  assert.throws(() => normalizeContentInput({ title: "" }), /عنوان المحتوى/);
  assert.equal(normalizeKnowledgeInput({ title: "عنوان", is_favorite: true }).is_favorite, true);
  const fin = normalizeFinanceInput({ description: "دفعة", amount: "12.5", transaction_date: "2027-01-01", currency: "sar" });
  assert.equal(fin.amount, 12.5);
  assert.equal(fin.currency, "SAR");
  assert.equal(fin.category, "General");
  assert.throws(() => normalizeFinanceInput({ description: "دفعة", amount: -1, transaction_date: "2027-01-01" }), /المبلغ/);
  assert.throws(() => normalizeFinanceInput({ description: "دفعة", amount: 1, transaction_date: "01/01/2027" }), /YYYY-MM-DD/);
});

test("activity titles and notification rule match the web exactly", () => {
  assert.deepEqual(sectionActivity("clients", { name: "عميل", company: "شركة" }, null), {
    action: "created", title: "تمت إضافة عميل جديد: عميل", description: "شركة",
  });
  assert.equal(sectionActivity("content", { title: "فيديو", status: "Published", platform: "TikTok" }, { status: "Scheduled" }).action, "published");
  assert.equal(sectionActivity("content", { title: "فيديو", status: "Published", platform: "TikTok" }, { status: "Published" }).action, "updated");
  assert.equal(sectionActivity("finance", { description: "دفعة", status: "Paid", type: "Income", amount: 10, currency: "SAR" }, null).action, "paid");
  assert.equal(sectionDeleteActivity("knowledge", { title: "ملاحظة" }).title, "تم حذف عنصر المعرفة: ملاحظة");
  assert.deepEqual(notificationRule({ module: "finance", action: "paid", description: "x" }), { priority: "info", message: "x" });
  assert.deepEqual(notificationRule({ module: "clients", action: "deleted", description: null }), { priority: "medium", message: "تم حذف عنصر من النظام." });
  assert.equal(notificationRule({ module: "clients", action: "updated", description: null }), null);
});

test("mobile wiring: drawer, App screens, service boundaries", () => {
  const sections = read("mobile/src/navigation/sections.ts");
  for (const key of ["clients", "content", "knowledge", "finance", "activity"]) {
    assert.ok(sections.includes(`key: "${key}"`), key);
  }
  const app = read("mobile/App.tsx");
  for (const marker of ["ClientsScreen", "ContentScreen", "KnowledgeScreen", "FinanceScreen", "ActivityScreen"]) {
    assert.ok(app.includes(marker), marker);
  }
  const service = read("mobile/src/services/sections.ts");
  for (const marker of [
    'validateOrganizationContext(context, current ? "update" : "create")',
    'validateOrganizationContext(context, "delete")',
    "organization_id: context.organizationId",
    '.eq("organization_id", context.organizationId)',
    '.eq("user_id", context.userId)',
    "requireOrganizationRecord",
    "recordSectionActivity",
  ]) {
    assert.ok(service.includes(marker), marker);
  }
  // No invented tables or migrations: only the existing five tables.
  for (const table of ["clients", "content_items", "knowledge_items", "finance_transactions", "activity_events"]) {
    assert.ok(service.includes(`"${table}"`), table);
  }
});

test("screens expose full create/edit/delete, not read-only lists", () => {
  const expectations = {
    "mobile/src/features/sections/ClientsScreen.tsx": ["saveMobileClient", "deleteMobileClient", "next_follow_up", "filterClients", "clientSummary"],
    "mobile/src/features/sections/ContentScreen.tsx": ["saveMobileContent", "deleteMobileContent", "script", "hashtags", "filterContent"],
    "mobile/src/features/sections/KnowledgeScreen.tsx": ["saveMobileKnowledge", "deleteMobileKnowledge", "is_favorite", "favoriteOnly"],
    "mobile/src/features/sections/FinanceScreen.tsx": ["saveMobileFinance", "deleteMobileFinance", "financeSummary", "topCategories", "آخر 6 أشهر"],
    "mobile/src/features/sections/ActivityScreen.tsx": ["clearMobileActivity", "groupActivityByDay", "filterActivity", "onNavigate"],
  };
  for (const [path, markers] of Object.entries(expectations)) {
    const src = read(path);
    for (const marker of markers) assert.ok(src.includes(marker), `${path}: ${marker}`);
  }
});
