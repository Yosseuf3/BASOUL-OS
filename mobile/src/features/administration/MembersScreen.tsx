import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlBadge, YvlButton, YvlCard, YvlTextInput } from "../../components/yvl-primitives";
import type { OrganizationContext } from "../../organizations/context";
import {
  changeOwnerMemberRole, deactivateOwnerMember, inviteOwnerMember, loadOwnerMembers,
  removeOwnerMember, revokeOwnerInvitation,
  type MobileOrganizationInvitation, type MobileOrganizationMember,
} from "../../services/ownerAdministration";
import {
  MANAGED_MEMBER_ROLES, canManageTargetMember, memberRoleLabel, memberStatusLabel,
  type ManagedMemberRole,
} from "./ownerAdminCore";
import { localizedErrorMessage, localizedText, type MobileLocale } from "../../i18n/language";

// Owner-only member administration on mobile, backed by the same
// organization-admin Edge Function as the web. The service revalidates the
// owner role from the database before every call; this screen additionally
// hides actions on the owner themselves and on other owners. Memberships
// carry no display name/email (same limit as the web table), so members are
// identified by user id and invitations by email.
export function MembersScreen({ context, locale = "ar", onBack }: { context: OrganizationContext; locale?: MobileLocale; onBack: () => void }) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [members, setMembers] = useState<MobileOrganizationMember[]>([]);
  const [invitations, setInvitations] = useState<MobileOrganizationInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<ManagedMemberRole>("member");

  const refresh = useCallback(async () => {
    const next = await loadOwnerMembers(context);
    setMembers(next.members);
    setInvitations(next.invitations);
  }, [context]);

  useEffect(() => {
    let alive = true;
    refresh()
      .catch((cause) => { if (alive) setError(cause instanceof Error ? localizedErrorMessage(cause.message, locale) : t("تعذر تحميل الأعضاء.", "Members could not be loaded.")); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [refresh]);

  const run = async (operation: () => Promise<string>) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      setNotice(await operation());
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? localizedErrorMessage(cause.message, locale) : t("تعذر تنفيذ العملية.", "The operation could not be completed."));
    } finally {
      setBusy(false);
    }
  };

  const confirm = (title: string, detail: string, action: () => Promise<string>) => {
    Alert.alert(title, detail, [
      { text: t("إلغاء", "Cancel"), style: "cancel" },
      { text: t("تأكيد", "Confirm"), style: "destructive", onPress: () => void run(action) },
    ]);
  };

  const roleChips = (value: ManagedMemberRole, onPick: (role: ManagedMemberRole) => void, disabled: boolean) => (
    <View style={styles.chips}>
      {MANAGED_MEMBER_ROLES.map((role) => (
        <Pressable key={role} accessibilityRole="button" accessibilityState={{ selected: value === role, disabled }}
          accessibilityLabel={t(`الدور ${memberRoleLabel(role, locale)}`, `Role ${memberRoleLabel(role, locale)}`)} disabled={disabled}
          onPress={() => onPick(role)} style={[styles.chip, value === role && styles.chipSelected]}>
          <Text selectable style={[styles.chipText, value === role && styles.chipTextSelected]}>{memberRoleLabel(role, locale)}</Text>
        </Pressable>
      ))}
    </View>
  );

  return <Screen>
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text selectable style={styles.kicker}>BASOUL · ADMINISTRATION</Text>
        <Text selectable style={styles.title}>{t("إدارة الأعضاء", "Member administration")}</Text>
        <Text selectable style={styles.subtitle}>{context.name} · {t("صلاحية المالك", "Owner permission")}</Text>
      </View>
      <YvlButton tone="neutral" onPress={onBack}><Text selectable style={styles.backText}>{t("العودة", "Back")}</Text></YvlButton>
    </View>

    {error ? <YvlCard><Text selectable accessibilityRole="alert" style={styles.error}>{error}</Text></YvlCard> : null}
    {notice ? <YvlCard><Text selectable accessibilityRole="alert" style={styles.notice}>{notice}</Text></YvlCard> : null}
    {loading ? <ActivityIndicator color={tokens.colors.accent} size="large" /> : null}

    {!loading ? <>
      <YvlCard raised>
        <Text selectable style={styles.cardTitle}>{t("دعوة عضو جديد", "Invite a new member")}</Text>
        <Text selectable style={styles.description}>{t("تصل الدعوة بالبريد، أو تُربط بهوية موجودة وتُقبل عند تسجيل الدخول التالي. لا يمكن دعوة مالك آخر.", "The invitation arrives by email, or is linked to an existing identity and accepted at the next sign-in. Another owner cannot be invited.")}</Text>
        <YvlTextInput value={email} onChangeText={setEmail} placeholder={t("البريد الإلكتروني", "Email")}
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          accessibilityLabel={t("البريد الإلكتروني للعضو المدعو", "Invited member email")} style={styles.emailInput} />
        {roleChips(inviteRole, setInviteRole, busy)}
        <YvlButton loading={busy} disabled={!email.trim()} accessibilityLabel={t("إرسال الدعوة", "Send invitation")}
          onPress={() => void run(async () => {
            const result = await inviteOwnerMember(context, email, inviteRole);
            setEmail("");
            return result.delivery === "email_sent"
              ? t("أُرسلت الدعوة بأمان.", "The invitation was sent securely.")
              : t("رُبطت الدعوة بالهوية الموجودة وستُقبل عند تسجيل الدخول التالي.", "The invitation was linked to the existing identity and will be accepted at the next sign-in.");
          })}>
          <Text selectable style={styles.buttonText}>{t("إرسال الدعوة", "Send invitation")}</Text>
        </YvlButton>
      </YvlCard>

      {invitations.length > 0 ? <YvlCard>
        <Text selectable style={styles.cardTitle}>{t("الدعوات", "Invitations")}</Text>
        {invitations.map((invitation) => <View key={invitation.id} style={styles.row}>
          <View style={styles.rowMain}>
            <Text selectable style={styles.email}>{invitation.email}</Text>
            <Text selectable style={styles.description}>
              {memberRoleLabel(invitation.role, locale)} · {memberStatusLabel(invitation.status, locale)}
              {t(" · تنتهي ", " · expires ")}{new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-SA").format(new Date(invitation.expires_at))}
            </Text>
          </View>
          {invitation.status === "pending" ? <YvlButton tone="neutral" disabled={busy}
            accessibilityLabel={t(`إلغاء دعوة ${invitation.email}`, `Revoke invitation ${invitation.email}`)}
            onPress={() => confirm(t("إلغاء الدعوة", "Revoke invitation"), t(`إلغاء دعوة ${invitation.email}؟`, `Revoke the invitation for ${invitation.email}?`), async () => {
              await revokeOwnerInvitation(context, invitation.id);
              return t("أُلغيت الدعوة.", "The invitation was revoked.");
            })}>
            <Text selectable style={styles.backText}>{t("إلغاء", "Revoke")}</Text>
          </YvlButton> : null}
        </View>)}
      </YvlCard> : null}

      <YvlCard>
        <Text selectable style={styles.cardTitle}>{t("الأعضاء", "Members")} ({members.length})</Text>
        {members.map((member) => {
          const manageable = canManageTargetMember(context.role, context.userId, member);
          return <View key={member.user_id} style={styles.member}>
            <View style={styles.row}>
              <View style={styles.rowMain}>
                <Text selectable style={styles.memberId}>{member.user_id}</Text>
                <Text selectable style={styles.description}>
                  {member.user_id === context.userId ? t("أنت · ", "You · ") : ""}{memberStatusLabel(member.status, locale)}
                </Text>
              </View>
              <YvlBadge tone={member.role === "owner" ? "accent" : "success"}>{memberRoleLabel(member.role, locale)}</YvlBadge>
            </View>
            {manageable ? <>
              {roleChips(
                member.role as ManagedMemberRole,
                (role) => { if (role !== member.role) void run(async () => { await changeOwnerMemberRole(context, member.user_id, role); return t("تغيّر الدور.", "The role was changed."); }); },
                busy,
              )}
              <View style={styles.actions}>
                <YvlButton tone="neutral" disabled={busy} accessibilityLabel={t("تعطيل العضو", "Suspend member")}
                  onPress={() => confirm(t("تعطيل العضو", "Suspend member"), t("سيُوقف وصول هذا العضو إلى المؤسسة.", "This member's access to the organization will be suspended."), async () => {
                    await deactivateOwnerMember(context, member.user_id);
                    return t("عُطّل العضو.", "The member was suspended.");
                  })}>
                  <Text selectable style={styles.backText}>{t("تعطيل", "Suspend")}</Text>
                </YvlButton>
                <YvlButton tone="danger" disabled={busy} accessibilityLabel={t("إزالة العضو", "Remove member")}
                  onPress={() => confirm(t("إزالة العضو", "Remove member"), t("ستُزال عضوية هذا العضو نهائياً من المؤسسة.", "This member's membership will be permanently removed from the organization."), async () => {
                    await removeOwnerMember(context, member.user_id);
                    return t("أُزيل العضو.", "The member was removed.");
                  })}>
                  <Text selectable style={styles.buttonText}>{t("إزالة", "Remove")}</Text>
                </YvlButton>
              </View>
            </> : null}
          </View>;
        })}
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
  emailInput: { textAlign: "left", writingDirection: "ltr", marginBlock: tokens.space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space.sm, marginBlock: tokens.space.sm },
  chip: { minHeight: 44, paddingHorizontal: tokens.space.md, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.pill },
  chipSelected: { backgroundColor: tokens.colors.accent, borderColor: tokens.colors.accent },
  chipText: { color: tokens.colors.textSecondary, fontWeight: "700" },
  chipTextSelected: { color: tokens.colors.textPrimary },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.space.md, paddingVertical: tokens.space.sm },
  rowMain: { flex: 1, gap: tokens.space.xs },
  email: { color: tokens.colors.textPrimary, fontWeight: "700", textAlign: "left", writingDirection: "ltr" },
  member: { borderTopWidth: 1, borderTopColor: tokens.colors.border, paddingVertical: tokens.space.sm, gap: tokens.space.xs },
  memberId: { color: tokens.colors.textPrimary, fontSize: tokens.typography.size.xs, textAlign: "left", writingDirection: "ltr" },
  actions: { flexDirection: "row", gap: tokens.space.sm },
});
