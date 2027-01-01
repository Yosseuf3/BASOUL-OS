import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlBadge, YvlButton, YvlCard } from "../../components/yvl-primitives";
import type { OrganizationContext } from "../../organizations/context";
import { hasMobilePermission, type MobileOrganizationRole } from "../../permissions/organization";
import { MembersScreen } from "./MembersScreen";
import { OrganizationSettingsScreen } from "./OrganizationSettingsScreen";
import { MEMBER_ROLE_LABELS, canOpenOwnerAdministration } from "./ownerAdminCore";

type AdministrationView = "hub" | "members" | "settings";

// Organization administration hub. Owner complaint 2027-01-01: the two cards
// were informational badges with no action, sending the owner to the web.
// They are now real entry points to working mobile screens — but strictly
// for the owner (manage_organization): a non-owner sees the protected state
// only, cannot open either screen, and every service call revalidates the
// owner role from the database before reading or mutating anything.
export function AdministrationScreen({ context, role, onBack, onOrganizationChanged }: {
  context: OrganizationContext;
  role: MobileOrganizationRole;
  onBack: () => void;
  onOrganizationChanged?: () => void;
}) {
  const [view, setView] = useState<AdministrationView>("hub");
  const [settingsDirty, setSettingsDirty] = useState(false);
  const isOwner = canOpenOwnerAdministration(role) && hasMobilePermission(role, "manage_organization");

  if (isOwner && view === "members") {
    return <MembersScreen context={context} onBack={() => setView("hub")} />;
  }
  if (isOwner && view === "settings") {
    return <OrganizationSettingsScreen context={context}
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
        <YvlBadge tone={isOwner ? "accent" : "neutral"}>{isOwner ? "صلاحية المالك" : "محمية"}</YvlBadge>
      </View>
      <Text selectable style={styles.description}>{isOwner ? ownerText : protectedText}</Text>
      {isOwner ? <Text selectable style={styles.openText}>فتح ‹</Text> : null}
    </>;
    return isOwner
      ? <Pressable accessibilityRole="button" accessibilityLabel={`فتح ${title}`}
          onPress={() => setView(target)} style={({ pressed }) => pressed && styles.pressed}>
          <YvlCard>{body}</YvlCard>
        </Pressable>
      : <YvlCard>{body}</YvlCard>;
  };

  return <Screen>
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text selectable style={styles.kicker}>BASOUL · YVL ADMINISTRATION</Text>
        <Text selectable style={styles.title}>إدارة المؤسسة</Text>
        <Text selectable style={styles.subtitle}>{context.name}</Text>
      </View>
      <YvlButton tone="neutral" onPress={onBack}><Text selectable style={styles.backText}>العودة</Text></YvlButton>
    </View>
    <YvlCard raised>
      <Text selectable style={styles.label}>الدور الحالي</Text>
      <YvlBadge tone={role === "owner" ? "accent" : "success"}>{MEMBER_ROLE_LABELS[role]} · {role}</YvlBadge>
    </YvlCard>
    {card("members", "إدارة الأعضاء",
      "الأعضاء والدعوات والأدوار من الجوال مباشرة.",
      "إدارة الأعضاء من الجوال مقصورة على مالك المؤسسة.")}
    {card("settings", "إعدادات المؤسسة",
      "بيانات المؤسسة ولوجوها: عرض وتعديل ورفع من الجوال.",
      "إعدادات المؤسسة محمية ومقصورة على المالك.")}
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
