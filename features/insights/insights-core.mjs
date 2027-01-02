// Shared insights aggregation for web + mobile (display phase 2027-01-02).
// Pure functions over rows the surfaces already load: every number shown
// is counted from real records, empty inputs yield zeros/empty series so
// the UI can say "no data yet" instead of inventing values. No chart
// library: surfaces render these series as lightweight bars/segments.

const DAY_MS = 24 * 60 * 60 * 1000;

function distribution(rows, keyOf, order) {
  const counts = new Map(order.map((key) => [key, 0]));
  for (const row of rows ?? []) {
    const key = keyOf(row);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  }
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  return order.map((key) => ({
    key,
    count: counts.get(key),
    share: total ? counts.get(key) / total : 0,
  }));
}

function parseDate(value) {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

export const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Completed"];
export const TASK_STATUSES = ["To Do", "In Progress", "Review", "Done"];
export const NOTIFICATION_PRIORITIES = ["high", "medium", "info"];

export function projectInsights(projects) {
  const rows = projects ?? [];
  const withProgress = rows.filter((row) => Number.isFinite(Number(row.progress)));
  return {
    total: rows.length,
    byStatus: distribution(rows, (row) => row.status, PROJECT_STATUSES),
    averageProgress: withProgress.length
      ? Math.round(withProgress.reduce((sum, row) => sum + Math.max(0, Math.min(100, Number(row.progress))), 0) / withProgress.length)
      : null,
  };
}

export function taskInsights(tasks, now = Date.now()) {
  const rows = tasks ?? [];
  const open = rows.filter((row) => row.status !== "Done");
  let overdue = 0;
  let dueNext7Days = 0;
  for (const row of open) {
    const due = parseDate(row.due_date);
    if (due === null) continue;
    if (due < now) overdue += 1;
    else if (due <= now + 7 * DAY_MS) dueNext7Days += 1;
  }
  return {
    total: rows.length,
    open: open.length,
    byStatus: distribution(rows, (row) => row.status, TASK_STATUSES),
    completionShare: rows.length ? rows.filter((row) => row.status === "Done").length / rows.length : 0,
    overdue,
    dueNext7Days,
  };
}

export function notificationInsights(notifications) {
  const rows = notifications ?? [];
  const unread = rows.filter((row) => !row.is_read);
  return {
    total: rows.length,
    unread: unread.length,
    unreadByPriority: distribution(unread, (row) => row.priority, NOTIFICATION_PRIORITIES),
  };
}

// Government transactions: caller passes the nine status keys in pipeline
// order; deadlines counted only for rows not in a closed status.
export function governmentInsights(transactions, statusOrder, closedStatuses, now = Date.now()) {
  const rows = transactions ?? [];
  const closed = new Set(closedStatuses ?? []);
  let overdueDeadlines = 0;
  let deadlinesNext7Days = 0;
  let withoutDeadline = 0;
  for (const row of rows) {
    if (closed.has(row.status)) continue;
    const due = parseDate(row.deadline_at);
    if (due === null) { withoutDeadline += 1; continue; }
    if (due < now) overdueDeadlines += 1;
    else if (due <= now + 7 * DAY_MS) deadlinesNext7Days += 1;
  }
  return {
    total: rows.length,
    byStatus: distribution(rows, (row) => row.status, statusOrder ?? []),
    overdueDeadlines,
    deadlinesNext7Days,
    withoutDeadline,
  };
}

// Finance monthly series from raw rows (primary currency only, paid rows),
// matching financeSummary semantics without depending on it.
export function financeMonthlyInsights(items, months = 6, now = new Date()) {
  const rows = items ?? [];
  const currencyCounts = new Map();
  for (const row of rows) currencyCounts.set(row.currency ?? "SAR", (currencyCounts.get(row.currency ?? "SAR") ?? 0) + 1);
  const primaryCurrency = [...currencyCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "SAR";
  const series = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    series.push({ year: date.getFullYear(), month: date.getMonth(), income: 0, expense: 0 });
  }
  for (const row of rows) {
    if ((row.currency ?? "SAR") !== primaryCurrency || row.status !== "Paid") continue;
    const time = parseDate(row.transaction_date);
    if (time === null) continue;
    const date = new Date(time);
    const bucket = series.find((entry) => entry.year === date.getFullYear() && entry.month === date.getMonth());
    if (!bucket) continue;
    const amount = Math.abs(Number(row.amount) || 0);
    if (row.type === "Income") bucket.income += amount;
    else if (row.type === "Expense") bucket.expense += amount;
  }
  const max = Math.max(0, ...series.flatMap((entry) => [entry.income, entry.expense]));
  return { primaryCurrency, monthly: series, maxMonthly: max, hasData: max > 0 };
}
