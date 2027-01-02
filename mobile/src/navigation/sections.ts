import type { MobileLocale } from "../i18n/language";

// Every real section of the mobile app, in drawer order. Keys match the
// ScreenName union in mobile/App.tsx exactly, so the drawer navigates the
// existing state machine instead of introducing a second router.
export type MobileSectionKey =
  | "dashboard" | "projects" | "tasks" | "createTask" | "timeline"
  | "search" | "notifications" | "intelligence" | "architecture"
  | "governmentTransactions" | "clients" | "content" | "knowledge"
  | "finance" | "activity" | "administration" | "account";

export type MobileSection = { key: MobileSectionKey; ar: string; en: string; icon: string };

export const MOBILE_SECTIONS: readonly MobileSection[] = [
  { key: "dashboard", ar: "مركز القيادة", en: "Command center", icon: "⌂" },
  { key: "projects", ar: "المشاريع", en: "Projects", icon: "▦" },
  { key: "tasks", ar: "المهام", en: "Tasks", icon: "✓" },
  { key: "createTask", ar: "مهمة جديدة", en: "New task", icon: "+" },
  { key: "timeline", ar: "الخط الزمني", en: "Timeline", icon: "◷" },
  { key: "search", ar: "البحث الشامل", en: "Global search", icon: "⌕" },
  { key: "notifications", ar: "الإشعارات", en: "Notifications", icon: "♪" },
  { key: "intelligence", ar: "مركز القيادة الذكي", en: "Intelligence center", icon: "✦" },
  { key: "architecture", ar: "الذكاء المعماري", en: "Architectural intelligence", icon: "△" },
  { key: "governmentTransactions", ar: "المعاملات الحكومية", en: "Government transactions", icon: "▤" },
  { key: "clients", ar: "العملاء", en: "Clients", icon: "◍" },
  { key: "content", ar: "المحتوى", en: "Content", icon: "▶" },
  { key: "knowledge", ar: "المعرفة", en: "Knowledge", icon: "✎" },
  { key: "finance", ar: "المالية", en: "Finance", icon: "◈" },
  { key: "activity", ar: "النشاط", en: "Activity", icon: "≋" },
  { key: "administration", ar: "الإدارة والصلاحيات", en: "Administration & roles", icon: "⚙" },
  { key: "account", ar: "الحساب", en: "Account", icon: "◉" },
];

export function sectionLabel(section: MobileSection, locale: MobileLocale): string {
  return locale === "en" ? section.en : section.ar;
}
