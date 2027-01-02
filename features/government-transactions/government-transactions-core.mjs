// Government transactions (Balady-style pipeline) — pure domain logic.
// No network, no credentials, no official Balady integration: manual entry,
// CSV import and a deep link the user pastes are the only inputs (Phase A).

export const TRANSACTION_TYPES = [
  "survey_decision", // قرار مساحي
  "building_license", // رخصة بناء
  "structural_license", // رخصة إنشائية
  "supervision", // إشراف
  "subdivision", // تجزئة
  "qualification", // تأهيل
  "other", // أخرى
];

export const TRANSACTION_TYPE_LABELS = {
  survey_decision: "قرار مساحي",
  building_license: "رخصة بناء",
  structural_license: "رخصة إنشائية",
  supervision: "إشراف",
  subdivision: "تجزئة",
  qualification: "تأهيل",
  other: "أخرى",
};

export const TRANSACTION_AUTHORITIES = [
  "balady", // بلدي
  "municipality", // أمانة
  "chamber", // غرفة
  "engineers_authority", // هيئة المهندسين
  "other", // أخرى
];

export const TRANSACTION_AUTHORITY_LABELS = {
  balady: "بلدي",
  municipality: "الأمانة",
  chamber: "الغرفة",
  engineers_authority: "هيئة المهندسين",
  other: "أخرى",
};

// Balady pipeline order (9 statuses since 2026-12-30, calibrated on the
// owner's real Balady Business export: 48 distinct wordings, all mapped
// in balady-sync-core). "returned" (معادة) is a real working state, not
// an archive: a returned transaction needs office action again.
// "cancelled"/"rejected"/"draft" were added at the owner's decision
// («اضف كل الحالات الظاهرة بالملفات») so no observed Balady status is
// left unmapped; the matching DB check constraint ships as a migration
// in the same PR and must be applied before these values can save.
export const TRANSACTION_STATUSES = [
  "draft", // مسودة
  "sent_to_office", // مرسلة للمكتب
  "in_office", // داخل المكتب
  "at_municipality", // عند الأمانة
  "approved_awaiting_payment", // معتمدة بانتظار السداد/الإصدار
  "completed", // منجزة
  "returned", // معادة
  "rejected", // مرفوضة
  "cancelled", // ملغاة
];

export const TRANSACTION_STATUS_LABELS = {
  draft: "مسودة",
  sent_to_office: "مرسلة للمكتب",
  in_office: "داخل المكتب",
  at_municipality: "عند الأمانة",
  approved_awaiting_payment: "معتمدة بانتظار السداد/الإصدار",
  completed: "منجزة",
  returned: "معادة",
  rejected: "مرفوضة",
  cancelled: "ملغاة",
};

export const ATTACHMENT_STATUSES = ["uploaded", "missing", "returned"];
export const ATTACHMENT_STATUS_LABELS = {
  uploaded: "مرفوع",
  missing: "ناقص",
  returned: "معاد",
};

// Default required-attachment checklist per type. Offices edit labels freely;
// this only seeds a sensible starting list when a transaction is created.
export const DEFAULT_ATTACHMENT_CHECKLIST = {
  survey_decision: ["صك الملكية", "رفع مساحي", "مخطط الموقع العام"],
  building_license: ["صك الملكية", "مخططات معمارية", "مخططات إنشائية", "تقرير تربة", "حسابات إنشائية"],
  structural_license: ["مخططات إنشائية", "حسابات إنشائية", "تقرير تربة"],
  supervision: ["رخصة البناء", "عقد الإشراف", "تقارير المراحل"],
  subdivision: ["صك الملكية", "مخطط التجزئة", "رفع مساحي"],
  qualification: ["السجل التجاري", "شهادات المهندسين", "عقد التأسيس"],
  other: ["المستند الأساسي"],
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * Deadline state for a transaction card.
 * completed transactions never alert; a missing deadline is "none".
 * "due_soon" window defaults to 48 hours (typical Balady office window).
 */
export function deadlineState(transaction, now = new Date(), soonHours = 48) {
  if (!transaction?.deadline_at) return { kind: "none", hoursLeft: null };
  const deadline = new Date(transaction.deadline_at).getTime();
  if (!Number.isFinite(deadline)) return { kind: "none", hoursLeft: null };
  const hoursLeft = (deadline - now.getTime()) / HOUR_MS;
  // Terminal states never alert on a deadline.
  if (["completed", "cancelled", "rejected"].includes(transaction.status)) {
    return { kind: "done", hoursLeft };
  }
  if (hoursLeft < 0) return { kind: "overdue", hoursLeft };
  if (hoursLeft <= soonHours) return { kind: "due_soon", hoursLeft };
  return { kind: "ok", hoursLeft };
}

export function deadlineLabel(state) {
  if (state.kind === "none") return "بلا مهلة";
  if (state.kind === "done") return "منجزة";
  const hours = Math.abs(state.hoursLeft);
  const amount = hours < 1
    ? "أقل من ساعة"
    : hours < 48
      ? `${Math.round(hours)} ساعة`
      : `${Math.round(hours / 24)} يوم`;
  if (state.kind === "overdue") return `متأخرة منذ ${amount}`;
  if (state.kind === "due_soon") return `المهلة خلال ${amount}`;
  return `متبقي ${amount}`;
}

/** In-app alerts: overdue first, then due soon, earliest deadline first. */
export function deadlineAlerts(transactions, now = new Date(), soonHours = 48) {
  return transactions
    .map((transaction) => ({ transaction, state: deadlineState(transaction, now, soonHours) }))
    .filter(({ state }) => state.kind === "overdue" || state.kind === "due_soon")
    .sort((a, b) => a.state.hoursLeft - b.state.hoursLeft);
}

/**
 * Tenant isolation guard for client-side lists: a row from an organization
 * the signed-in account is not acting in must never be shown. RLS is the
 * authority; this is defence in depth against a mixed response.
 */
export function onlyOwnOrganization(rows, organizationId) {
  if (!organizationId) return [];
  return (rows ?? []).filter((row) => row?.organization_id === organizationId);
}

export function filterTransactions(transactions, filters = {}) {
  const { type = "all", authority = "all", assigneeId = "all", status = "all", query = "", mineOnly = false, currentUserId = null } = filters;
  const q = String(query).trim().toLowerCase();
  return transactions.filter((t) => {
    if (type !== "all" && t.type !== type) return false;
    if (authority !== "all" && t.authority !== authority) return false;
    if (status !== "all" && t.status !== status) return false;
    if (assigneeId !== "all" && (t.assignee_id ?? "unassigned") !== assigneeId) return false;
    if (mineOnly && t.assignee_id !== currentUserId) return false;
    if (q) {
      const haystack = [t.request_number, t.owner_name, t.notes, TRANSACTION_TYPE_LABELS[t.type], TRANSACTION_AUTHORITY_LABELS[t.authority]]
        .filter(Boolean).join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

/** Group into kanban columns in pipeline order; unknown statuses are dropped loudly by omission count. */
export function kanbanColumns(transactions) {
  const columns = TRANSACTION_STATUSES.map((status) => ({
    status,
    label: TRANSACTION_STATUS_LABELS[status],
    items: transactions.filter((t) => t.status === status),
  }));
  const placed = columns.reduce((sum, column) => sum + column.items.length, 0);
  return { columns, unplaced: transactions.length - placed };
}

export function isValidExternalUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Validate one transaction input; returns Arabic error strings (empty = valid). */
export function validateTransactionInput(input, { memberIds = null, projectIds = null } = {}) {
  const errors = [];
  if (!TRANSACTION_TYPES.includes(input?.type)) errors.push("نوع المعاملة غير معروف.");
  if (!TRANSACTION_AUTHORITIES.includes(input?.authority)) errors.push("الجهة غير معروفة.");
  if (!TRANSACTION_STATUSES.includes(input?.status ?? "sent_to_office")) errors.push("الحالة غير معروفة.");
  const number = String(input?.request_number ?? "").trim();
  if (!number) errors.push("رقم الطلب/الرخصة مطلوب.");
  if (number.length > 64) errors.push("رقم الطلب أطول من 64 حرفاً.");
  if (String(input?.owner_name ?? "").trim().length > 160) errors.push("اسم المالك أطول من 160 حرفاً.");
  if (String(input?.service_name ?? "").trim().length > 240) errors.push("اسم الخدمة أطول من 240 حرفاً.");
  if (String(input?.city ?? "").trim().length > 120) errors.push("المدينة أطول من 120 حرفاً.");
  if (String(input?.last_movement_text ?? "").trim().length > 240) errors.push("نص آخر حركة أطول من 240 حرفاً.");
  if (input?.last_movement_at && !Number.isFinite(new Date(input.last_movement_at).getTime())) errors.push("تاريخ آخر حركة غير صحيح.");
  if (!isValidExternalUrl(input?.external_url)) errors.push("رابط بلدي يجب أن يكون رابطاً صحيحاً يبدأ بـ https://");
  if (input?.deadline_at && !Number.isFinite(new Date(input.deadline_at).getTime())) errors.push("تاريخ المهلة غير صحيح.");
  if (input?.received_date && !/^\d{4}-\d{2}-\d{2}$/.test(input.received_date)) errors.push("تاريخ الاستلام يجب أن يكون بصيغة YYYY-MM-DD.");
  if (input?.assignee_id && memberIds && !memberIds.includes(input.assignee_id)) {
    errors.push("المهندس المسؤول يجب أن يكون عضواً نشطاً في المنظمة.");
  }
  if (input?.project_id && projectIds && !projectIds.includes(input.project_id)) {
    errors.push("المشروع المرتبط غير موجود في هذه المنظمة.");
  }
  return errors;
}

function labelFor(map, value) {
  return map[value] ?? value ?? "—";
}

/** Human "what changed" lines between two versions of a transaction. */
export function describeTransactionChanges(before, after, memberLabel = (id) => (id ? "مهندس" : "غير مسندة")) {
  const changes = [];
  if (!before) return ["أُنشئت المعاملة"];
  if (before.status !== after.status) {
    changes.push(`الحالة: ${labelFor(TRANSACTION_STATUS_LABELS, before.status)} ← ${labelFor(TRANSACTION_STATUS_LABELS, after.status)}`);
  }
  if ((before.assignee_id ?? null) !== (after.assignee_id ?? null)) {
    changes.push(`المسؤول: ${memberLabel(before.assignee_id)} ← ${memberLabel(after.assignee_id)}`);
  }
  if ((before.deadline_at ?? null) !== (after.deadline_at ?? null)) {
    changes.push(`المهلة: ${before.deadline_at ?? "بلا مهلة"} ← ${after.deadline_at ?? "بلا مهلة"}`);
  }
  if ((before.type ?? null) !== (after.type ?? null)) {
    changes.push(`النوع: ${labelFor(TRANSACTION_TYPE_LABELS, before.type)} ← ${labelFor(TRANSACTION_TYPE_LABELS, after.type)}`);
  }
  if ((before.authority ?? null) !== (after.authority ?? null)) {
    changes.push(`الجهة: ${labelFor(TRANSACTION_AUTHORITY_LABELS, before.authority)} ← ${labelFor(TRANSACTION_AUTHORITY_LABELS, after.authority)}`);
  }
  if ((before.owner_name ?? null) !== (after.owner_name ?? null)) changes.push("تغيّر اسم المالك");
  if ((before.external_url ?? null) !== (after.external_url ?? null)) changes.push("تغيّر رابط بلدي");
  if ((before.notes ?? null) !== (after.notes ?? null)) changes.push("تغيّرت الملاحظات");
  return changes;
}

// ---------------------------------------------------------------------------
// CSV import
// Headers (Arabic or English): النوع/type, رقم الطلب/request_number,
// الجهة/authority, المالك/owner_name, الحالة/status, المهلة/deadline,
// تاريخ الاستلام/received_date, رابط بلدي/external_url, ملاحظات/notes.
// Type/authority/status cells accept the Arabic label or the internal key.
// ---------------------------------------------------------------------------

const CSV_HEADERS = {
  type: ["type", "النوع", "نوع المعاملة"],
  request_number: ["request_number", "number", "رقم الطلب", "رقم الرخصة", "الرقم"],
  authority: ["authority", "الجهة"],
  owner_name: ["owner_name", "owner", "المالك", "اسم المالك"],
  status: ["status", "الحالة"],
  deadline_at: ["deadline_at", "deadline", "المهلة", "تاريخ المهلة"],
  received_date: ["received_date", "تاريخ الاستلام", "الاستلام"],
  external_url: ["external_url", "url", "رابط بلدي", "الرابط"],
  notes: ["notes", "ملاحظات", "الملاحظات"],
};

function reverseLabels(labels) {
  const map = {};
  for (const [key, label] of Object.entries(labels)) {
    map[key] = key;
    map[label] = key;
  }
  return map;
}
const TYPE_BY_CELL = reverseLabels(TRANSACTION_TYPE_LABELS);
const AUTHORITY_BY_CELL = reverseLabels(TRANSACTION_AUTHORITY_LABELS);
const STATUS_BY_CELL = reverseLabels(TRANSACTION_STATUS_LABELS);

/** Minimal RFC-4180-style parser: quoted cells, embedded commas/newlines, CRLF, BOM. */
export function parseCsv(text) {
  const source = String(text ?? "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false;
      } else cell += char;
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell); cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else cell += char;
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

/**
 * Parse + validate a CSV import. Returns { rows, errors } where rows are
 * ready-to-insert inputs and errors are { line, message } with 1-based file
 * line numbers (header = line 1). Nothing is silently dropped: every bad
 * row produces an error, duplicates inside the file are reported.
 */
export function parseTransactionCsv(text, { existingKeys = new Set() } = {}) {
  const table = parseCsv(text);
  const errors = [];
  const rows = [];
  if (table.length === 0) return { rows, errors: [{ line: 1, message: "الملف فارغ." }] };

  const header = table[0].map((h) => String(h).trim().toLowerCase());
  const columnFor = {};
  for (const [field, aliases] of Object.entries(CSV_HEADERS)) {
    const index = header.findIndex((h) => aliases.some((alias) => alias.toLowerCase() === h));
    if (index >= 0) columnFor[field] = index;
  }
  if (columnFor.request_number === undefined) {
    return { rows, errors: [{ line: 1, message: "عمود «رقم الطلب» مفقود من الترويسة." }] };
  }

  const seen = new Set();
  for (let i = 1; i < table.length; i += 1) {
    const line = i + 1;
    const cells = table[i];
    const get = (field) => (columnFor[field] === undefined ? "" : String(cells[columnFor[field]] ?? "").trim());

    const typeCell = get("type");
    const authorityCell = get("authority");
    const statusCell = get("status");
    const input = {
      type: typeCell ? TYPE_BY_CELL[typeCell] : "other",
      authority: authorityCell ? AUTHORITY_BY_CELL[authorityCell] : "balady",
      status: statusCell ? STATUS_BY_CELL[statusCell] : "sent_to_office",
      request_number: get("request_number"),
      owner_name: get("owner_name") || null,
      deadline_at: get("deadline_at") || null,
      received_date: get("received_date") || null,
      external_url: get("external_url") || null,
      notes: get("notes") || null,
      assignee_id: null,
      project_id: null,
    };
    const rowErrors = [];
    if (typeCell && !input.type) rowErrors.push(`نوع غير معروف: «${typeCell}»`);
    if (authorityCell && !input.authority) rowErrors.push(`جهة غير معروفة: «${authorityCell}»`);
    if (statusCell && !input.status) rowErrors.push(`حالة غير معروفة: «${statusCell}»`);
    if (input.deadline_at && /^\d{4}-\d{2}-\d{2}$/.test(input.deadline_at)) {
      input.deadline_at = `${input.deadline_at}T23:59:00+03:00`;
    }
    rowErrors.push(...validateTransactionInput(input));

    const key = `${input.authority}:${input.request_number}`;
    if (input.request_number && seen.has(key)) rowErrors.push("رقم مكرر داخل الملف لنفس الجهة.");
    if (input.request_number && existingKeys.has(key)) rowErrors.push("معاملة بنفس الرقم والجهة موجودة أصلاً.");
    seen.add(key);

    if (rowErrors.length) {
      for (const message of rowErrors) errors.push({ line, message });
    } else {
      rows.push(input);
    }
  }
  return { rows, errors };
}

export function transactionKey(transaction) {
  return `${transaction.authority}:${transaction.request_number}`;
}

/**
 * Serialize transactions to CSV with the same Arabic headers
 * parseTransactionCsv accepts, so an export round-trips through the
 * importer (mobile share sheet / web paste). Labels, not raw codes,
 * matching what the owner reads on both surfaces.
 */
export function transactionsToCsv(transactions) {
  const escapeCell = (value) => {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = ["النوع", "رقم الطلب", "الجهة", "اسم المالك", "الحالة", "تاريخ المهلة", "تاريخ الاستلام", "رابط بلدي", "ملاحظات"];
  const lines = [header.join(",")];
  for (const transaction of transactions ?? []) {
    lines.push([
      TRANSACTION_TYPE_LABELS[transaction.type] ?? transaction.type ?? "",
      transaction.request_number ?? "",
      TRANSACTION_AUTHORITY_LABELS[transaction.authority] ?? transaction.authority ?? "",
      transaction.owner_name ?? "",
      TRANSACTION_STATUS_LABELS[transaction.status] ?? transaction.status ?? "",
      transaction.deadline_at ?? "",
      transaction.received_date ?? "",
      transaction.external_url ?? "",
      transaction.notes ?? "",
    ].map(escapeCell).join(","));
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
