import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Screen } from "../../components/Screen";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { Notification } from "../../types/domain";
import { formatRiyadhDate } from "../../dates/riyadh";
import { localizedText, type MobileLocale } from "../../i18n/language";
import type { OrganizationContext } from "../../organizations/context";
import { PushSettingsPanel } from "./PushSettingsPanel";

// Web parity (2027-01-02): search, all/unread/priority filters, mark-all,
// toggle read and delete — same behaviour as features/notifications on web.
// Screen body follows the app locale (first body extracted to English).
type Filter = "all" | "unread" | Notification["priority"];

export function NotificationsScreen({ notifications, locale = "ar", onBack, onRead, onToggleRead, onMarkAll, onDelete, context }: {
  notifications: Notification[];
  locale?: MobileLocale;
  onBack: () => void;
  onRead: (id: string) => void;
  onToggleRead?: (notification: Notification) => void;
  onMarkAll?: () => void;
  onDelete?: (id: string) => void;
  context?: OrganizationContext;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const unread = notifications.filter((item) => !item.is_read).length;
  const filtered = useMemo(() => notifications.filter((item) => {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || [item.title, item.message].some((v) => (v ?? "").toLowerCase().includes(q));
    const matchesFilter = filter === "all" || (filter === "unread" ? !item.is_read : item.priority === filter);
    return matchesQuery && matchesFilter;
  }), [notifications, query, filter]);
  const filters: [Filter, string][] = [
    ["all", t("الكل", "All")],
    ["unread", t("غير المقروءة", "Unread")],
    ["high", t("عالية", "High")],
    ["medium", t("متوسطة", "Medium")],
    ["info", t("معلومات", "Info")],
  ];
  const priorityLabel = (p: Notification["priority"]) =>
    p === "high" ? t("عاجل", "Urgent") : p === "medium" ? t("مهم", "Important") : t("معلومة", "Info");
  return (
    <Screen>
      <View style={styles.header}><Text style={styles.title}>{t("الإشعارات", "Notifications")}</Text><TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>{t("عودة", "Back")}</Text></TouchableOpacity></View>
      <Text style={styles.summary}>{unread} {t("غير مقروء", "unread")}</Text>
      {context ? <PushSettingsPanel context={context} /> : null}
      {onMarkAll && unread > 0 ? (
        <TouchableOpacity onPress={onMarkAll} style={styles.markAll} accessibilityRole="button" accessibilityLabel={t("تعليم الكل كمقروء", "Mark all as read")}>
          <Text style={styles.markAllText}>{t("تعليم الكل كمقروء", "Mark all as read")}</Text>
        </TouchableOpacity>
      ) : null}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t("ابحث في الإشعارات…", "Search notifications…")}
        placeholderTextColor={tokens.colors.muted}
        accessibilityLabel={t("بحث في الإشعارات", "Search notifications")}
        style={styles.searchInput}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {filters.map(([value, label]) => (
          <TouchableOpacity key={value} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: filter === value }} onPress={() => setFilter(value)} style={[styles.chip, filter === value && styles.chipActive]}>
            <Text style={styles.chipText}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {filtered.length === 0 ? <Text style={styles.empty}>{t("لا توجد إشعارات مطابقة.", "No matching notifications.")}</Text> : filtered.map((item) => (
        <View key={item.id} style={[styles.card, !item.is_read && styles.unread]}>
          <TouchableOpacity onPress={() => !item.is_read && onRead(item.id)}>
            <View style={styles.cardTop}><Text style={styles.priority}>{priorityLabel(item.priority)}</Text><Text style={styles.date}>{formatRiyadhDate(item.created_at)}</Text></View>
            <Text style={styles.name}>{item.title}</Text>
            {item.message ? <Text style={styles.message}>{item.message}</Text> : null}
            {!item.is_read ? <Text style={styles.hint}>{t("اضغط لتحديده كمقروء", "Tap to mark as read")}</Text> : null}
          </TouchableOpacity>
          <View style={styles.actions}>
            {onToggleRead ? (
              <TouchableOpacity onPress={() => onToggleRead(item)} accessibilityRole="button" accessibilityLabel={item.is_read ? t("تعليم كغير مقروء", "Mark as unread") : t("تعليم كمقروء", "Mark as read")} style={styles.action}>
                <Text style={styles.actionText}>{item.is_read ? t("غير مقروء", "Unread") : t("مقروء", "Read")}</Text>
              </TouchableOpacity>
            ) : null}
            {onDelete ? (
              <TouchableOpacity onPress={() => onDelete(item.id)} accessibilityRole="button" accessibilityLabel={t("حذف الإشعار", "Delete notification")} style={styles.action}>
                <Text style={styles.deleteText}>{t("حذف", "Delete")}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: tokens.space.md },
  title: { color: tokens.colors.text, fontSize: 32, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  back: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 },
  backText: { color: tokens.colors.accentText, fontWeight: "800" },
  summary: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.sm, marginBottom: tokens.space.md },
  markAll: { alignSelf: "flex-start", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9, marginBottom: tokens.space.md },
  markAllText: { color: tokens.colors.accentText, fontWeight: "800" },
  searchInput: { minHeight: 48, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, color: tokens.colors.text, textAlign: "auto", writingDirection: "rtl", marginBottom: tokens.space.sm },
  chipRow: { gap: tokens.space.sm, paddingVertical: tokens.space.xs, marginBottom: tokens.space.md },
  chip: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: tokens.space.md },
  chipActive: { borderColor: tokens.colors.primary, backgroundColor: tokens.colors.surface },
  chipText: { color: tokens.colors.text, fontWeight: "800" },
  empty: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.xl },
  card: { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.border, borderWidth: 1, borderRadius: tokens.radius.md, padding: tokens.space.lg, marginBottom: tokens.space.sm },
  unread: { borderColor: tokens.colors.primary },
  cardTop: { flexDirection: "row", justifyContent: "space-between" },
  priority: { color: tokens.colors.accentText, fontWeight: "900" },
  date: { color: tokens.colors.muted, fontSize: 12 },
  name: { color: tokens.colors.text, fontSize: 18, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.sm },
  message: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", lineHeight: 22, marginTop: 5 },
  hint: { color: tokens.colors.success, textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.sm, fontSize: 12 },
  actions: { flexDirection: "row", gap: tokens.space.sm, marginTop: tokens.space.md },
  action: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md },
  actionText: { color: tokens.colors.accentText, fontWeight: "800" },
  deleteText: { color: tokens.colors.danger, fontWeight: "800" },
});
