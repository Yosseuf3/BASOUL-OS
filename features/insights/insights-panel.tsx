"use client";

// Approved direction A (2027-01-02): executive dashboard with progress
// rings, plus direction B's finance area chart. Shared insights-core
// counts of rows the dashboard already loads; no chart library and no
// invented numbers — empty series render an honest empty state.
import type { FinanceTransaction, Notification, Project, Task } from "@/lib/types";
import {
  financeMonthlyInsights,
  notificationInsights,
  projectInsights,
  taskInsights,
} from "./insights-core.mjs";
import "./insights-panel.css";

type Props = {
  projects: Project[];
  tasks: Task[];
  notifications: Notification[];
  financeItems: FinanceTransaction[];
  locale: string;
};

const PROJECT_LABELS: Record<string, [string, string]> = {
  Planning: ["تخطيط", "Planning"],
  Active: ["نشط", "Active"],
  "On Hold": ["متوقف", "On hold"],
  Completed: ["مكتمل", "Completed"],
};
const TASK_LABELS: Record<string, [string, string]> = {
  "To Do": ["للتنفيذ", "To do"],
  "In Progress": ["قيد التنفيذ", "In progress"],
  Review: ["مراجعة", "Review"],
  Done: ["منجز", "Done"],
};
const COLORS = ["#2563EB", "#38B2F6", "#F4B740", "#31D19A"];

function Ring({ share, color, size, label, caption }: {
  share: number; color: string; size: number; label: string; caption: string;
}) {
  const stroke = size > 90 ? 13 : 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, share));
  return (
    <div className="bx-insights-ring" style={{ width: size, height: size }} role="img" aria-label={`${caption} ${label}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(56,178,246,.14)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="bx-insights-ring-arc"
        />
      </svg>
      <div className="bx-insights-ring-center">
        <strong style={{ fontSize: size > 90 ? 30 : 15 }}>{label}</strong>
        {size > 90 ? <span>{caption}</span> : null}
      </div>
    </div>
  );
}

function areaPath(values: number[], max: number, width: number, height: number) {
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((value, index) => [
    index * step,
    height - (max ? (value / max) * (height - 14) : 0) - 4,
  ] as const);
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return { line, area: `${line} L${width},${height} L0,${height} Z`, points };
}

export function InsightsPanel({ projects, tasks, notifications, financeItems, locale }: Props) {
  const ar = locale === "ar";
  const t = (arabic: string, english: string) => (ar ? arabic : english);
  const projectData = projectInsights(projects);
  const taskData = taskInsights(tasks);
  const alertData = notificationInsights(notifications);
  const finance = financeMonthlyInsights(financeItems);
  const monthName = (year: number, month: number) =>
    new Intl.DateTimeFormat(ar ? "ar-SA" : "en-US", { month: "short" }).format(new Date(year, month, 1));
  const income = areaPath(finance.monthly.map((m) => m.income), finance.maxMonthly, 560, 150);
  const expense = areaPath(finance.monthly.map((m) => m.expense), finance.maxMonthly, 560, 150);

  return (
    <section className="bx-insights" aria-label={t("مؤشرات مساحة العمل", "Workspace indicators")}>
      <div className="bx-insights-stats">
        <div><strong className={taskData.overdue ? "is-danger" : "is-success"}>{taskData.overdue}</strong><span>{t("مهام متأخرة", "Overdue tasks")}</span></div>
        <div><strong className={taskData.dueNext7Days ? "is-warning" : ""}>{taskData.dueNext7Days}</strong><span>{t("تستحق خلال 7 أيام", "Due in 7 days")}</span></div>
        <div><strong className="is-accent">{projectData.averageProgress === null ? "—" : `${projectData.averageProgress}%`}</strong><span>{t("متوسط تقدم المشاريع", "Avg. project progress")}</span></div>
        <div><strong>{alertData.unread}</strong><span>{t("إشعارات غير مقروءة", "Unread alerts")}</span></div>
      </div>

      <article className="bx-panel bx-insights-card">
        <h3>{t("المشاريع حسب الحالة", "Projects by status")}</h3>
        {projectData.total === 0 ? (
          <p className="bx-insights-empty">{t("لا مشاريع بعد.", "No projects yet.")}</p>
        ) : (
          <div className="bx-insights-project-layout">
            <Ring
              size={148} color="#22D3EE"
              share={(projectData.averageProgress ?? 0) / 100}
              label={projectData.averageProgress === null ? "—" : `${projectData.averageProgress}%`}
              caption={t("متوسط التقدم", "Average progress")}
            />
            <div className="bx-insights-legend">
              {projectData.byStatus.map((entry, index) => (
                <div key={entry.key} className="bx-insights-row">
                  <div className="bx-insights-row-top">
                    <span><i style={{ background: COLORS[index % COLORS.length] }} />{PROJECT_LABELS[entry.key]?.[ar ? 0 : 1] ?? entry.key}</span>
                    <b>{entry.count}</b>
                  </div>
                  <div className="bx-insights-track">
                    <div className="bx-insights-fill" style={{ width: `${Math.round(entry.share * 100)}%`, background: COLORS[index % COLORS.length] }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      <article className="bx-panel bx-insights-card">
        <h3>{t("المهام حسب الحالة", "Tasks by status")}</h3>
        {taskData.total === 0 ? (
          <p className="bx-insights-empty">{t("لا مهام بعد.", "No tasks yet.")}</p>
        ) : (
          <div className="bx-insights-task-rings">
            {taskData.byStatus.map((entry, index) => (
              <div key={entry.key} className="bx-insights-task-ring">
                <Ring
                  size={76} color={COLORS[index % COLORS.length]} share={entry.share}
                  label={`${Math.round(entry.share * 100)}%`}
                  caption={TASK_LABELS[entry.key]?.[ar ? 0 : 1] ?? entry.key}
                />
                <span>{TASK_LABELS[entry.key]?.[ar ? 0 : 1] ?? entry.key} · {entry.count}</span>
              </div>
            ))}
          </div>
        )}
      </article>

      <article className="bx-panel bx-insights-card">
        <h3>{t("الدخل والمصروفات: آخر 6 أشهر", "Income and expenses: last 6 months")} · {finance.primaryCurrency}</h3>
        {!finance.hasData ? (
          <p className="bx-insights-empty">{t("لا حركات مالية مدفوعة في آخر 6 أشهر.", "No paid finance activity in the last 6 months.")}</p>
        ) : (
          <>
            <svg className="bx-insights-area" viewBox="0 0 560 150" preserveAspectRatio="none" role="img"
              aria-label={t("رسم مساحي للدخل والمصروفات آخر ستة أشهر", "Area chart of income versus expenses, last six months")}>
              <path d={expense.area} fill="rgba(255,93,115,.28)" />
              <path d={income.area} fill="rgba(49,209,154,.30)" />
              <path d={expense.line} fill="none" stroke="#FF5D73" strokeWidth="2.5" />
              <path d={income.line} fill="none" stroke="#31D19A" strokeWidth="2.5" />
              {income.points.map(([x, y], index) => <circle key={`i${index}`} cx={x} cy={y} r="3.5" fill="#31D19A" />)}
              {expense.points.map(([x, y], index) => <circle key={`e${index}`} cx={x} cy={y} r="3.5" fill="#FF5D73" />)}
            </svg>
            <div className="bx-insights-months">
              {finance.monthly.map((month) => <span key={`${month.year}-${month.month}`}>{monthName(month.year, month.month)}</span>)}
            </div>
            <p className="bx-insights-legend"><i className="is-income" />{t("دخل", "Income")} <i className="is-expense" />{t("مصروفات", "Expenses")}</p>
          </>
        )}
      </article>
    </section>
  );
}
