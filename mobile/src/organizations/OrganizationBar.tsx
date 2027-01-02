import { useState } from "react";
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../i18n/LocalizedText";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { localizedText, type MobileLocale } from "../i18n/language";
import type { OrganizationSnapshot } from "./context";

// Real organization logo (organizations.logo_path, private bucket, signed
// URL) renders when present; the monogram is only a fallback when the
// organization has no logo yet or the image fails to load.
export function organizationMonogram(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "؟";
  return trimmed.charAt(0).toUpperCase();
}

export function OrganizationBar({ snapshot, busy, onSelect, onRefresh, locale = "ar" }: { snapshot: OrganizationSnapshot | null; busy: boolean; onSelect: (id: string) => void; onRefresh: () => void; locale?: MobileLocale }) {
  const [expanded, setExpanded] = useState(false);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const selected = snapshot?.selected ?? null;
  const memberships = snapshot?.memberships ?? [];
  const direction = locale === "en" ? "ltr" : "rtl";
  // Once inside an organization the selector collapses to a compact switcher
  // showing only the current organization; the full list appears on demand.
  const showList = !selected || expanded;

  return <View style={styles.bar}>
    {selected ? <View style={styles.currentRow}>
      {selected.logoUrl && failedLogoUrl !== selected.logoUrl
        ? <Image source={{ uri: selected.logoUrl }} onError={() => setFailedLogoUrl(selected.logoUrl ?? null)} accessibilityLabel={localizedText(locale, "لوجو المنشأة", "Organization logo")} style={styles.logo} resizeMode="contain" />
        : <View style={styles.monogram} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Text style={styles.monogramText}>{organizationMonogram(selected.name)}</Text></View>}
      <View style={styles.identity}>
        <Text selectable style={[styles.current, { writingDirection: direction }]} numberOfLines={2}>{selected.name}</Text>
        <Text style={[styles.role, { writingDirection: direction }]} numberOfLines={1}>{selected.role}</Text>
      </View>
      {memberships.length > 1 ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "تبديل المؤسسة", "Switch organization")} accessibilityState={{ expanded }} disabled={busy} onPress={() => setExpanded((value) => !value)} style={styles.switchButton}><Text style={[styles.switchText, { writingDirection: direction }]}>{expanded ? localizedText(locale, "إغلاق", "Close") : localizedText(locale, "تبديل", "Switch")}</Text></TouchableOpacity> : null}
    </View>
      : <Text style={[styles.text, { writingDirection: direction }]}>{busy ? localizedText(locale, "جارٍ التحقق من المؤسسة…", "Verifying organization…") : memberships.length ? localizedText(locale, "اختر المؤسسة", "Choose an organization") : localizedText(locale, "لا توجد مؤسسة نشطة. أكمل إنشاء المؤسسة أو قبول الدعوة من واجهة الويب.", "No active organization. Finish creating one or accept an invitation on the web.")}</Text>}
    {showList && memberships.length > 1 ? <ScrollView style={styles.selector} accessibilityLabel={localizedText(locale, "اختيار المؤسسة", "Choose organization")}>{memberships.map((membership) => <TouchableOpacity key={membership.organizationId} accessibilityRole="button" accessibilityState={{ selected: selected?.organizationId === membership.organizationId, disabled: busy }} disabled={busy} onPress={() => { setExpanded(false); onSelect(membership.organizationId); }} style={[styles.choice, selected?.organizationId === membership.organizationId && styles.choiceSelected]}><Text style={[styles.text, { writingDirection: direction }]}>{membership.name} · {membership.role}</Text></TouchableOpacity>)}</ScrollView> : null}
    {showList && selected ? <Text selectable style={styles.id}>{selected.organizationId}</Text> : null}
    {showList && !busy ? <TouchableOpacity accessibilityRole="button" onPress={onRefresh} style={styles.choice}><Text style={[styles.text, { writingDirection: direction }]}>{localizedText(locale, "تحديث المؤسسة", "Refresh organization")}</Text></TouchableOpacity> : null}
  </View>;
}
const styles = StyleSheet.create({ bar: { paddingHorizontal: tokens.space.lg, paddingVertical: tokens.space.sm, borderBottomWidth: 1, borderColor: tokens.colors.border }, currentRow: { flexDirection: "row", alignItems: "center", gap: tokens.space.md, minHeight: 56 }, logo: { width: 52, height: 52, borderRadius: tokens.radius.md, backgroundColor: tokens.colors.surface }, monogram: { width: 52, height: 52, borderRadius: tokens.radius.md, borderWidth: 1.5, borderColor: tokens.colors.primary, backgroundColor: tokens.colors.surface, alignItems: "center", justifyContent: "center" }, monogramText: { color: tokens.colors.accentText, fontSize: 24, fontWeight: "900" }, identity: { flex: 1 }, current: { color: tokens.colors.textPrimary, fontSize: 19, lineHeight: 26, fontWeight: "900", textAlign: "auto" }, role: { color: tokens.colors.accentText, fontSize: 13, fontWeight: "800", textAlign: "auto", marginTop: 2 }, switchButton: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md }, switchText: { color: tokens.colors.accentText, fontWeight: "800", textAlign: "auto" }, selector: { maxHeight: tokens.space.xl * 6 }, text: { color: tokens.colors.textPrimary, textAlign: "auto" }, id: { color: tokens.colors.textSecondary, fontSize: 10, textAlign: "left", writingDirection: "ltr", marginTop: tokens.space.xs }, choice: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.sm, marginTop: tokens.space.xs }, choiceSelected: { borderColor: tokens.colors.primary } });
