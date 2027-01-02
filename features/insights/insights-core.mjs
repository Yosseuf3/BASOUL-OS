// Pure insights core: derives every figure from real records only.
// Empty input yields zeroes and hasData=false (no-data state).

export const PROJECT_STATUSES = ["planned", "active", "on_hold", "completed", "cancelled"];
export const TASK_STATUSES = ["todo", "in_progress", "done"];
export const NOTIFICATION_PRIORITIES = ["low", "normal", "high", "critical"];
export const GOVERNMENT_STATUSES = [
  "draft", "submitted", "under_review", "awaiting_documents", "approved",
  "rejected", "completed", "expired", "cancelled",
];
export const CLOSED_GOVERNMENT_STATUSES = ["approved", "rejected", "completed", "expired", "cancelled"];

const list = (value) => (Array.isArray(value) ? value : []);
const dayOf = (value) => (typeof value === "string" && value.length >= 10 ? value.slice(0, 10) : null);
const round2 = (value) => Math.round(value * 100) / 100;

function countBy(items, keys, pick) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const item of items) {
    const key = pick(item);
    if (Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
  }
  return counts;
}

function addDays(day, amount) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function buildInsights(input = {}) {
  const now = input.now instanceof Date ? input.now : new Date(input.now ?? Date.now());
  const today = now.toISOString().slice(0, 10);
  const weekAhead = addDays(today, 7);
  const projects = list(input.projects);
  const tasks = list(input.tasks);
  const notifications = list(input.notifications);
  const governmentTransactions = list(input.governmentTransactions);
  const financeEntries = list(input.financeEntries);
  const baseCurrency = input.baseCurrency || "SAR";

  const progressTotal = projects.reduce((sum, project) => {
    const value = Number(project?.progress);
    return sum + (Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0);
  }, 0);

  let overdueTasks = 0;
  let dueWithin7Days = 0;
  for (const task of tasks) {
    if (task?.status === "done") continue;
    const due = dayOf(task?.dueDate);
    if (!due) continue;
    if (due < today) overdueTasks += 1;
    else if (due <= weekAhead) dueWithin7Days += 1;
  }

  const unread = notifications.filter((item) => !item?.isRead);

  let governmentOverdue = 0;
  let governmentNearDeadline = 0;
  let governmentNoDeadline = 0;
  for (const transaction of governmentTransactions) {
    if (CLOSED_GOVERNMENT_STATUSES.includes(transaction?.status)) continue;
    const deadline = dayOf(transaction?.deadlineAt);
    if (!deadline) governmentNoDeadline += 1;
    else if (deadline < today) governmentOverdue += 1;
    else if (deadline <= weekAhead) governmentNearDeadline += 1;
  }

  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    months.push({ key: date.toISOString().slice(0, 7), income: 0, expenses: 0, net: 0 });
  }
  const monthByKey = new Map(months.map((month) => [month.key, month]));
  let financeHasData = false;
  for (const entry of financeEntries) {
    if (entry?.status !== "paid" || entry?.currency !== baseCurrency) continue;
    const when = dayOf(entry.paidAt) ?? dayOf(entry.date) ?? dayOf(entry.createdAt);
    const month = when ? monthByKey.get(when.slice(0, 7)) : undefined;
    const amount = Number(entry.amount);
    if (!month || !Number.isFinite(amount)) continue;
    financeHasData = true;
    if (entry.type === "income") month.income = round2(month.income + amount);
    else if (entry.type === "expense") month.expenses = round2(month.expenses + amount);
  }
  for (const month of months) month.net = round2(month.income - month.expenses);
  const totalIncome = round2(months.reduce((sum, month) => sum + month.income, 0));
  const totalExpenses = round2(months.reduce((sum, month) => sum + month.expenses, 0));

  const hasData = projects.length + tasks.length + notifications.length +
    governmentTransactions.length + financeEntries.length > 0;

  return {
    hasData,
    projects: {
      total: projects.length,
      byStatus: countBy(projects, PROJECT_STATUSES, (item) => item?.status),
      averageProgress: projects.length ? round2(progressTotal / projects.length) : 0,
      hasData: projects.length > 0,
    },
    tasks: {
      total: tasks.length,
      byStatus: countBy(tasks, TASK_STATUSES, (item) => item?.status),
      overdue: overdueTasks,
      dueWithin7Days,
      hasData: tasks.length > 0,
    },
    notifications: {
      total: notifications.length,
      unread: unread.length,
      unreadByPriority: countBy(unread, NOTIFICATION_PRIORITIES, (item) => item?.priority),
      hasData: notifications.length > 0,
    },
    government: {
      total: governmentTransactions.length,
      byStatus: countBy(governmentTransactions, GOVERNMENT_STATUSES, (item) => item?.status),
      overdue: governmentOverdue,
      nearDeadline: governmentNearDeadline,
      noDeadline: governmentNoDeadline,
      hasData: governmentTransactions.length > 0,
    },
    finance: {
      currency: baseCurrency,
      months,
      totalIncome,
      totalExpenses,
      net: round2(totalIncome - totalExpenses),
      hasData: financeHasData,
    },
  };
}
