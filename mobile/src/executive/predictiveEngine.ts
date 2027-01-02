import type { MobileWorkspaceData, Task } from "../types/domain";
import type { PredictiveRisk } from "./types";
import { localizedText, type MobileLocale } from "../i18n/language";

function isOpen(task: Task): boolean {
  return task.status !== "Done";
}

export function predictWorkspaceRisks(data: MobileWorkspaceData, now = Date.now(), locale: MobileLocale = "ar"): PredictiveRisk[] {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const risks: PredictiveRisk[] = [];
  const openTasks = data.tasks.filter(isOpen);

  const dueSoon = openTasks.filter((task) => {
    if (!task.due_date) return false;
    const days = (new Date(task.due_date).getTime() - now) / 86400000;
    return days >= 0 && days <= 7 && task.progress < 60;
  });

  if (dueSoon.length > 0) {
    const averageProgress = dueSoon.reduce((sum, task) => sum + task.progress, 0) / dueSoon.length;
    risks.push({
      id: "delivery-next-seven-days",
      title: t("خطر تأخير خلال الأسبوع القادم", "Delay risk within the coming week"),
      probability: Math.min(92, Math.round(55 + dueSoon.length * 7 + Math.max(0, 50 - averageProgress) / 2)),
      horizonDays: 7,
      reason: t(`${dueSoon.length} مهام موعدها خلال 7 أيام ومتوسط تقدمها ${Math.round(averageProgress)}%.`, `${dueSoon.length} tasks due within 7 days; average progress ${Math.round(averageProgress)}%.`),
      mitigation: t("قسّم المهام إلى نتائج يومية وحدد عائقًا واحدًا يجب إزالته اليوم.", "Split the tasks into daily outcomes and name one blocker to remove today."),
    });
  }

  const stalled = data.projects.filter((project) => project.status === "Active" && (project.progress ?? 0) < 20);
  if (stalled.length > 0) {
    risks.push({
      id: "low-project-momentum",
      title: t("زخم تنفيذ منخفض في مشاريع نشطة", "Low execution momentum in active projects"),
      probability: Math.min(88, 48 + stalled.length * 10),
      horizonDays: 14,
      reason: t(`${stalled.length} مشاريع نشطة ما زالت أقل من 20% تقدمًا.`, `${stalled.length} active projects are still below 20% progress.`),
      mitigation: t("عرّف الخطوة التالية القابلة للقياس لكل مشروع وحدد مالكًا وموعدًا.", "Define the next measurable step for each project, with an owner and a date."),
    });
  }

  return risks.sort((a, b) => b.probability - a.probability).slice(0, 4);
}
