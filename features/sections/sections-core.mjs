// Shared pure core for the clients / content / knowledge / finance /
// activity sections. The web app implements these rules inline in
// app/page.tsx, features/finance/finance-view.tsx,
// features/activity/activity-view.tsx and lib/events/activity-service.ts;
// this module mirrors them exactly so the mobile screens behave the same
// (same labels, filters, summaries, activity titles and notification
// rules) instead of a reduced variant. No I/O, no tenant data.

export const CLIENT_STATUSES = ["Lead", "Active", "Inactive", "Completed"];
export const CLIENT_STATUS_LABELS = { Lead: "عميل محتمل", Active: "نشط", Inactive: "غير نشط", Completed: "مكتمل" };

export const CONTENT_STATUSES = ["Idea", "Draft", "Recording", "Editing", "Scheduled", "Published"];
export const CONTENT_STATUS_LABELS = { Idea: "فكرة", Draft: "مسودة", Recording: "تصوير", Editing: "مونتاج", Scheduled: "مجدول", Published: "منشور" };
export const CONTENT_PLATFORMS = ["TikTok", "Instagram", "YouTube", "Facebook", "LinkedIn", "X"];
export const CONTENT_PLATFORM_LABELS = { TikTok: "TikTok", Instagram: "Instagram", YouTube: "YouTube", Facebook: "Facebook", LinkedIn: "LinkedIn", X: "X" };

export const KNOWLEDGE_TYPES = ["Note", "Idea", "Reference", "Template"];
export const KNOWLEDGE_TYPE_LABELS = { Note: "ملاحظة", Idea: "فكرة", Reference: "مرجع", Template: "قالب" };

export const FINANCE_TYPES = ["Income", "Expense"];
export const FINANCE_TYPE_LABELS = { Income: "دخل", Expense: "مصروف" };
export const FINANCE_STATUSES = ["Paid", "Pending", "Cancelled"];
export const FINANCE_STATUS_LABELS = { Pending: "معلّق", Paid: "مدفوع", Cancelled: "ملغي" };

export const ACTIVITY_MODULES = ["projects", "tasks", "clients", "content", "knowledge", "finance", "system"];
export const ACTIVITY_MODULE_LABELS = { projects: "المشاريع", tasks: "المهام", clients: "العملاء", content: "المحتوى", knowledge: "المعرفة", finance: "المالية", system: "النظام" };
export const ACTIVITY_ACTION_LABELS = { created: "إنشاء", updated: "تحديث", deleted: "حذف", completed: "اكتمال", paid: "دفع", published: "نشر" };

const includesQuery = (values, query) => {
  const q = String(query ?? "").trim().toLowerCase();
  return !q || values.some((value) => (value ?? "").toLowerCase().includes(q));
};

// --- Filters: field-for-field the web predicates -------------------------

export function filterClients(clients, { query = "", status = "All" } = {}) {
  return clients.filter((c) =>
    includesQuery([c.name, c.company, c.email, c.phone, c.source], query) &&
    (status === "All" || c.status === status));
}

export function filterContent(items, { query = "", status = "All", platform = "All" } = {}) {
  return items.filter((item) =>
    includesQuery([item.title, item.hook, item.script, item.cta, item.hashtags, item.notes], query) &&
    (status === "All" || item.status === status) &&
    (platform === "All" || item.platform === platform));
}

export function filterKnowledge(items, { query = "", type = "All", favoriteOnly = false } = {}) {
  return items.filter((item) =>
    includesQuery([item.title, item.content, item.tags], query) &&
    (type === "All" || item.type === type) &&
    (!favoriteOnly || item.is_favorite));
}

export function filterFinance(items, { query = "", type = "All" } = {}) {
  return items.filter((item) =>
    (type === "All" || item.type === type) &&
    includesQuery([item.description, item.category, item.notes], query));
}

export function filterActivity(events, { query = "", module = "all" } = {}) {
  return events.filter((event) =>
    (module === "all" || event.module === module) &&
    includesQuery([event.title, event.description, ACTIVITY_MODULE_LABELS[event.module]], query));
}

// --- Summaries: the same counters the web headers show -------------------

export function clientSummary(clients) {
  return {
    total: clients.length,
    leads: clients.filter((c) => c.status === "Lead").length,
    active: clients.filter((c) => c.status === "Active").length,
    completed: clients.filter((c) => c.status === "Completed").length,
    inactive: clients.filter((c) => c.status === "Inactive").length,
  };
}

export function contentSummary(items) {
  return {
    total: items.length,
    ideas: items.filter((i) => i.status === "Idea").length,
    inProduction: items.filter((i) => ["Draft", "Recording", "Editing"].includes(i.status)).length,
    scheduled: items.filter((i) => i.status === "Scheduled").length,
    published: items.filter((i) => i.status === "Published").length,
  };
}

export function knowledgeSummary(items) {
  return {
    total: items.length,
    notes: items.filter((i) => i.type === "Note").length,
    ideas: items.filter((i) => i.type === "Idea").length,
    references: items.filter((i) => i.type === "Reference").length,
    favorites: items.filter((i) => i.is_favorite).length,
  };
}

// Finance metrics exactly as features/finance/finance-view.tsx: primary
// currency is SAR when present, otherwise the most frequent; only Paid
// rows in that currency count; monthly bars cover the last 6 months;
// recent is the latest 5 by transaction_date; top categories are the
// highest Paid expense categories (max 5).
export function financeSummary(items, now = new Date()) {
  const counts = new Map();
  items.forEach((item) => counts.set(item.currency, (counts.get(item.currency) ?? 0) + 1));
  const primaryCurrency = counts.has("SAR")
    ? "SAR"
    : [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "SAR";
  const currencies = [...new Set(items.map((item) => item.currency))];
  const primaryPaid = items.filter((item) => item.status === "Paid" && item.currency === primaryCurrency);
  const income = primaryPaid.filter((item) => item.type === "Income").reduce((sum, item) => sum + Number(item.amount), 0);
  const expense = primaryPaid.filter((item) => item.type === "Expense").reduce((sum, item) => sum + Number(item.amount), 0);
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const monthItems = items.filter((item) => {
      const itemDate = new Date(item.transaction_date);
      return item.status === "Paid" && item.currency === primaryCurrency &&
        itemDate.getMonth() === date.getMonth() && itemDate.getFullYear() === date.getFullYear();
    });
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      income: monthItems.filter((item) => item.type === "Income").reduce((sum, item) => sum + Number(item.amount), 0),
      expense: monthItems.filter((item) => item.type === "Expense").reduce((sum, item) => sum + Number(item.amount), 0),
    };
  });
  const categoryTotals = new Map();
  primaryPaid.filter((item) => item.type === "Expense")
    .forEach((item) => categoryTotals.set(item.category, (categoryTotals.get(item.category) ?? 0) + Number(item.amount)));
  const topCategories = [...categoryTotals.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([category, amount]) => ({ category, amount }));
  const recent = [...items].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)).slice(0, 5);
  return {
    primaryCurrency,
    otherCurrencies: currencies.filter((currency) => currency !== primaryCurrency),
    income,
    expense,
    net: income - expense,
    count: items.length,
    monthly,
    maxMonthly: Math.max(1, ...monthly.flatMap((month) => [month.income, month.expense])),
    topCategories,
    maxCategory: Math.max(1, ...topCategories.map((entry) => entry.amount)),
    recent,
  };
}

// --- Activity timeline ----------------------------------------------------

export function groupActivityByDay(events, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  const map = new Map();
  events.forEach((event) => {
    const key = event.created_at.slice(0, 10);
    map.set(key, [...(map.get(key) ?? []), event]);
  });
  return [...map.entries()].map(([key, items]) => ({
    key,
    label: key === today ? "اليوم" : key === yesterday ? "أمس"
      : new Intl.DateTimeFormat("ar-SA", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${key}T00:00:00`)),
    items,
  }));
}

export function activityRelativeTime(value, now = Date.now()) {
  const diff = now - new Date(value).getTime();
  const min = Math.max(0, Math.floor(diff / 60000));
  if (min < 1) return "الآن";
  if (min < 60) return `منذ ${min} د`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `منذ ${hours} س`;
  return new Intl.DateTimeFormat("ar-SA", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

// --- Input normalization + validation (web form rules) --------------------

export const nullableText = (value) => {
  const text = String(value ?? "").trim();
  return text ? text : null;
};

export function isValidDateValue(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const dateValue = (value) => (isValidDateValue(String(value ?? "").trim()) ? String(value).trim() : null);

export function normalizeClientInput(raw) {
  const input = {
    name: String(raw.name ?? "").trim(),
    company: nullableText(raw.company),
    email: nullableText(raw.email),
    phone: nullableText(raw.phone),
    status: CLIENT_STATUSES.includes(raw.status) ? raw.status : "Lead",
    source: nullableText(raw.source),
    next_follow_up: raw.next_follow_up ? dateValue(raw.next_follow_up) : null,
    notes: nullableText(raw.notes),
  };
  if (!input.name) throw new Error("اسم العميل مطلوب.");
  if (raw.next_follow_up && !input.next_follow_up) throw new Error("موعد المتابعة يجب أن يكون بصيغة YYYY-MM-DD.");
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new Error("البريد الإلكتروني غير صالح.");
  return input;
}

export function normalizeContentInput(raw) {
  const input = {
    title: String(raw.title ?? "").trim(),
    hook: nullableText(raw.hook),
    script: nullableText(raw.script),
    cta: nullableText(raw.cta),
    hashtags: nullableText(raw.hashtags),
    platform: CONTENT_PLATFORMS.includes(raw.platform) ? raw.platform : "TikTok",
    status: CONTENT_STATUSES.includes(raw.status) ? raw.status : "Idea",
    publish_date: raw.publish_date ? dateValue(raw.publish_date) : null,
    project_id: nullableText(raw.project_id),
    client_id: nullableText(raw.client_id),
    notes: nullableText(raw.notes),
  };
  if (!input.title) throw new Error("عنوان المحتوى مطلوب.");
  if (raw.publish_date && !input.publish_date) throw new Error("موعد النشر يجب أن يكون بصيغة YYYY-MM-DD.");
  return input;
}

export function normalizeKnowledgeInput(raw) {
  const input = {
    title: String(raw.title ?? "").trim(),
    content: nullableText(raw.content),
    type: KNOWLEDGE_TYPES.includes(raw.type) ? raw.type : "Note",
    tags: nullableText(raw.tags),
    is_favorite: Boolean(raw.is_favorite),
  };
  if (!input.title) throw new Error("عنوان عنصر المعرفة مطلوب.");
  return input;
}

export function normalizeFinanceInput(raw) {
  const amount = Number(raw.amount);
  const input = {
    type: FINANCE_TYPES.includes(raw.type) ? raw.type : "Expense",
    category: String(raw.category ?? "").trim() || "General",
    description: String(raw.description ?? "").trim(),
    amount,
    currency: String(raw.currency ?? "SAR").trim().toUpperCase() || "SAR",
    status: FINANCE_STATUSES.includes(raw.status) ? raw.status : "Paid",
    transaction_date: dateValue(raw.transaction_date),
    project_id: nullableText(raw.project_id),
    client_id: nullableText(raw.client_id),
    notes: nullableText(raw.notes),
  };
  if (!input.description) throw new Error("وصف المعاملة مطلوب.");
  if (!Number.isFinite(amount) || amount < 0) throw new Error("المبلغ يجب أن يكون رقمًا لا يقل عن صفر.");
  if (!input.transaction_date) throw new Error("تاريخ المعاملة مطلوب بصيغة YYYY-MM-DD.");
  if (!/^[A-Z]{3}$/.test(input.currency)) throw new Error("العملة يجب أن تكون رمزًا من ثلاثة أحرف مثل SAR.");
  return input;
}

// --- Activity + notification parity (lib/events/activity-service.ts) -----

// Same Arabic titles/descriptions the web writes, so the activity log and
// notifications read identically whichever surface created the row.
export function sectionActivity(module, input, current) {
  if (module === "clients") {
    return {
      action: current ? "updated" : "created",
      title: current ? `تم تحديث العميل: ${input.name}` : `تمت إضافة عميل جديد: ${input.name}`,
      description: input.company ?? null,
    };
  }
  if (module === "content") {
    const published = input.status === "Published" && current?.status !== "Published";
    return {
      action: published ? "published" : current ? "updated" : "created",
      title: published ? `تم نشر المحتوى: ${input.title}` : current ? `تم تحديث المحتوى: ${input.title}` : `تم إنشاء محتوى جديد: ${input.title}`,
      description: input.platform,
    };
  }
  if (module === "knowledge") {
    return {
      action: current ? "updated" : "created",
      title: current ? `تم تحديث المعرفة: ${input.title}` : `تمت إضافة عنصر معرفة: ${input.title}`,
      description: input.type,
    };
  }
  if (module === "finance") {
    const paid = input.status === "Paid" && current?.status !== "Paid";
    return {
      action: paid ? "paid" : current ? "updated" : "created",
      title: paid ? `تم تسجيل دفعة: ${input.description}` : current ? `تم تحديث المعاملة: ${input.description}` : `تم إنشاء معاملة مالية: ${input.description}`,
      description: `${input.type} · ${input.amount} ${input.currency}`,
    };
  }
  throw new Error(`Unknown section module: ${module}`);
}

export function sectionDeleteActivity(module, item) {
  const titles = {
    clients: `تم حذف العميل: ${item.name}`,
    content: `تم حذف المحتوى: ${item.title}`,
    knowledge: `تم حذف عنصر المعرفة: ${item.title}`,
    finance: `تم حذف المعاملة: ${item.description}`,
  };
  if (!titles[module]) throw new Error(`Unknown section module: ${module}`);
  return { action: "deleted", title: titles[module], description: null };
}

// Notification rule copied from lib/events/activity-service.ts.
export function notificationRule({ module, action, description }) {
  if (action === "deleted") return { priority: "medium", message: description ?? "تم حذف عنصر من النظام." };
  if (module === "tasks" && action === "completed") return { priority: "info", message: description ?? "اكتملت مهمة." };
  if (module === "finance" && action === "paid") return { priority: "info", message: description ?? "تم تسجيل دفعة." };
  if (module === "content" && action === "published") return { priority: "info", message: description ?? "تم نشر محتوى." };
  if (action === "created") return { priority: "info", message: description ?? null };
  return null;
}
