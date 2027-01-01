import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { OrganizationSnapshot } from "./context";

export function OrganizationBar({ snapshot, busy, onSelect, onRefresh }: { snapshot: OrganizationSnapshot | null; busy: boolean; onSelect: (id: string) => void; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const selected = snapshot?.selected ?? null;
  const memberships = snapshot?.memberships ?? [];
  // Once inside an organization the selector collapses to a compact switcher
  // showing only the current organization; the full list appears on demand.
  const showList = !selected || expanded;

  return <View style={styles.bar}>
    {selected ? <View style={styles.currentRow}>
      <Text selectable style={[styles.text, styles.current]} numberOfLines={1}>{selected.name} · {selected.role}</Text>
      {memberships.length > 1 ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="تبديل المؤسسة" accessibilityState={{ expanded }} disabled={busy} onPress={() => setExpanded((value) => !value)} style={styles.switchButton}><Text style={styles.switchText}>{expanded ? "إغلاق" : "تبديل"}</Text></TouchableOpacity> : null}
    </View>
      : <Text style={styles.text}>{busy ? "جارٍ التحقق من المؤسسة…" : memberships.length ? "اختر المؤسسة" : "لا توجد مؤسسة نشطة. أكمل إنشاء المؤسسة أو قبول الدعوة من واجهة الويب."}</Text>}
    {showList && memberships.length > 1 ? <ScrollView style={styles.selector} accessibilityLabel="اختيار المؤسسة">{memberships.map((membership) => <TouchableOpacity key={membership.organizationId} accessibilityRole="button" accessibilityState={{ selected: selected?.organizationId === membership.organizationId, disabled: busy }} disabled={busy} onPress={() => { setExpanded(false); onSelect(membership.organizationId); }} style={[styles.choice, selected?.organizationId === membership.organizationId && styles.choiceSelected]}><Text style={styles.text}>{membership.name} · {membership.role}</Text></TouchableOpacity>)}</ScrollView> : null}
    {showList && selected ? <Text selectable style={styles.id}>{selected.organizationId}</Text> : null}
    {showList && !busy ? <TouchableOpacity accessibilityRole="button" onPress={onRefresh} style={styles.choice}><Text style={styles.text}>تحديث المؤسسة</Text></TouchableOpacity> : null}
  </View>;
}
const styles = StyleSheet.create({ bar: { paddingHorizontal: tokens.space.lg, paddingVertical: tokens.space.sm, borderBottomWidth: 1, borderColor: tokens.colors.border }, currentRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.space.sm, minHeight: 44 }, current: { flex: 1, fontWeight: "700", textAlign: "auto", writingDirection: "rtl" }, switchButton: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md }, switchText: { color: tokens.colors.accentText, fontWeight: "800", textAlign: "auto", writingDirection: "rtl" }, selector: { maxHeight: tokens.space.xl * 6 }, text: { color: tokens.colors.textPrimary, textAlign: "auto", writingDirection: "rtl" }, id: { color: tokens.colors.textSecondary, fontSize: 10, textAlign: "left", writingDirection: "ltr", marginTop: tokens.space.xs }, choice: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.sm, marginTop: tokens.space.xs }, choiceSelected: { borderColor: tokens.colors.primary } });
