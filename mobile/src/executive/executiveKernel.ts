import type { MobileWorkspaceData } from "../types/domain";
import { buildDecisionSignals } from "./decisionEngine";
import { calculateWorkspaceHealth } from "./healthEngine";
import { predictWorkspaceRisks } from "./predictiveEngine";
import type { ExecutiveOperatingSnapshot } from "./types";
import { localizedText, type MobileLocale } from "../i18n/language";

export function runExecutiveKernel(data: MobileWorkspaceData, now = Date.now(), locale: MobileLocale = "ar"): ExecutiveOperatingSnapshot {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const health = calculateWorkspaceHealth(data, now, locale);
  const signals = buildDecisionSignals(data, now, locale);
  const risks = predictWorkspaceRisks(data, now, locale);
  const top = signals[0];
  const evidence = data.tasks.length + data.projects.length + data.notifications.length;
  const confidence = Math.max(55, Math.min(98, 60 + Math.min(30, evidence * 2)));

  return {
    generatedAt: new Date(now).toISOString(),
    headline: top.title,
    brief: t(`${health.score}% صحة مساحة العمل · ${signals.length} قرارات · ${risks.length} مخاطر متوقعة`, `${health.score}% workspace health · ${signals.length} decisions · ${risks.length} predicted risks`),
    confidence,
    health,
    signals,
    risks,
  };
}
