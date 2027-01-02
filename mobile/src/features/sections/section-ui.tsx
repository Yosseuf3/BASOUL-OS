import type { PropsWithChildren, ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";

// Shared building blocks for the five section screens, in the same visual
// language as TasksScreen / CreateTaskScreen (tokens only, RTL text via
// textAlign "auto" + writingDirection "rtl", inputs keep physical right).

export function SectionScreen({ title, subtitle, onBack, children }: PropsWithChildren<{
  title: string;
  subtitle: string;
  onBack: () => void;
}>) {
  return <Screen>
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="عودة" onPress={onBack} style={styles.outline}>
        <Text style={styles.outlineText}>عودة</Text>
      </TouchableOpacity>
    </View>
    {children}
  </Screen>;
}

export function LoadingState() {
  return <View style={styles.center}><ActivityIndicator color={tokens.colors.primary} size="large" /></View>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <View style={styles.card}>
    <Text accessibilityRole="alert" style={styles.error}>{message}</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="إعادة المحاولة" onPress={onRetry} style={styles.retry}>
      <Text style={styles.retryText}>إعادة المحاولة</Text>
    </TouchableOpacity>
  </View>;
}

export function EmptyState({ text, actionLabel, onAction }: { text: string; actionLabel?: string; onAction?: () => void }) {
  return <View style={styles.card}>
    <Text style={styles.empty}>{text}</Text>
    {actionLabel && onAction ? (
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onAction} style={styles.retry}>
        <Text style={styles.retryText}>{actionLabel}</Text>
      </TouchableOpacity>
    ) : null}
  </View>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <TextInput
    value={value}
    onChangeText={onChange}
    style={styles.search}
    placeholder={placeholder}
    placeholderTextColor={tokens.colors.muted}
    textAlign="right"
    accessibilityLabel={placeholder}
  />;
}

export function SummaryRow({ entries }: { entries: Array<{ label: string; value: number | string }> }) {
  return <View style={styles.summaryRow}>
    {entries.map((entry) => (
      <View key={entry.label} style={styles.summaryCell}>
        <Text style={styles.summaryValue}>{entry.value}</Text>
        <Text style={styles.summaryLabel}>{entry.label}</Text>
      </View>
    ))}
  </View>;
}

export function ChipRow<T extends string>({ options, value, onChange }: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return <View style={styles.chips}>
    {options.map((option) => {
      const active = option.value === value;
      return <TouchableOpacity
        key={option.value}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={option.label}
        onPress={() => onChange(option.value)}
        style={[styles.chip, active && styles.chipActive]}
      >
        <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
      </TouchableOpacity>;
    })}
  </View>;
}

export function CreateButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.create}>
    <Text style={styles.createText}>+ {label}</Text>
  </TouchableOpacity>;
}

export function CardActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return <View style={styles.cardActions}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="تعديل" onPress={onEdit} style={styles.actionButton}>
      <Text style={styles.actionText}>تعديل</Text>
    </TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="حذف" onPress={onDelete} style={[styles.actionButton, styles.deleteButton]}>
      <Text style={[styles.actionText, styles.deleteText]}>حذف</Text>
    </TouchableOpacity>
  </View>;
}

export function DeleteConfirm({ title, text, busy, onCancel, onConfirm }: {
  title: string;
  text: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return <View style={[styles.card, styles.confirmCard]}>
    <Text style={styles.confirmTitle}>{title}</Text>
    <Text style={styles.confirmText}>{text}</Text>
    <View style={styles.cardActions}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="إلغاء" disabled={busy} onPress={onCancel} style={styles.actionButton}>
        <Text style={styles.actionText}>إلغاء</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="تأكيد الحذف" disabled={busy} onPress={onConfirm} style={[styles.actionButton, styles.deleteButton]}>
        {busy ? <ActivityIndicator color={tokens.colors.danger} /> : <Text style={[styles.actionText, styles.deleteText]}>حذف نهائي</Text>}
      </TouchableOpacity>
    </View>
  </View>;
}

export function FormShell({ title, saving, error, onCancel, onSave, children }: PropsWithChildren<{
  title: string;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: () => void;
}>) {
  return <View style={styles.card}>
    <Text style={styles.formTitle}>{title}</Text>
    {children}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <View style={styles.formActions}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="إلغاء" disabled={saving} onPress={onCancel} style={styles.actionButton}>
        <Text style={styles.actionText}>إلغاء</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="حفظ" disabled={saving} onPress={onSave} style={[styles.save, saving && styles.saveBusy]}>
        {saving ? <ActivityIndicator color={tokens.colors.textPrimary} /> : <Text style={styles.saveText}>حفظ</Text>}
      </TouchableOpacity>
    </View>
  </View>;
}

export function Field({ label, value, onChange, placeholder, multiline, keyboardType, maxLength }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: "default" | "email-address" | "phone-pad" | "decimal-pad";
  maxLength?: number;
}) {
  return <View>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      style={[styles.input, multiline && styles.inputMultiline]}
      placeholder={placeholder}
      placeholderTextColor={tokens.colors.muted}
      textAlign="right"
      multiline={multiline}
      keyboardType={keyboardType ?? "default"}
      maxLength={maxLength}
      accessibilityLabel={label}
    />
  </View>;
}

export function OptionList({ label, options, value, onChange }: {
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return <View>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.options}>
      {options.map((option) => {
        const active = option.value === value;
        return <TouchableOpacity
          key={option.value || "none"}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          accessibilityLabel={`${label}: ${option.label}`}
          onPress={() => onChange(option.value)}
          style={[styles.option, active && styles.optionActive]}
        >
          <Text style={[styles.optionText, active && styles.optionTextActive]} numberOfLines={1}>{option.label}</Text>
        </TouchableOpacity>;
      })}
    </View>
  </View>;
}

export function ToggleField({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <TouchableOpacity
    accessibilityRole="switch"
    accessibilityState={{ checked: value }}
    accessibilityLabel={label}
    onPress={() => onChange(!value)}
    style={[styles.option, value && styles.optionActive, styles.toggle]}
  >
    <Text style={[styles.optionText, value && styles.optionTextActive]}>{value ? "★ " : "☆ "}{label}</Text>
  </TouchableOpacity>;
}

export function MetaLine({ children }: { children: ReactNode }) {
  return <Text style={styles.meta}>{children}</Text>;
}

export const sectionStyles = StyleSheet.create({
  card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.lg, marginBottom: tokens.space.md },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badge: { color: tokens.colors.accentText, fontWeight: "900" },
  badgeSuccess: { color: tokens.colors.success, fontWeight: "800" },
  name: { color: tokens.colors.text, fontSize: 20, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 10 },
  body: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 5, lineHeight: 21 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
  meta: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl" },
  toolbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginVertical: tokens.space.md },
  count: { color: tokens.colors.muted, fontWeight: "800" },
});

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginTop: tokens.space.md, marginBottom: tokens.space.md },
  headerCopy: { flex: 1 },
  title: { color: tokens.colors.text, fontSize: 32, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  subtitle: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 4 },
  outline: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 },
  outlineText: { color: tokens.colors.accentText, fontWeight: "800" },
  center: { paddingVertical: tokens.space.xl, alignItems: "center" },
  card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.lg, marginBottom: tokens.space.md },
  confirmCard: { borderColor: tokens.colors.dangerBorder },
  confirmTitle: { color: tokens.colors.text, fontSize: 18, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  confirmText: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 6, lineHeight: 21 },
  empty: { color: tokens.colors.muted, textAlign: "center", writingDirection: "rtl" },
  error: { color: tokens.colors.danger, textAlign: "auto", writingDirection: "rtl", marginTop: 10, lineHeight: 21 },
  retry: { alignSelf: "center", marginTop: 14, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: tokens.colors.accentText, fontWeight: "800" },
  search: { color: tokens.colors.text, backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 12, marginBottom: tokens.space.md },
  summaryRow: { flexDirection: "row", gap: 8, marginBottom: tokens.space.md },
  summaryCell: { flex: 1, backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingVertical: 10, alignItems: "center" },
  summaryValue: { color: tokens.colors.text, fontSize: 18, fontWeight: "900" },
  summaryLabel: { color: tokens.colors.muted, fontSize: 11, fontWeight: "700", textAlign: "center", writingDirection: "rtl", marginTop: 2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: tokens.space.md },
  chip: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { backgroundColor: tokens.colors.primary, borderColor: tokens.colors.primary },
  chipText: { color: tokens.colors.muted, fontWeight: "800" },
  chipTextActive: { color: tokens.colors.textPrimary },
  create: { backgroundColor: tokens.colors.primary, borderRadius: tokens.radius.md, paddingHorizontal: 15, paddingVertical: 11 },
  createText: { color: tokens.colors.textPrimary, fontWeight: "900" },
  cardActions: { flexDirection: "row", gap: 8, marginTop: 14 },
  actionButton: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.sm, paddingHorizontal: 14, paddingVertical: 9, minHeight: 40, justifyContent: "center" },
  actionText: { color: tokens.colors.accentText, fontWeight: "800" },
  deleteButton: { borderColor: tokens.colors.dangerBorder },
  deleteText: { color: tokens.colors.danger },
  formTitle: { color: tokens.colors.text, fontSize: 20, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  formActions: { flexDirection: "row", gap: 8, marginTop: 18, alignItems: "stretch" },
  save: { flex: 1, backgroundColor: tokens.colors.primary, borderRadius: tokens.radius.md, padding: 14, alignItems: "center", justifyContent: "center" },
  saveBusy: { opacity: 0.7 },
  saveText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 16 },
  label: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", fontWeight: "800", marginBottom: 8, marginTop: 12 },
  input: { color: tokens.colors.text, backgroundColor: tokens.colors.background, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  inputMultiline: { minHeight: 88, textAlignVertical: "top" },
  options: { gap: 8 },
  option: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 11 },
  optionActive: { backgroundColor: tokens.colors.primary, borderColor: tokens.colors.primary },
  optionText: { color: tokens.colors.text, textAlign: "auto", writingDirection: "rtl", fontWeight: "700" },
  optionTextActive: { color: tokens.colors.textPrimary },
  toggle: { marginTop: 14 },
  meta: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 4 },
});
