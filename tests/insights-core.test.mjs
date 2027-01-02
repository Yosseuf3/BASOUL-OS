import assert from "node:assert/strict";
import test from "node:test";
import { buildInsights } from "../features/insights/insights-core.mjs";

const now = new Date("2027-01-15T12:00:00Z");

test("empty input yields zeroes and no-data state", () => {
  const result = buildInsights({ now });
  assert.equal(result.hasData, false);
  assert.equal(result.projects.total, 0);
  assert.equal(result.projects.averageProgress, 0);
  assert.equal(result.tasks.overdue, 0);
  assert.equal(result.notifications.unread, 0);
  assert.equal(result.government.total, 0);
  assert.equal(result.finance.months.length, 6);
  assert.equal(result.finance.hasData, false);
});

test("project, task and notification distributions use real records", () => {
  const result = buildInsights({
    now,
    projects: [{ status: "active", progress: 40 }, { status: "active", progress: 80 }, { status: "completed", progress: 100 }],
    tasks: [
      { status: "todo", dueDate: "2027-01-10" },
      { status: "in_progress", dueDate: "2027-01-20" },
      { status: "done", dueDate: "2027-01-01" },
      { status: "todo", dueDate: "2027-02-01" },
    ],
    notifications: [
      { isRead: false, priority: "critical" },
      { isRead: false, priority: "high" },
      { isRead: true, priority: "critical" },
    ],
  });
  assert.equal(result.projects.byStatus.active, 2);
  assert.equal(result.projects.averageProgress, 73.33);
  assert.equal(result.tasks.byStatus.todo, 2);
  assert.equal(result.tasks.overdue, 1);
  assert.equal(result.tasks.dueWithin7Days, 1);
  assert.equal(result.notifications.unread, 2);
  assert.equal(result.notifications.unreadByPriority.critical, 1);
});

test("government deadlines exclude closed transactions", () => {
  const result = buildInsights({
    now,
    governmentTransactions: [
      { status: "submitted", deadlineAt: "2027-01-10" },
      { status: "under_review", deadlineAt: "2027-01-21" },
      { status: "draft", deadlineAt: null },
      { status: "completed", deadlineAt: "2027-01-01" },
      { status: "approved", deadlineAt: null },
    ],
  });
  assert.equal(result.government.total, 5);
  assert.equal(result.government.byStatus.under_review, 1);
  assert.equal(result.government.overdue, 1);
  assert.equal(result.government.nearDeadline, 1);
  assert.equal(result.government.noDeadline, 1);
});

test("finance sums paid base-currency entries over six months", () => {
  const result = buildInsights({
    now,
    baseCurrency: "SAR",
    financeEntries: [
      { type: "income", amount: 1000, currency: "SAR", status: "paid", paidAt: "2027-01-05" },
      { type: "expense", amount: 250, currency: "SAR", status: "paid", paidAt: "2027-01-06" },
      { type: "income", amount: 500, currency: "SAR", status: "paid", paidAt: "2026-12-05" },
      { type: "income", amount: 999, currency: "USD", status: "paid", paidAt: "2027-01-05" },
      { type: "income", amount: 999, currency: "SAR", status: "pending", paidAt: "2027-01-05" },
      { type: "income", amount: 999, currency: "SAR", status: "paid", paidAt: "2026-01-05" },
    ],
  });
  assert.equal(result.finance.months[0].key, "2026-08");
  assert.equal(result.finance.months[5].key, "2027-01");
  assert.equal(result.finance.months[5].income, 1000);
  assert.equal(result.finance.months[5].expenses, 250);
  assert.equal(result.finance.totalIncome, 1500);
  assert.equal(result.finance.net, 1250);
});
