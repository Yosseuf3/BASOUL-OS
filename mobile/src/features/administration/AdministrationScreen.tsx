import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlBadge, YvlButton, YvlCard } from "../../components/yvl-primitives";
import type { OrganizationContext } from "../../organizations/context";
import { hasMobilePermission, type MobileOrganizationRole } from "../../permissions/organization";
import { MembersScreen } from "./MembersScreen";
import { OrganizationSettingsScreen } from "./OrganizationSettingsScreen";
import { canOpenOwnerAdministration, memberRoleLabel } from "./ownerAdminCore";
import { localizedText, type MobileLocale } from "../../i18n/language";

type AdministrationView = "hub" | "members" | "settings";

// Organization administration hub. Owner complaint 2027-01-01: the two cards
// were informational badges with no action, sending the owner to the web.
// They are now real entry points to working mobile screens — but strictly
// for the owner (manage_organization): a non-owner sees the protected state
// only, cannot open either screen, and every service call revalidates the
// owner role from the database before reading or mutating anything.
export function AdministrationScreen({ context, role, locale = "ar", onBack, onOrganizationChanged }: {
  context: OrganizationContext;
  role: MobileOrganizationRole;
  locale?: MobileLocale;
  onBack: () => void;
  onOrganizationChanged?: () => void;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [view, setView] = useState<AdministrationView>("hub");
  const [settingsDirty, setSettingsDirty] = useState(false);
  const isOwner = canOpenOwnerAdministration(role) && hasMobilePermission(role, "manage_organization");

  if (isOwner && view === "members") {
    return <MembersScreen context={context} locale={locale} onBack={() => setView("hub")} />;
  }
  if (isOwner && view === "settings") {
    return <OrganizationSettingsScreen context={context} locale={locale}
      onChanged={() => setSettingsDirty(true)}
      onBack={() => {
        setView("hub");
        // Refresh the app-level organization snapshot (header logo/name)
        // only when leaving settings, so saving never unmounts the form.
        if (settingsDirty) { setSettingsDirty(false); onOrganizationChanged?.(); }
      }} />;
  }

  const card = (target: Exclude<AdministrationView, "hub">, title: string, ownerText: string, protectedText: string) => {
    const body = <>
      <View style={styles.cardRow}>
        <Text selectable style={styles.cardTitle}>{title}</Text>
        <YvlBadge tone={isOwner ? "accent" : "neutral"}>{isOwner ? t("صلاحية المالك", "Owner permission") : t("محمية", "Protected")}</YvlBadge>
      </View>
      <Text selectable style={styles.description}>{isOwner ? ownerText : protectedText}</Text>
      {isOwner ? <Text selectable style={styles.openText}>{t("فتح ‹", "Open ›")}</Text> : null}
    </>;
    return isOwner
      ? <Pressable accessibilityRole="button" accessibilityLabel={t(`فتح ${title}`, `Open ${title}`)}
          onPress={() => setView(target)} style={({ pressed }) => pressed && styles.pressed}>
          <YvlCard>{body}</YvlCard>
        </Pressable>
      : <YvlCard>{body}</YvlCard>;
  };

  return <Screen>
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text selectable style={styles.kicker}>BASOUL · YVL ADMINISTRATION</Text>
        <Text selectable style={styles.title}>{t("إدارة المؤسسة", "Organization administration")}</Text>
        <Text selectable style={styles.subtitle}>{context.name}</Text>
      </View>
      <YvlButton tone="neutral" onPress={onBack}><Text selectable style={styles.backText}>{t("العودة", "Back")}</Text></YvlButton>
    </View>
    <YvlCard raised>
      <Text selectable style={styles.label}>{t("الدور الحالي", "Current role")}</Text>
      <YvlBadge tone={role === "owner" ? "accent" : "success"}>{memberRoleLabel(role, locale)} · {role}</YvlBadge>
    </YvlCard>
    {card("members", t("إدارة الأعضاء", "Member administration"),
      t("الأعضاء والدعوات والأدوار من الجوال مباشرة.", "Members, invitations and roles, directly from mobile."),
      t("إدارة الأعضاء من الجوال مقصورة على مالك المؤسسة.", "Member administration on mobile is restricted to the organization owner."))}
    {card("settings", t("إعدادات المؤسسة", "Organization settings"),
      t("بيانات المؤسسة ولوجوها: عرض وتعديل ورفع من الجوال.", "Organization data and logo: view, edit and upload from mobile."),
      t("إعدادات المؤسسة محمية ومقصورة على المالك.", "Organization settings are protected and restricted to the owner."))}
  </Screen>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: tokens.space.md, marginBlockStart: tokens.space.md, marginBlockEnd: tokens.space.lg },
  heading: { flex: 1, gap: tokens.space.xs },
  kicker: { color: tokens.colors.accentText, fontSize: tokens.typography.size.xs, fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  title: { color: tokens.colors.textPrimary, fontSize: tokens.typography.size["2xl"], fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  subtitle: { color: tokens.colors.textSecondary, fontSize: tokens.typography.size.sm, textAlign: "auto", writingDirection: "rtl" },
  backText: { color: tokens.colors.textPrimary, fontWeight: "700" },
  label: { color: tokens.colors.textSecondary, fontSize: tokens.typography.size.sm, textAlign: "auto", writingDirection: "rtl" },
  cardRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.space.md },
  cardTitle: { color: tokens.colors.textPrimary, fontSize: tokens.typography.size.lg, fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  description: { color: tokens.colors.textSecondary, fontSize: tokens.typography.size.sm, lineHeight: 22, textAlign: "auto", writingDirection: "rtl" },
  openText: { color: tokens.colors.accentText, fontSize: tokens.typography.size.sm, fontWeight: "800", textAlign: "auto", writingDirection: "rtl" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
