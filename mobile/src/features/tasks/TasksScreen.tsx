import { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Screen } from "../../components/Screen";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { Project, Task } from "../../types/domain";
import { riyadhToday } from "../../dates/riyadh";
import { localizedText, type MobileLocale } from "../../i18n/language";

type Filter = "Open" | "Overdue" | "All";
const statusLabels: Record<Task["status"], string> = { "To Do": "للعمل", "In Progress": "قيد التنفيذ", Review: "مراجعة", Done: "مكتملة" };
const priorityLabels: Record<Task["priority"], string> = { Low: "منخفضة", Medium: "متوسطة", High: "عالية", Critical: "حرجة" };
const statusLabelsEn: Record<Task["status"], string> = { "To Do": "To do", "In Progress": "In progress", Review: "Review", Done: "Done" };
const priorityLabelsEn: Record<Task["priority"], string> = { Low: "Low", Medium: "Medium", High: "High", Critical: "Critical" };

export function TasksScreen({ tasks, projects, locale = "ar", onBack, onCreate, onAdvance }: { tasks: Task[]; projects: Project[]; locale?: MobileLocale; onBack: () => void; onCreate: () => void; onAdvance: (task: Task) => void }) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [filter, setFilter] = useState<Filter>("Open");
  const today = riyadhToday();
  const filtered = useMemo(() => tasks.filter((task) => filter === "All" || (filter === "Open" ? task.status !== "Done" : task.status !== "Done" && Boolean(task.due_date && task.due_date < today))).sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999")), [tasks, filter, today]);
  const projectName = (id: string) => projects.find((project) => project.id === id)?.name || t("مشروع غير متاح", "Project unavailable");

  return <Screen>
    <View style={styles.header}><Text style={styles.title}>{t("المهام", "Tasks")}</Text><TouchableOpacity onPress={onBack} style={styles.outline}><Text style={styles.outlineText}>{t("عودة", "Back")}</Text></TouchableOpacity></View>
    <View style={styles.toolbar}><TouchableOpacity style={styles.create} onPress={onCreate}><Text style={styles.createText}>{t("+ مهمة جديدة", "+ New task")}</Text></TouchableOpacity><Text style={styles.summary}>{filtered.length} {t("مهمة", "task(s)")}</Text></View>
    <View style={styles.filters}>{(["Open", "Overdue", "All"] as Filter[]).map((item) => <TouchableOpacity key={item} onPress={() => setFilter(item)} style={[styles.filter, filter === item && styles.filterActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item === "Open" ? t("مفتوحة", "Open") : item === "Overdue" ? t("متأخرة", "Overdue") : t("الكل", "All")}</Text></TouchableOpacity>)}</View>
    {filtered.length === 0 ? <Text style={styles.empty}>{t("لا توجد مهام ضمن هذا التصنيف.", "No tasks in this category.")}</Text> : filtered.map((task) => {
      const overdue = task.status !== "Done" && Boolean(task.due_date && task.due_date < today);
      return <View key={task.id} style={[styles.card, overdue && styles.cardDanger]}>
        <View style={styles.cardTop}><Text style={[styles.priority, task.priority === "Critical" && styles.critical]}>{locale === "en" ? priorityLabelsEn[task.priority] : priorityLabels[task.priority]}</Text><Text style={styles.status}>{locale === "en" ? statusLabelsEn[task.status] : statusLabels[task.status]}</Text></View>
        <Text style={styles.name}>{task.title}</Text>
        <Text style={styles.project}>{projectName(task.project_id)}</Text>
        <View style={styles.metaRow}><Text style={[styles.date, overdue && styles.danger]}>{task.due_date ? (overdue ? t(`متأخرة · ${task.due_date}`, `Overdue · ${task.due_date}`) : t(`الموعد · ${task.due_date}`, `Due · ${task.due_date}`)) : t("بدون موعد", "No due date")}</Text><Text style={styles.progress}>{task.progress}%</Text></View>
        <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(0, Math.min(100, task.progress))}%` }]} /></View>
        {task.status !== "Done" ? <TouchableOpacity style={styles.advance} onPress={() => onAdvance(task)}><Text style={styles.advanceText}>{t("تحديث للمرحلة التالية", "Move to next stage")}</Text></TouchableOpacity> : null}
      </View>;
    })}
  </Screen>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: tokens.space.md }, title: { color: tokens.colors.text, fontSize: 32, fontWeight: "900" },
  outline: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 }, outlineText: { color: tokens.colors.accentText, fontWeight: "800" },
  toolbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: tokens.space.md }, create: { backgroundColor: tokens.colors.primary, borderRadius: tokens.radius.md, paddingHorizontal: 15, paddingVertical: 11 }, createText: { color: tokens.colors.textPrimary, fontWeight: "900" }, summary: { color: tokens.colors.muted },
  filters: { flexDirection: "row", gap: 8, marginVertical: tokens.space.lg }, filter: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }, filterActive: { backgroundColor: tokens.colors.primary, borderColor: tokens.colors.primary }, filterText: { color: tokens.colors.muted, fontWeight: "800" }, filterTextActive: { color: tokens.colors.textPrimary },
  empty: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.xl }, card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.lg, marginBottom: tokens.space.md }, cardDanger: { borderColor: tokens.colors.dangerBorder },
  cardTop: { flexDirection: "row", justifyContent: "space-between" }, priority: { color: tokens.colors.accentText, fontWeight: "900" }, critical: { color: tokens.colors.danger }, status: { color: tokens.colors.success, fontWeight: "800" }, name: { color: tokens.colors.text, fontSize: 20, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 12 }, project: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 5 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 15 }, date: { color: tokens.colors.muted }, danger: { color: tokens.colors.danger }, progress: { color: tokens.colors.text, fontWeight: "800" }, track: { height: 7, backgroundColor: tokens.colors.background, borderRadius: 5, overflow: "hidden", marginTop: 9 }, fill: { height: "100%", backgroundColor: tokens.colors.primary }, advance: { alignSelf: "flex-start", marginTop: 14, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.sm, paddingHorizontal: 12, paddingVertical: 9 }, advanceText: { color: tokens.colors.accentText, fontWeight: "800" },
});
