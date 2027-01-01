import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlBadge, YvlButton, YvlCard, YvlTextInput } from "../../components/yvl-primitives";
import type { OrganizationContext } from "../../organizations/context";
import {
  deleteOwnerOrganizationLogo, loadOwnerOrganizationSettings, saveOwnerOrganizationSettings,
  uploadOwnerOrganizationLogo, type MobileOrganizationSettings,
} from "../../services/ownerAdministration";

// Owner-only organization settings on mobile: the same profile fields and
// real organization logo as the web settings page (app/settings/organization).
// Name and slug stay read-only, exactly as on the web. The logo uploads to
// the private organization-logos bucket under the existing storage RLS
// (members read via signed URLs, owner writes), png/jpg/webp up to 2MB.
export function OrganizationSettingsScreen({ context, onBack, onChanged }: {
  context: OrganizationContext;
  onBack: () => void;
  onChanged: () => void;
}) {
  const [settings, setSettings] = useState<MobileOrganizationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setSettings(await loadOwnerOrganizationSettings(context));
  }, [context]);

  useEffect(() => {
    let alive = true;
    refresh()
      .catch((cause) => { if (alive) setError(cause instanceof Error ? cause.message : "تعذر تحميل إعدادات المؤسسة."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [refresh]);

  const run = async (operation: () => Promise<string>) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      setNotice(await operation());
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تنفيذ العملية.");
    } finally {
      setBusy(false);
    }
  };

  const pickLogo = async () => {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["image/png", "image/jpeg", "image/webp"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    await run(async () => {
      const uploaded = await uploadOwnerOrganizationLogo(context, asset);
      setSettings((current) => current ? { ...current, logoPath: uploaded.path, logoUrl: uploaded.url } : current);
      return "حُدّث لوجو المؤسسة.";
    });
  };

  const field = (label: string, key: keyof MobileOrganizationSettings, options?: { ltr?: boolean; keyboardType?: "default" | "email-address" | "phone-pad" }) => (
    <View style={styles.field}>
      <Text selectable style={styles.label}>{label}</Text>
      <YvlTextInput value={String(settings?.[key] ?? "")} accessibilityLabel={label}
        keyboardType={options?.keyboardType ?? "default"} autoCapitalize="none" autoCorrect={false}
        onChangeText={(value) => setSettings((current) => current ? { ...current, [key]: value } : current)}
        style={options?.ltr ? styles.ltrInput : undefined} />
    </View>
  );

  return <Screen>
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text selectable style={styles.kicker}>BASOUL · ADMINISTRATION</Text>
        <Text selectable style={styles.title}>إعدادات المؤسسة</Text>
        <Text selectable style={styles.subtitle}>{context.name} · صلاحية المالك</Text>
      </View>
      <YvlButton tone="neutral" onPress={onBack}><Text selectable style={styles.backText}>العودة</Text></YvlButton>
    </View>

    {error ? <YvlCard><Text selectable accessibilityRole="alert" style={styles.error}>{error}</Text></YvlCard> : null}
    {notice ? <YvlCard><Text selectable accessibilityRole="alert" style={styles.notice}>{notice}</Text></YvlCard> : null}
    {loading ? <ActivityIndicator color={tokens.colors.accent} size="large" /> : null}

    {!loading && settings ? <>
      <YvlCard raised>
        <Text selectable style={styles.cardTitle}>لوجو المؤسسة</Text>
        <View style={styles.logoRow}>
          {settings.logoUrl
            ? <Image source={{ uri: settings.logoUrl }} style={styles.logo} resizeMode="contain"
                accessible accessibilityLabel={`لوجو ${settings.organizationName}`} />
            : <View style={[styles.logo, styles.logoFallback]}>
                <Text selectable style={styles.logoInitial}>{settings.organizationName.trim().charAt(0) || "B"}</Text>
              </View>}
          <View style={styles.logoMain}>
            <Text selectable style={styles.description}>PNG أو JPG أو WebP حتى 2 ميجابايت. يظهر اللوجو للأعضاء في شريط المؤسسة.</Text>
            <YvlBadge tone={settings.logoPath ? "success" : "neutral"}>{settings.logoPath ? "لوجو مرفوع" : "لا لوجو بعد"}</YvlBadge>
          </View>
        </View>
        <View style={styles.actions}>
          <YvlButton loading={busy} accessibilityLabel={settings.logoPath ? "استبدال لوجو المؤسسة" : "رفع لوجو المؤسسة"}
            onPress={() => void pickLogo()}>
            <Text selectable style={styles.buttonText}>{settings.logoPath ? "استبدال اللوجو" : "رفع اللوجو"}</Text>
          </YvlButton>
          {settings.logoPath ? <YvlButton tone="danger" disabled={busy} accessibilityLabel="حذف لوجو المؤسسة"
            onPress={() => Alert.alert("حذف اللوجو", "سيُحذف لوجو المؤسسة ويعود الحرف الأول مكانه.", [
              { text: "إلغاء", style: "cancel" },
              { text: "حذف", style: "destructive", onPress: () => void run(async () => {
                await deleteOwnerOrganizationLogo(context, settings.logoPath);
                setSettings((current) => current ? { ...current, logoPath: null, logoUrl: null } : current);
                return "حُذف لوجو المؤسسة.";
              }) },
            ])}>
            <Text selectable style={styles.buttonText}>حذف اللوجو</Text>
          </YvlButton> : null}
        </View>
      </YvlCard>

      <YvlCard>
        <Text selectable style={styles.cardTitle}>بيانات المؤسسة</Text>
        <View style={styles.field}>
          <Text selectable style={styles.label}>اسم المؤسسة</Text>
          <YvlTextInput value={settings.organizationName} editable={false} accessibilityLabel="اسم المؤسسة (للقراءة فقط)" />
        </View>
        <View style={styles.field}>
          <Text selectable style={styles.label}>المعرّف</Text>
          <YvlTextInput value={settings.organizationSlug} editable={false} accessibilityLabel="معرّف المؤسسة (للقراءة فقط)" style={styles.ltrInput} />
        </View>
        {field("الاسم القانوني", "legalName")}
        {field("الدولة (رمز من حرفين)", "countryCode", { ltr: true })}
        {field("المنطقة / الولاية / المحافظة", "region")}
        {field("المدينة", "city")}
        {field("العنوان", "addressLine")}
        {field("الهاتف", "phone", { ltr: true, keyboardType: "phone-pad" })}
        {field("بريد المؤسسة", "contactEmail", { ltr: true, keyboardType: "email-address" })}
        {field("الرقم الضريبي — اختياري", "taxNumber", { ltr: true })}
        <YvlButton loading={busy} accessibilityLabel="حفظ إعدادات المؤسسة"
          onPress={() => void run(async () => {
            await saveOwnerOrganizationSettings(context, settings);
            return "حُفظت إعدادات المؤسسة.";
          })}>
          <Text selectable style={styles.buttonText}>حفظ الإعدادات</Text>
        </YvlButton>
      </YvlCard>
    </> : null}
  </Screen>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: tokens.space.md, marginBlockStart: tokens.space.md, marginBlockEnd: tokens.space.lg },
  heading: { flex: 1, gap: tokens.space.xs },
  kicker: { color: tokens.colors.accentText, fontSize: tokens.typography.size.xs, fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  title: { color: tokens.colors.textPrimary, fontSize: tokens.typography.size["2xl"], fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  subtitle: { color: tokens.colors.textSecondary, fontSize: tokens.typography.size.sm, textAlign: "auto", writingDirection: "rtl" },
  backText: { color: tokens.colors.textPrimary, fontWeight: "700" },
  buttonText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  cardTitle: { color: tokens.colors.textPrimary, fontSize: tokens.typography.size.lg, fontWeight: "700", textAlign: "auto", writingDirection: "rtl", marginBlockEnd: tokens.space.sm },
  description: { color: tokens.colors.textSecondary, fontSize: tokens.typography.size.sm, lineHeight: 22, textAlign: "auto", writingDirection: "rtl" },
  error: { color: tokens.colors.danger, fontSize: tokens.typography.size.sm, lineHeight: 22, textAlign: "auto", writingDirection: "rtl" },
  notice: { color: tokens.colors.success, fontSize: tokens.typography.size.sm, lineHeight: 22, textAlign: "auto", writingDirection: "rtl" },
  logoRow: { flexDirection: "row", alignItems: "center", gap: tokens.space.md, marginBlockEnd: tokens.space.md },
  logo: { width: 72, height: 72, borderRadius: tokens.radius.lg, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.background },
  logoFallback: { alignItems: "center", justifyContent: "center" },
  logoInitial: { color: tokens.colors.accentText, fontSize: tokens.typography.size["2xl"], fontWeight: "800" },
  logoMain: { flex: 1, gap: tokens.space.sm },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space.sm },
  field: { gap: tokens.space.xs, marginBlockEnd: tokens.space.md },
  label: { color: tokens.colors.textSecondary, fontSize: tokens.typography.size.sm, fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  ltrInput: { textAlign: "left", writingDirection: "ltr" },
});
