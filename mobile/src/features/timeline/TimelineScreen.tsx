import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Screen } from "../../components/Screen";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { MobileWorkspaceData } from "../../types/domain";
import { formatRiyadhDate, formatRiyadhTime, riyadhDateKey, riyadhToday } from "../../dates/riyadh";
import { localizedText, type MobileLocale } from "../../i18n/language";

type TimelineItem = { id: string; date: string; time: string; title: string; meta: string; kind: "task" | "project" | "notification"; urgent: boolean };

function displayDate(value: string, locale: MobileLocale) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return formatRiyadhDate(date, { weekday: "short", day: "numeric", month: "short" }, locale);
}

export function TimelineScreen({ data, locale = "ar", onBack }: { data: MobileWorkspaceData; locale?: MobileLocale; onBack: () => void }) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const items = useMemo<TimelineItem[]>(() => {
    const today = riyadhToday();
    const taskItems = data.tasks.filter((task) => task.status !== "Done" && task.due_date).map((task) => ({ id: `task-${task.id}`, date: task.due_date!, time: t("موعد", "Due"), title: task.title, meta: `${task.priority} · ${task.status}`, kind: "task" as const, urgent: task.due_date! <= today }));
    const projectItems = data.projects.filter((project) => project.due_date && project.status !== "Completed").map((project) => ({ id: `project-${project.id}`, date: project.due_date!, time: t("تسليم", "Delivery"), title: project.name, meta: `${project.status} · ${project.progress}%`, kind: "project" as const, urgent: project.due_date! <= today }));
    const notificationItems = data.notifications.slice(0, 8).map((item) => ({ id: `notification-${item.id}`, date: riyadhDateKey(item.created_at), time: formatRiyadhTime(item.created_at, locale), title: item.title, meta: item.message || t("تنبيه تنفيذي", "Executive alert"), kind: "notification" as const, urgent: item.priority === "high" && !item.is_read }));
    return [...taskItems, ...projectItems, ...notificationItems].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 30);
  }, [data, locale]);

  return <Screen>
    <View style={styles.header}><View><Text style={styles.kicker}>EXECUTIVE TIMELINE</Text><Text style={styles.title}>{t("الخط الزمني", "Timeline")}</Text></View><TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>{t("عودة", "Back")}</Text></TouchableOpacity></View>
    <Text style={styles.summary}>{t("المواعيد والتسليمات والتنبيهات في مسار واحد.", "Deadlines, deliveries and alerts in one stream.")}</Text>
    {items.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>{t("لا توجد أحداث قادمة", "No upcoming events")}</Text><Text style={styles.empty}>{t("أضف مواعيد للمهام والمشاريع لتظهر هنا.", "Add due dates to tasks and projects to see them here.")}</Text></View> : items.map((item, index) => <View key={item.id} style={styles.row}>
      <View style={styles.rail}><View style={[styles.dot, item.urgent && styles.dotUrgent]} />{index < items.length - 1 ? <View style={styles.line} /> : null}</View>
      <View style={[styles.card, item.urgent && styles.cardUrgent]}><View style={styles.cardTop}><Text style={styles.time}>{item.time}</Text><Text style={styles.date}>{displayDate(item.date, locale)}</Text></View><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.meta}>{item.kind === "task" ? t("مهمة", "Task") : item.kind === "project" ? t("مشروع", "Project") : t("تنبيه", "Alert")} · {item.meta}</Text></View>
    </View>)}
  </Screen>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: tokens.space.md }, back: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 }, backText: { color: tokens.colors.accentText, fontWeight: "800" }, kicker: { color: tokens.colors.accentText, fontSize: 10, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" }, title: { color: tokens.colors.text, fontSize: 31, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" }, summary: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 10, marginBottom: 24 }, row: { flexDirection: "row", alignItems: "stretch" }, rail: { width: 26, alignItems: "center" }, dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: tokens.colors.primary, marginTop: 22 }, dotUrgent: { backgroundColor: tokens.colors.danger }, line: { width: 1, flex: 1, backgroundColor: tokens.colors.border, marginVertical: 5 }, card: { flex: 1, backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 16, marginBottom: 12 }, cardUrgent: { borderColor: tokens.colors.dangerBorder }, cardTop: { flexDirection: "row", justifyContent: "space-between" }, time: { color: tokens.colors.accentText, fontWeight: "800", fontSize: 12 }, date: { color: tokens.colors.muted, fontSize: 12 }, itemTitle: { color: tokens.colors.text, fontSize: 17, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 10 }, meta: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 6, lineHeight: 19 }, emptyCard: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: 24 }, emptyTitle: { color: tokens.colors.text, textAlign: "auto", writingDirection: "rtl", fontWeight: "900", fontSize: 18 }, empty: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 8 }
});
