import { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Screen } from "../../components/Screen";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { MobileWorkspaceData } from "../../types/domain";
import { localizedText, type MobileLocale } from "../../i18n/language";

type Result = { id: string; type: string; title: string; subtitle: string };

export function GlobalSearchScreen({ data, locale = "ar", onBack }: { data: MobileWorkspaceData; locale?: MobileLocale; onBack: () => void }) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [query, setQuery] = useState("");
  const results = useMemo<Result[]>(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return [];
    const projects = data.projects.filter((item) => [item.name, item.client_name, item.project_number, item.location].some((value) => value?.toLocaleLowerCase().includes(needle))).map((item) => ({ id: `p-${item.id}`, type: t("مشروع", "Project"), title: item.name, subtitle: `${item.status} · ${item.progress}%` }));
    const tasks = data.tasks.filter((item) => item.title.toLocaleLowerCase().includes(needle)).map((item) => ({ id: `t-${item.id}`, type: t("مهمة", "Task"), title: item.title, subtitle: `${item.priority} · ${item.status}` }));
    const notifications = data.notifications.filter((item) => `${item.title} ${item.message || ""}`.toLocaleLowerCase().includes(needle)).map((item) => ({ id: `n-${item.id}`, type: t("تنبيه", "Alert"), title: item.title, subtitle: item.message || t("بدون تفاصيل", "No details") }));
    return [...projects, ...tasks, ...notifications].slice(0, 30);
  }, [data, query, locale]);

  return <Screen>
    <View style={styles.header}><View><Text style={styles.kicker}>GLOBAL SEARCH</Text><Text style={styles.title}>{t("بحث شامل", "Global search")}</Text></View><TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>{t("عودة", "Back")}</Text></TouchableOpacity></View>
    <TextInput autoFocus value={query} onChangeText={setQuery} style={styles.input} placeholder={t("ابحث في المشاريع والمهام والتنبيهات", "Search projects, tasks and alerts")} placeholderTextColor={tokens.colors.muted} textAlign={locale === "en" ? "left" : "right"} />
    {!query.trim() ? <Text style={styles.hint}>{t("اكتب اسم مشروع، عميل، مهمة أو كلمة من تنبيه.", "Type a project, client or task name, or a word from an alert.")}</Text> : results.length === 0 ? <Text style={styles.hint}>{t("لا توجد نتائج مطابقة.", "No matching results.")}</Text> : results.map((result) => <View key={result.id} style={styles.card}><View style={styles.top}><Text style={styles.badge}>{result.type}</Text><Text style={styles.resultTitle}>{result.title}</Text></View><Text style={styles.subtitle}>{result.subtitle}</Text></View>)}
  </Screen>;
}
const styles = StyleSheet.create({ header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: tokens.space.md }, back: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 }, backText: { color: tokens.colors.accentText, fontWeight: "800" }, kicker: { color: tokens.colors.accentText, fontSize: 10, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" }, title: { color: tokens.colors.text, fontSize: 31, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" }, input: { backgroundColor: tokens.colors.surface, color: tokens.colors.text, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 16, paddingVertical: 15, marginTop: 24, fontSize: 16 }, hint: { color: tokens.colors.muted, textAlign: "center", marginTop: 34 }, card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 16, marginTop: 12 }, top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, badge: { color: tokens.colors.accentText, fontWeight: "900", fontSize: 12 }, resultTitle: { color: tokens.colors.text, fontWeight: "900", fontSize: 17, flex: 1, textAlign: "auto", writingDirection: "rtl", marginStart: 12 }, subtitle: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 8 } });
