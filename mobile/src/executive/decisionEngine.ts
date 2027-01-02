import type { MobileWorkspaceData, Task } from "../types/domain";
import type { ExecutiveSignal } from "./types";
import { localizedText, type MobileLocale } from "../i18n/language";

const priorityWeight: Record<Task["priority"], number> = { Critical: 50, High: 34, Medium: 20, Low: 8 };

function open(task: Task): boolean {
  return task.status !== "Done";
}

function daysLate(task: Task, now: number): number {
  if (!task.due_date || !open(task)) return 0;
  return Math.max(0, Math.ceil((now - new Date(task.due_date).getTime()) / 86400000));
}

function scoreTask(task: Task, now: number): number {
  const late = daysLate(task, now);
  const progressGap = Math.max(0, 100 - task.progress) / 5;
  return priorityWeight[task.priority] + late * 14 + progressGap;
}

export function buildDecisionSignals(data: MobileWorkspaceData, now = Date.now(), locale: MobileLocale = "ar"): ExecutiveSignal[] {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const signals: ExecutiveSignal[] = data.tasks
    .filter(open)
    .map((task) => {
      const late = daysLate(task, now);
      return {
        id: `task:${task.id}`,
        title: late > 0 ? t(`استعد السيطرة على: ${task.title}`, `Regain control of: ${task.title}`) : t(`نفّذ الآن: ${task.title}`, `Execute now: ${task.title}`),
        explanation: late > 0
          ? t(`المهمة متأخرة ${late} ${late === 1 ? "يوم" : "أيام"} وأولويتها ${task.priority}.`, `The task is ${late} day(s) overdue; priority ${task.priority}.`)
          : t(`أولويتها ${task.priority} ونسبة تقدمها ${task.progress}%.`, `Priority ${task.priority}; progress ${task.progress}%.`),
        recommendedAction: late > 0 ? t("حدد العائق والمالك والموعد الجديد قبل نهاية اليوم.", "Name the blocker, the owner and the new date before end of day.") : t("خصص أول كتلة عمل مركزة لهذه المهمة.", "Give this task the first focused work block."),
        severity: late > 0 || task.priority === "Critical" ? "critical" as const : "warning" as const,
        score: Math.round(scoreTask(task, now)),
        entityType: "task" as const,
        entityId: task.id,
      };
    });

  const paused = data.projects.filter((project) => project.status === "On Hold");
  if (paused.length > 0) {
    signals.push({
      id: "projects:on-hold",
      title: t(`اتخذ قرارًا بشأن ${paused.length} مشروع متوقف`, `Decide on ${paused.length} on-hold project(s)`),
      explanation: t("المشاريع المتوقفة تستهلك الانتباه دون تدفق إنجاز واضح.", "On-hold projects consume attention without a clear delivery flow."),
      recommendedAction: t("استأنف أو أغلق أو حدد شرطًا واضحًا لإعادة التفعيل.", "Resume, close, or set a clear reactivation condition."),
      severity: "warning",
      score: 62 + paused.length * 4,
      entityType: "workspace",
    });
  }

  const unread = data.notifications.filter((item) => !item.is_read).length;
  if (unread > 0) {
    signals.push({
      id: "notifications:unread",
      title: t(`صنّف ${unread} تنبيهات جديدة`, `Triage ${unread} new alert(s)`),
      explanation: t("التنبيهات غير المصنفة قد تخفي تغييرًا يؤثر على خطة اليوم.", "Untriaged alerts may hide a change that affects today's plan."),
      recommendedAction: t("حوّل كل تنبيه إلى إجراء أو متابعة أو أرشفة.", "Turn each alert into an action, a follow-up, or an archive."),
      severity: unread >= 5 ? "warning" : "info",
      score: 35 + unread * 3,
      entityType: "notification",
    });
  }

  if (signals.length === 0) {
    signals.push({
      id: "workspace:stable",
      title: t("مساحة العمل مستقرة", "Workspace is stable"),
      explanation: t("لا توجد مهام مفتوحة أو مخاطر تشغيلية ظاهرة حاليًا.", "No open tasks or visible operational risks right now."),
      recommendedAction: t("خطط للخطوة التالية وحدّث البيانات قبل نهاية اليوم.", "Plan the next step and update the data before end of day."),
      severity: "positive",
      score: 10,
      entityType: "workspace",
    });
  }

  return signals.sort((a, b) => b.score - a.score).slice(0, 8);
}
