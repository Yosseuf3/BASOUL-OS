import { Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../i18n/LocalizedText";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { localizedText, type MobileLocale } from "../i18n/language";
import { MOBILE_SECTIONS, sectionLabel, type MobileSectionKey } from "../navigation/sections";

// Side drawer over the existing screen state machine: tapping a section
// calls the same setScreen the dashboard quick actions use, then closes.
// Layout stays forceRTL (rows start from the right in both languages until
// screens are fully localized); labels switch with the locale.
export function AppDrawer({ open, locale, current, organizationName, onClose, onNavigate }: {
  open: boolean;
  locale: MobileLocale;
  current: MobileSectionKey;
  organizationName: string | null;
  onClose: () => void;
  onNavigate: (screen: MobileSectionKey) => void;
}) {
  if (!open) return null;
  const direction = locale === "en" ? "ltr" : "rtl";
  return <View style={styles.overlay} accessibilityViewIsModal>
    <Pressable style={styles.backdrop} accessibilityRole="button" accessibilityLabel={localizedText(locale, "إغلاق القائمة", "Close menu")} onPress={onClose} />
    <View style={styles.panel}>
      <View style={styles.panelHeader}>
        <Text style={[styles.panelTitle, { writingDirection: direction }]}>{localizedText(locale, "القائمة", "Menu")}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "إغلاق القائمة", "Close menu")} onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></TouchableOpacity>
      </View>
      {organizationName ? <Text selectable numberOfLines={2} style={[styles.organization, { writingDirection: direction }]}>{organizationName}</Text> : null}
      <ScrollView>
        {MOBILE_SECTIONS.map((section) => {
          const active = section.key === current;
          return <TouchableOpacity key={section.key} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={sectionLabel(section, locale)} onPress={() => { onNavigate(section.key); onClose(); }} style={[styles.item, active && styles.itemActive]}>
            <Text style={[styles.itemIcon, active && styles.itemTextActive]}>{section.icon}</Text>
            <Text style={[styles.itemText, active && styles.itemTextActive, { writingDirection: direction }]}>{sectionLabel(section, locale)}</Text>
          </TouchableOpacity>;
        })}
      </ScrollView>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 50, flexDirection: "row" },
  backdrop: { flex: 1, backgroundColor: tokens.colors.background, opacity: 0.72 },
  panel: { width: 288, maxWidth: "84%", backgroundColor: tokens.colors.surface, borderStartWidth: 1, borderColor: tokens.colors.border, paddingHorizontal: tokens.space.md, paddingTop: tokens.space.lg, paddingBottom: tokens.space.md },
  panelHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  panelTitle: { color: tokens.colors.textPrimary, fontSize: 20, fontWeight: "900", textAlign: "auto" },
  closeButton: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  closeText: { color: tokens.colors.textPrimary, fontSize: 28, fontWeight: "700" },
  organization: { color: tokens.colors.accentText, fontSize: 15, fontWeight: "800", textAlign: "auto", marginBottom: tokens.space.md },
  item: { flexDirection: "row", alignItems: "center", gap: tokens.space.md, minHeight: 52, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, marginBottom: tokens.space.xs },
  itemActive: { backgroundColor: tokens.colors.background, borderWidth: 1, borderColor: tokens.colors.primary },
  itemIcon: { color: tokens.colors.accentText, fontSize: 19, fontWeight: "900", width: 26, textAlign: "center" },
  itemText: { flex: 1, color: tokens.colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "auto" },
  itemTextActive: { color: tokens.colors.accentText, fontWeight: "900" },
});
