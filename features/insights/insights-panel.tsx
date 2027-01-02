"use client";

import { useMemo } from "react";
import { useLanguage } from "@/components/i18n/language-provider";
import type { FinanceTransaction, Notification, Project, Task } from "@/lib/types";
import { buildInsights } from "./insights-core.mjs";
import "./insights-panel.css";

interface Props { projects: Project[]; tasks: Task[]; financeItems: FinanceTransaction[]; notifications: Notification[]; }

const PROJECT_LABELS: Record<string, [string, string]> = {
  planned: ["مخطط", "Planned"], active: ["نشط", "Active"], on_hold: ["متوقف", "On hold"],
  completed: ["مكتمل", "Completed"], cancelled: ["ملغي", "Cancelled"],
};
const TASK_LABELS: Record<string, [string, string]> = {
  todo: ["للتنفيذ", "To do"], in_progress: ["قيد التنفيذ", "In progress"], done: ["منجز", "Done"],
};

function Bars(props: { title: string; rows: Array<[string, number]>; empty: string }) {
  const max = Math.max(1, ...props.rows.map((row) => row[1]));
  return (<div className="insights-chart"><h3>{props.title}</h3>{props.rows.every((row) => row[1] === 0) ? <p className="insights-empty">{props.empty}</p> : props.rows.map(([label, value]) => (
    <div className="insights-row" key={label}><span>{label}</span><div className="insights-track"><div className="insights-fill" style={{ width: String(Math.round((value / max) * 100)) + "%" }} /></div><strong>{value}</strong></div>
  ))}</div>);
}

export function InsightsPanel(props: Props) {
  const { locale } = useLanguage();
  const ar = locale === "ar";
  const t = (arabic: string, english: string) => (ar ? arabic : english);
  const insights = useMemo(() => buildInsights({ projects: props.projects, tasks: props.tasks, notifications: props.notifications, financeEntries: props.financeItems }), [props.projects, props.tasks, props.notifications, props.financeItems]);
  const maxFinance = Math.max(1, ...insights.finance.months.flatMap((month) => [month.income, month.expenses]));
  const metrics: Array<[string, string]> = [
    [t("متوسط تقدم المشاريع", "Average project progress"), String(insights.projects.averageProgress) + "%"],
    [t("مهام متأخرة", "Overdue tasks"), String(insights.tasks.overdue)],
    [t("مستحقة خلال 7 أيام", "Due within 7 days"), String(insights.tasks.dueWithin7Days)],
    [t("إشعارات غير مقروءة", "Unread notifications"), String(insights.notifications.unread)],
  ];
  return (
    <section className="insights-panel" dir={ar ? "rtl" : "ltr"} aria-label={t("الرسوم والمؤشرات", "Insights")}>
      <header><h2>{t("الرسوم والمؤشرات", "Insights")}</h2>{!insights.hasData && <p className="insights-empty">{t("لا توجد بيانات بعد", "No data yet")}</p>}</header>
      <div className="insights-metrics">{metrics.map(([label, value]) => (<article key={label}><span>{label}</span><strong>{value}</strong></article>))}</div>
      <div className="insights-grid">
        <Bars title={t("المشاريع حسب الحالة", "Projects by status")} empty={t("لا توجد بيانات", "No data")} rows={Object.entries(insights.projects.byStatus).map(([key, value]) => [t(PROJECT_LABELS[key][0], PROJECT_LABELS[key][1]), value])} />
        <Bars title={t("المهام حسب الحالة", "Tasks by status")} empty={t("لا توجد بيانات", "No data")} rows={Object.entries(insights.tasks.byStatus).map(([key, value]) => [t(TASK_LABELS[key][0], TASK_LABELS[key][1]), value])} />
      </div>
      <div className="insights-chart"><h3>{t("الدخل والمصروفات الشهرية", "Monthly income and expenses")} ({insights.finance.currency})</h3>
        {!insights.finance.hasData ? <p className="insights-empty">{t("لا توجد بيانات مالية مدفوعة", "No paid finance data")}</p> : (
          <div className="insights-months">{insights.finance.months.map((month) => (
            <div className="insights-month" key={month.key}><div className="insights-columns"><span className="insights-income" style={{ height: String(Math.round((month.income / maxFinance) * 100)) + "%" }} /><span className="insights-expense" style={{ height: String(Math.round((month.expenses / maxFinance) * 100)) + "%" }} /></div><small>{month.key.slice(5)}</small></div>
          ))}</div>)}
        <p className="insights-legend"><span className="insights-income" />{t("دخل", "Income")} <span className="insights-expense" />{t("مصروفات", "Expenses")}</p>
      </div>
    </section>
  );
}
