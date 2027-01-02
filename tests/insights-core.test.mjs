import assert from "node:assert/strict";
import test from "node:test";
import {
  financeMonthlyInsights,
  governmentInsights,
  notificationInsights,
  projectInsights,
  taskInsights,
} from "../features/insights/insights-core.mjs";

const NOW = Date.parse("2027-01-02T12:00:00Z");

test("empty inputs yield zeros and nulls, never invented values", () => {
  assert.equal(projectInsights([]).averageProgress, null);
  assert.equal(taskInsights([], NOW).overdue, 0);
  assert.equal(notificationInsights([]).unread, 0);
  assert.equal(governmentInsights([], ["a"], [], NOW).total, 0);
  assert.equal(financeMonthlyInsights([], 6, new Date(NOW)).hasData, false);
});

test("project distribution and average progress come from rows", () => {
  const result = projectInsights([
    { status: "Active", progress: 40 },
    { status: "Active", progress: 80 },
    { status: "Completed", progress: 100 },
    { status: "Unknown", progress: 10 },
  ]);
  assert.equal(result.total, 4);
  assert.equal(result.byStatus.find((entry) => entry.key === "Active").count, 2);
  assert.equal(result.averageProgress, 58);
});

test("task overdue and next-7-days count open rows only", () => {
  const result = taskInsights([
    { status: "To Do", due_date: "2026-12-30" },
    { status: "In Progress", due_date: "2027-01-05" },
    { status: "Done", due_date: "2026-12-01" },
    { status: "Review", due_date: null },
  ], NOW);
  assert.equal(result.overdue, 1);
  assert.equal(result.dueNext7Days, 1);
  assert.equal(result.completionShare, 0.25);
});

test("unread notifications split by priority", () => {
  const result = notificationInsights([
    { priority: "high", is_read: false },
    { priority: "info", is_read: false },
    { priority: "high", is_read: true },
  ]);
  assert.equal(result.unread, 2);
  assert.equal(result.unreadByPriority[0].count, 1);
});

test("government deadlines skip closed statuses", () => {
  const result = governmentInsights([
    { status: "open", deadline_at: "2026-12-31" },
    { status: "done", deadline_at: "2026-12-31" },
    { status: "open", deadline_at: null },
    { status: "open", deadline_at: "2027-01-08" },
  ], ["open", "done"], ["done"], NOW);
  assert.equal(result.overdueDeadlines, 1);
  assert.equal(result.deadlinesNext7Days, 1);
  assert.equal(result.withoutDeadline, 1);
});

test("finance monthly counts paid primary-currency rows only", () => {
  const result = financeMonthlyInsights([
    { type: "Income", status: "Paid", amount: 100, currency: "SAR", transaction_date: "2027-01-01" },
    { type: "Expense", status: "Pending", amount: 50, currency: "SAR", transaction_date: "2027-01-01" },
    { type: "Expense", status: "Paid", amount: 30, currency: "USD", transaction_date: "2027-01-01" },
  ], 6, new Date(NOW));
  assert.equal(result.primaryCurrency, "SAR");
  assert.equal(result.monthly.at(-1).income, 100);
  assert.equal(result.monthly.at(-1).expense, 0);
});
