import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { runExecutiveKernel } from "../../executive/executiveKernel";
import type { SignalSeverity } from "../../executive/types";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { MobileWorkspaceData } from "../../types/domain";
import { localizedText, type MobileLocale } from "../../i18n/language";

type Props = { data: MobileWorkspaceData; locale?: MobileLocale; onBack: () => void };

const severityLabel: Record<SignalSeverity, string> = {
  critical: "حرج",
  warning: "انتباه",
  positive: "مستقر",
  info: "معلومة",
};
const severityLabelEn: Record<SignalSeverity, string> = {
  critical: "Critical",
  warning: "Attention",
  positive: "Stable",
  info: "Info",
};

export function CommandCenterScreen({ data, locale = "ar", onBack }: Props) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const snapshot = runExecutiveKernel(data, Date.now(), locale);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>BASOUL · EXECUTIVE KERNEL</Text><Text style={styles.title}>{t("مركز القيادة", "Command center")}</Text></View>
        <TouchableOpacity onPress={onBack}><Text style={styles.back}>{t("رجوع", "Back")}</Text></TouchableOpacity>
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>{t("ماذا يجب أن تفعل الآن؟", "What should you do now?")}</Text>
        <Text style={styles.heroTitle}>{snapshot.headline}</Text>
        <Text style={styles.heroBrief}>{snapshot.brief}</Text>
        <Text style={styles.confidence}>{t("ثقة التحليل", "Analysis confidence")} {snapshot.confidence}%</Text>
      </View>

      <View style={styles.healthCard}>
        <Text style={styles.sectionTitle}>{t("صحة مساحة العمل", "Workspace health")}</Text>
        <Text style={styles.healthScore}>{snapshot.health.score}%</Text>
        {snapshot.health.factors.map((factor) => (
          <View key={factor.id} style={styles.factor}>
            <View style={styles.row}><Text style={styles.factorScore}>{factor.score}%</Text><Text style={styles.factorLabel}>{factor.label}</Text></View>
            <Text style={styles.explanation}>{factor.explanation}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>{t("القرارات التنفيذية", "Executive decisions")}</Text>
      {snapshot.signals.map((signal, index) => (
        <View key={signal.id} style={styles.card}>
          <View style={styles.row}><Text style={styles.badge}>{locale === "en" ? severityLabelEn[signal.severity] : severityLabel[signal.severity]}</Text><Text style={styles.rank}>#{index + 1}</Text></View>
          <Text style={styles.cardTitle}>{signal.title}</Text>
          <Text style={styles.explanation}>{signal.explanation}</Text>
          <Text style={styles.action}>{t("الإجراء:", "Action:")} {signal.recommendedAction}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>{t("المخاطر المتوقعة", "Predicted risks")}</Text>
      {snapshot.risks.length === 0 ? <View style={styles.card}><Text style={styles.cardTitle}>{t("لا توجد مخاطر تنبؤية واضحة حاليًا", "No clear predictive risks right now")}</Text></View> : null}
      {snapshot.risks.map((risk) => (
        <View key={risk.id} style={styles.card}>
          <View style={styles.row}><Text style={styles.badge}>{risk.probability}%</Text><Text style={styles.rank}>{t(`خلال ${risk.horizonDays} أيام`, `Within ${risk.horizonDays} days`)}</Text></View>
          <Text style={styles.cardTitle}>{risk.title}</Text>
          <Text style={styles.explanation}>{risk.reason}</Text>
          <Text style={styles.action}>{t("التخفيف:", "Mitigation:")} {risk.mitigation}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: tokens.colors.background },
  content: { padding: 18, paddingBottom: 42, gap: 14 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  back: { color: tokens.colors.accentText, fontWeight: "800" },
  eyebrow: { color: tokens.colors.accentText, fontSize: 10, fontWeight: "800", textAlign: "auto", writingDirection: "rtl" },
  title: { color: tokens.colors.text, fontSize: 27, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  hero: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 24, padding: 20 },
  heroLabel: { color: tokens.colors.accentText, textAlign: "auto", writingDirection: "rtl", fontWeight: "800" },
  heroTitle: { color: tokens.colors.text, textAlign: "auto", writingDirection: "rtl", fontWeight: "900", fontSize: 24, marginTop: 9 },
  heroBrief: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 8, lineHeight: 21 },
  confidence: { color: tokens.colors.accentText, marginTop: 12, textAlign: "auto", writingDirection: "rtl", fontWeight: "700" },
  healthCard: { backgroundColor: tokens.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: tokens.colors.border, padding: 17, gap: 12 },
  healthScore: { color: tokens.colors.accentText, fontSize: 38, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  sectionTitle: { color: tokens.colors.text, fontSize: 19, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 6 },
  factor: { borderTopWidth: 1, borderTopColor: tokens.colors.border, paddingTop: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  factorLabel: { color: tokens.colors.text, fontWeight: "800" },
  factorScore: { color: tokens.colors.accentText, fontWeight: "900" },
  card: { backgroundColor: tokens.colors.surface, borderRadius: 18, borderWidth: 1, borderColor: tokens.colors.border, padding: 16 },
  cardTitle: { color: tokens.colors.text, fontSize: 17, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 10 },
  explanation: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", lineHeight: 20, marginTop: 6 },
  action: { color: tokens.colors.text, textAlign: "auto", writingDirection: "rtl", fontWeight: "700", lineHeight: 20, marginTop: 10 },
  badge: { color: tokens.colors.accentText, fontWeight: "900" },
  rank: { color: tokens.colors.muted, fontWeight: "700" },
});
