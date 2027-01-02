import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Screen } from "../../components/Screen";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { Project } from "../../types/domain";
import { localizedText, type MobileLocale } from "../../i18n/language";

const statusLabels: Record<Project["status"], string> = { Planning: "تخطيط", Active: "نشط", "On Hold": "متوقف مؤقتًا", Completed: "مكتمل" };
const statusLabelsEn: Record<Project["status"], string> = { Planning: "Planning", Active: "Active", "On Hold": "On hold", Completed: "Completed" };

export function ProjectsScreen({ projects, locale = "ar", onBack }: { projects: Project[]; locale?: MobileLocale; onBack: () => void }) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  return (
    <Screen>
      <Header title={t("المشاريع", "Projects")} backLabel={t("عودة", "Back")} onBack={onBack} />
      <Text style={styles.summary}>{t(`${projects.length} مشروع مرتبط بحسابك`, `${projects.length} project(s) linked to your account`)}</Text>
      {projects.length === 0 ? <Text style={styles.empty}>{t("لا توجد مشاريع بعد.", "No projects yet.")}</Text> : projects.map((project) => (
        <View key={project.id} style={styles.card}>
          <View style={styles.cardTop}><Text style={styles.status}>{locale === "en" ? statusLabelsEn[project.status] : statusLabels[project.status]}</Text><Text style={styles.number}>{project.project_number || "PROJECT"}</Text></View>
          <Text style={styles.name}>{project.name}</Text>
          <Text style={styles.meta}>{project.client_name || t("بدون عميل", "No client")}{project.location ? ` · ${project.location}` : ""}</Text>
          <View style={styles.details}><Text style={styles.detail}>{t("المرحلة:", "Phase:")} {project.design_phase || t("غير محددة", "Not set")}</Text><Text style={styles.detail}>{t("الأولوية:", "Priority:")} {project.priority}</Text></View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, project.progress))}%` }]} /></View>
          <Text style={styles.progressText}>{project.progress}% {t("تقدم", "progress")}</Text>
        </View>
      ))}
    </Screen>
  );
}

function Header({ title, backLabel, onBack }: { title: string; backLabel: string; onBack: () => void }) {
  return <View style={styles.header}><Text style={styles.title}>{title}</Text><TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>{backLabel}</Text></TouchableOpacity></View>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: tokens.space.md },
  title: { color: tokens.colors.text, fontSize: 32, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  back: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 },
  backText: { color: tokens.colors.accentText, fontWeight: "800" },
  summary: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.sm, marginBottom: tokens.space.lg },
  empty: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.xl },
  card: { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.border, borderWidth: 1, borderRadius: tokens.radius.lg, padding: tokens.space.lg, marginBottom: tokens.space.md },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  status: { color: tokens.colors.success, fontWeight: "800" },
  number: { color: tokens.colors.muted, fontSize: 12 },
  name: { color: tokens.colors.text, fontSize: 22, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.md },
  meta: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 5 },
  details: { marginTop: tokens.space.md, gap: 4 },
  detail: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl" },
  progressTrack: { height: 7, backgroundColor: tokens.colors.background, borderRadius: 4, overflow: "hidden", marginTop: tokens.space.lg },
  progressFill: { height: "100%", backgroundColor: tokens.colors.primary },
  progressText: { color: tokens.colors.text, textAlign: "auto", writingDirection: "rtl", marginTop: 7, fontWeight: "800" },
});
